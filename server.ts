import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  SEED_COMPONENTS,
  SEED_FINISHES,
  SEED_GEMSTONES,
  SEED_MATERIALS,
  SEED_PRESETS,
  computeSpecification,
  createSeedTemplates,
  defaultDesignParams,
} from './src/lib/catalog.ts';
import type {
  DesignRecord,
  JewelryCategory,
  ProjectRecord,
  SpecificationRecord,
  StudioSettings,
  UserPublic,
} from './src/types/jewelry.ts';

interface StoredUser extends UserPublic {
  passwordHash: string; // format: saltHex:hashHex
}

interface SessionEntry {
  userId: string;
  createdAt: number;
  expiresAt: number;
}

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = path.resolve(process.cwd());
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const BACKUP_DIR = path.resolve(DATA_DIR, 'backups');
const SESSION_COOKIE = 'jc_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

// Allowed JSON store filenames (strict allowlist + path confinement check)
const ALLOWED_FILES = new Set([
  'users.json',
  'projects.json',
  'designs.json',
  'components.json',
  'gemstones.json',
  'materials.json',
  'presets.json',
  'specifications.json',
  'settings.json',
]);

function resolveDataPath(filename: string): string {
  if (!ALLOWED_FILES.has(filename)) {
    throw new Error('Invalid storage filename');
  }
  const resolved = path.resolve(DATA_DIR, filename);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Storage path out of bounds');
  }
  return resolved;
}

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

function readJsonFile<T>(filename: string, fallback: T): T {
  const filePath = resolveDataPath(filename);
  if (!fs.existsSync(filePath)) {
    writeJsonAtomic(filename, fallback, false);
    return fallback;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonAtomic(filename: string, data: unknown, createBackup = true): void {
  ensureDirs();
  const filePath = resolveDataPath(filename);

  // Rolling backup snapshot on mutating writes
  if (createBackup && fs.existsSync(filePath)) {
    try {
      const backupTarget = path.resolve(BACKUP_DIR, `${filename}.bak`);
      if (backupTarget.startsWith(BACKUP_DIR + path.sep)) {
        fs.copyFileSync(filePath, backupTarget);
      }
    } catch {
      // Non-fatal backup failure
    }
  }

  const tmpPath = path.resolve(DATA_DIR, `.${filename}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Temporary path out of bounds');
  }
  const payload = JSON.stringify(data, null, 2);
  fs.writeFileSync(tmpPath, payload, 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

// Initialize all 9 separate JSON files
function initStorage(): void {
  ensureDirs();
  readJsonFile<StoredUser[]>('users.json', []);
  readJsonFile<ProjectRecord[]>('projects.json', []);
  readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
  readJsonFile('components.json', SEED_COMPONENTS);
  readJsonFile('gemstones.json', SEED_GEMSTONES);
  readJsonFile('materials.json', { materials: SEED_MATERIALS, finishes: SEED_FINISHES });
  readJsonFile('presets.json', SEED_PRESETS);
  readJsonFile<SpecificationRecord[]>('specifications.json', []);
  readJsonFile<StudioSettings[]>('settings.json', []);
}

// Password hashing via Node crypto.scrypt with per-user random salt
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, keyBuf.length);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function toPublicUser(u: StoredUser): UserPublic {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    bio: u.bio,
    preferredUnit: u.preferredUnit,
    studioTheme: u.studioTheme,
    defaultMetalId: u.defaultMetalId,
    defaultFinishId: u.defaultFinishId,
    createdAt: u.createdAt,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isSafeCategory(val: unknown): val is JewelryCategory {
  return val === 'ring' || val === 'necklace' || val === 'earring' || val === 'bracelet' || val === 'custom';
}

function sanitizeString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

// In-memory session map
const sessions = new Map<string, SessionEntry>();

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

function setSessionCookie(res: Response, req: Request, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  if (isHttps) {
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      partitioned: true,
      maxAge: SESSION_TTL_MS,
      path: '/',
    } as express.CookieOptions);
  } else {
    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: SESSION_TTL_MS,
      path: '/',
    });
  }
}

function clearSessionCookie(res: Response, req: Request): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/',
  });
}

function extractToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const t = auth.slice(7).trim();
    if (t.length >= 24) return t;
  }
  const cookies = parseCookies(req.headers.cookie);
  const c = cookies[SESSION_COOKIE];
  if (c && c.length >= 24) return c;
  return null;
}

function getAuthenticatedUser(req: Request): StoredUser | null {
  const token = extractToken(req);
  if (!token) return null;
  const entry = sessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessions.delete(token);
    return null;
  }
  const users = readJsonFile<StoredUser[]>('users.json', []);
  return users.find((u) => u.id === entry.userId) || null;
}

function checkCsrfIfCookieAuth(req: Request): boolean {
  const hasBearer = Boolean(req.headers.authorization && req.headers.authorization.startsWith('Bearer '));
  if (hasBearer) return true;
  if (req.headers['x-requested-with'] === 'JewelCraft') return true;
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
  if (!origin || !host) return true;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

interface AuthedRequest extends Request {
  user?: StoredUser;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = getAuthenticatedUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to access your studio workspace.' });
    return;
  }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !checkCsrfIfCookieAuth(req)) {
    res.status(403).json({ error: 'Request origin could not be verified.' });
    return;
  }
  req.user = user;
  next();
}

function seedStarterWorkspaceForUser(userId: string): void {
  const projects = readJsonFile<ProjectRecord[]>('projects.json', []);
  const designs = readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
  const settings = readJsonFile<StudioSettings[]>('settings.json', []);
  const now = new Date().toISOString();

  const starterProjectId = `proj-${crypto.randomUUID().slice(0, 8)}`;
  projects.unshift({
    id: starterProjectId,
    userId,
    name: 'Autumn Heirloom Study',
    description: 'Initial ring and pendant concepts created for your personal atelier.',
    category: 'ring',
    status: 'Active',
    createdAt: now,
    updatedAt: now,
  });
  writeJsonAtomic('projects.json', projects);

  // Clone two templates into user's starter project so Dashboard & Workspace are immediately alive
  const templates = designs.filter((d) => d.isTemplate).slice(0, 2);
  const cloned: DesignRecord[] = templates.map((tpl, idx) => ({
    ...JSON.parse(JSON.stringify(tpl)),
    id: `des-${crypto.randomUUID().slice(0, 8)}`,
    projectId: starterProjectId,
    userId,
    isTemplate: false,
    name: idx === 0 ? 'Sorelle Halo Study' : 'Verona Bezel Concept',
    createdAt: now,
    updatedAt: now,
  }));
  writeJsonAtomic('designs.json', [...cloned, ...designs]);

  settings.push({
    userId,
    preferredUnit: 'mm',
    gridSnap: true,
    gridSizeMm: 2,
    showDimensionsOverlay: true,
    autosaveSeconds: 4,
    defaultBackdrop: 'ivory',
    updatedAt: now,
  });
  writeJsonAtomic('settings.json', settings);
}

async function startServer(): Promise<void> {
  initStorage();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  // Basic security headers (compatible with AI Studio iframe embedding)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // --- Public Catalog Endpoints ---
  app.get('/api/catalog', (_req, res) => {
    const materialBundle = readJsonFile('materials.json', { materials: SEED_MATERIALS, finishes: SEED_FINISHES });
    const gemstones = readJsonFile('gemstones.json', SEED_GEMSTONES);
    const components = readJsonFile('components.json', SEED_COMPONENTS);
    const presets = readJsonFile('presets.json', SEED_PRESETS);
    res.json({
      materials: materialBundle.materials,
      finishes: materialBundle.finishes,
      gemstones,
      components,
      presets,
    });
  });

  app.get('/api/templates', (_req, res) => {
    const designs = readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
    res.json({ templates: designs.filter((d) => d.isTemplate) });
  });

  // --- Authentication Routes ---
  app.get('/api/auth/me', (req, res) => {
    const user = getAuthenticatedUser(req);
    if (!user) {
      res.status(401).json({ error: 'Not signed in' });
      return;
    }
    const settingsList = readJsonFile<StudioSettings[]>('settings.json', []);
    const userSettings = settingsList.find((s) => s.userId === user.id) || {
      userId: user.id,
      preferredUnit: user.preferredUnit,
      gridSnap: true,
      gridSizeMm: 2,
      showDimensionsOverlay: true,
      autosaveSeconds: 4,
      defaultBackdrop: 'ivory' as const,
      updatedAt: new Date().toISOString(),
    };
    res.json({ user: toPublicUser(user), settings: userSettings });
  });

  app.post('/api/auth/register', (req, res) => {
    if (!checkCsrfIfCookieAuth(req)) {
      res.status(403).json({ error: 'Request origin could not be verified.' });
      return;
    }
    const name = sanitizeString(req.body?.name, 80);
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    const users = readJsonFile<StoredUser[]>('users.json', []);
    if (users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists. Try signing in instead.' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 10)}`,
      name,
      email,
      role: 'designer',
      bio: 'Independent jewelry designer exploring heirloom proportions.',
      preferredUnit: 'mm',
      studioTheme: 'light',
      defaultMetalId: 'metal-18k-yellow',
      defaultFinishId: 'finish-high-polish',
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    writeJsonAtomic('users.json', users);
    seedStarterWorkspaceForUser(newUser.id);

    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { userId: newUser.id, createdAt: Date.now(), expiresAt: Date.now() + SESSION_TTL_MS });
    setSessionCookie(res, req, token);

    const settingsList = readJsonFile<StudioSettings[]>('settings.json', []);
    const userSettings = settingsList.find((s) => s.userId === newUser.id);

    res.status(201).json({ token, user: toPublicUser(newUser), settings: userSettings });
  });

  app.post('/api/auth/login', (req, res) => {
    if (!checkCsrfIfCookieAuth(req)) {
      res.status(403).json({ error: 'Request origin could not be verified.' });
      return;
    }
    const email = sanitizeString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Enter both your email address and password.' });
      return;
    }

    const users = readJsonFile<StoredUser[]>('users.json', []);
    const user = users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Email or password does not match our records.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { userId: user.id, createdAt: Date.now(), expiresAt: Date.now() + SESSION_TTL_MS });
    setSessionCookie(res, req, token);

    const settingsList = readJsonFile<StudioSettings[]>('settings.json', []);
    const userSettings = settingsList.find((s) => s.userId === user.id);

    res.json({ token, user: toPublicUser(user), settings: userSettings });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractToken(req);
    if (token) sessions.delete(token);
    clearSessionCookie(res, req);
    res.json({ ok: true });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const users = readJsonFile<StoredUser[]>('users.json', []);
    const idx = users.findIndex((u) => u.id === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const name = sanitizeString(req.body?.name, 80, users[idx].name);
    const bio = sanitizeString(req.body?.bio, 300, users[idx].bio);
    const preferredUnit = req.body?.preferredUnit === 'in' ? 'in' : 'mm';
    const studioTheme = req.body?.studioTheme === 'dark' ? 'dark' : 'light';
    const defaultMetalId = sanitizeString(req.body?.defaultMetalId, 60, users[idx].defaultMetalId);
    const defaultFinishId = sanitizeString(req.body?.defaultFinishId, 60, users[idx].defaultFinishId);

    users[idx] = {
      ...users[idx],
      name: name || users[idx].name,
      bio,
      preferredUnit,
      studioTheme,
      defaultMetalId,
      defaultFinishId,
    };
    writeJsonAtomic('users.json', users);
    res.json({ user: toPublicUser(users[idx]) });
  });

  app.put('/api/auth/password', requireAuth, (req: AuthedRequest, res) => {
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }

    const users = readJsonFile<StoredUser[]>('users.json', []);
    const idx = users.findIndex((u) => u.id === req.user!.id);
    if (idx === -1 || !verifyPassword(currentPassword, users[idx].passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    users[idx].passwordHash = hashPassword(newPassword);
    writeJsonAtomic('users.json', users);
    res.json({ ok: true });
  });

  // --- Settings Routes ---
  app.put('/api/settings', requireAuth, (req: AuthedRequest, res) => {
    const list = readJsonFile<StudioSettings[]>('settings.json', []);
    const idx = list.findIndex((s) => s.userId === req.user!.id);
    const updated: StudioSettings = {
      userId: req.user!.id,
      preferredUnit: req.body?.preferredUnit === 'in' ? 'in' : 'mm',
      gridSnap: Boolean(req.body?.gridSnap),
      gridSizeMm: Math.max(1, Math.min(10, Number(req.body?.gridSizeMm || 2))),
      showDimensionsOverlay: req.body?.showDimensionsOverlay !== false,
      autosaveSeconds: Math.max(2, Math.min(30, Number(req.body?.autosaveSeconds || 4))),
      defaultBackdrop:
        req.body?.defaultBackdrop === 'espresso' || req.body?.defaultBackdrop === 'transparent'
          ? req.body.defaultBackdrop
          : 'ivory',
      updatedAt: new Date().toISOString(),
    };
    if (idx === -1) list.push(updated);
    else list[idx] = updated;
    writeJsonAtomic('settings.json', list);
    res.json({ settings: updated });
  });

  // --- Projects CRUD ---
  app.get('/api/projects', requireAuth, (req: AuthedRequest, res) => {
    const projects = readJsonFile<ProjectRecord[]>('projects.json', []).filter((p) => p.userId === req.user!.id);
    res.json({ projects });
  });

  app.post('/api/projects', requireAuth, (req: AuthedRequest, res) => {
    const name = sanitizeString(req.body?.name, 100);
    if (!name) {
      res.status(400).json({ error: 'Project name is required.' });
      return;
    }
    const category = isSafeCategory(req.body?.category) ? req.body.category : 'ring';
    const description = sanitizeString(req.body?.description, 320);
    const now = new Date().toISOString();
    const project: ProjectRecord = {
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      name,
      description,
      category,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    };
    const all = readJsonFile<ProjectRecord[]>('projects.json', []);
    all.unshift(project);
    writeJsonAtomic('projects.json', all);
    res.status(201).json({ project });
  });

  app.put('/api/projects/:id', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<ProjectRecord[]>('projects.json', []);
    const idx = all.findIndex((p) => p.id === req.params.id && p.userId === req.user!.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const nextStatus =
      req.body?.status === 'Active' || req.body?.status === 'Concept' || req.body?.status === 'Archived'
        ? req.body.status
        : all[idx].status;
    all[idx] = {
      ...all[idx],
      name: sanitizeString(req.body?.name, 100, all[idx].name) || all[idx].name,
      description: sanitizeString(req.body?.description, 320, all[idx].description),
      category: isSafeCategory(req.body?.category) ? req.body.category : all[idx].category,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    };
    writeJsonAtomic('projects.json', all);
    res.json({ project: all[idx] });
  });

  app.post('/api/projects/:id/duplicate', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<ProjectRecord[]>('projects.json', []);
    const src = all.find((p) => p.id === req.params.id && p.userId === req.user!.id);
    if (!src) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const now = new Date().toISOString();
    const copy: ProjectRecord = {
      ...src,
      id: `proj-${crypto.randomUUID().slice(0, 8)}`,
      name: `${src.name} Copy`,
      createdAt: now,
      updatedAt: now,
    };
    all.unshift(copy);
    writeJsonAtomic('projects.json', all);

    // Duplicate attached designs
    const designs = readJsonFile<DesignRecord[]>('designs.json', []);
    const clones = designs
      .filter((d) => d.projectId === src.id && d.userId === req.user!.id)
      .map((d) => ({
        ...JSON.parse(JSON.stringify(d)),
        id: `des-${crypto.randomUUID().slice(0, 8)}`,
        projectId: copy.id,
        createdAt: now,
        updatedAt: now,
      }));
    if (clones.length > 0) {
      writeJsonAtomic('designs.json', [...clones, ...designs]);
    }
    res.status(201).json({ project: copy, designsCreated: clones.length });
  });

  app.delete('/api/projects/:id', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<ProjectRecord[]>('projects.json', []);
    const remaining = all.filter((p) => !(p.id === req.params.id && p.userId === req.user!.id));
    if (remaining.length === all.length) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    writeJsonAtomic('projects.json', remaining);

    // Keep designs unassigned rather than destroying user work abruptly
    const designs = readJsonFile<DesignRecord[]>('designs.json', []);
    const updatedDesigns = designs.map((d) =>
      d.projectId === req.params.id && d.userId === req.user!.id ? { ...d, projectId: null } : d
    );
    writeJsonAtomic('designs.json', updatedDesigns);
    res.json({ ok: true });
  });

  // --- Designs CRUD ---
  app.get('/api/designs', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
    const userDesigns = all.filter((d) => d.userId === req.user!.id && !d.isTemplate);
    res.json({ designs: userDesigns });
  });

  app.post('/api/designs', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
    const now = new Date().toISOString();
    const category = isSafeCategory(req.body?.category) ? req.body.category : 'ring';
    const name = sanitizeString(req.body?.name, 100) || `Untitled ${category} study`;
    const projectId = typeof req.body?.projectId === 'string' && req.body.projectId ? req.body.projectId : null;

    // Verify project belongs to user if provided
    if (projectId) {
      const projects = readJsonFile<ProjectRecord[]>('projects.json', []);
      if (!projects.some((p) => p.id === projectId && p.userId === req.user!.id)) {
        res.status(403).json({ error: 'Selected project was not found in your workspace.' });
        return;
      }
    }

    const params = req.body?.params ? req.body.params : defaultDesignParams();
    const components = Array.isArray(req.body?.components) ? req.body.components.slice(0, 100) : [];
    const metalId = sanitizeString(req.body?.metalId, 60, req.user!.defaultMetalId || 'metal-18k-yellow');
    const finishId = sanitizeString(req.body?.finishId, 60, req.user!.defaultFinishId || 'finish-high-polish');
    const varId = `v-${crypto.randomUUID().slice(0, 8)}`;

    const design: DesignRecord = {
      id: `des-${crypto.randomUUID().slice(0, 8)}`,
      projectId,
      userId: req.user!.id,
      name,
      subtitle: sanitizeString(req.body?.subtitle, 120, 'Conceptual jewelry study'),
      category,
      isTemplate: false,
      metalId,
      finishId,
      metalTintShift: Number(req.body?.metalTintShift || 0),
      glossOverride: Number(req.body?.glossOverride ?? 0.8),
      highlightIntensity: Number(req.body?.highlightIntensity ?? 1.05),
      params,
      components,
      variants: [
        {
          id: varId,
          name: 'Primary Concept',
          metalId,
          finishId,
          primaryStoneId:
            category === 'ring'
              ? params.ring.stoneId
              : category === 'necklace'
                ? params.necklace.pendantStoneId
                : category === 'earring'
                  ? params.earring.stoneId
                  : params.bracelet.stoneId,
          primaryCut:
            category === 'ring'
              ? params.ring.stoneCut
              : category === 'necklace'
                ? params.necklace.pendantCut
                : category === 'earring'
                  ? params.earring.stoneCut
                  : params.bracelet.stoneCut,
          metalTintShift: Number(req.body?.metalTintShift || 0),
          glossOverride: Number(req.body?.glossOverride ?? 0.8),
          highlightIntensity: Number(req.body?.highlightIntensity ?? 1.05),
          params,
          components,
          createdAt: now,
        },
      ],
      activeVariantId: varId,
      notes: sanitizeString(req.body?.notes, 1000),
      createdAt: now,
      updatedAt: now,
    };

    all.unshift(design);
    writeJsonAtomic('designs.json', all);
    res.status(201).json({ design });
  });

  app.put('/api/designs/:id', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
    const idx = all.findIndex((d) => d.id === req.params.id && d.userId === req.user!.id && !d.isTemplate);
    if (idx === -1) {
      res.status(404).json({ error: 'Design not found.' });
      return;
    }

    const existing = all[idx];
    const updated: DesignRecord = {
      ...existing,
      name: sanitizeString(req.body?.name, 100, existing.name) || existing.name,
      subtitle: sanitizeString(req.body?.subtitle, 120, existing.subtitle),
      projectId: req.body?.projectId === null ? null : sanitizeString(req.body?.projectId, 60, existing.projectId || '') || existing.projectId,
      category: isSafeCategory(req.body?.category) ? req.body.category : existing.category,
      metalId: sanitizeString(req.body?.metalId, 60, existing.metalId),
      finishId: sanitizeString(req.body?.finishId, 60, existing.finishId),
      metalTintShift: Math.max(-20, Math.min(20, Number(req.body?.metalTintShift ?? existing.metalTintShift))),
      glossOverride: Math.max(0, Math.min(1, Number(req.body?.glossOverride ?? existing.glossOverride))),
      highlightIntensity: Math.max(0.4, Math.min(1.6, Number(req.body?.highlightIntensity ?? existing.highlightIntensity))),
      params: req.body?.params ? req.body.params : existing.params,
      components: Array.isArray(req.body?.components) ? req.body.components.slice(0, 120) : existing.components,
      variants: Array.isArray(req.body?.variants) ? req.body.variants.slice(0, 12) : existing.variants,
      activeVariantId: sanitizeString(req.body?.activeVariantId, 60, existing.activeVariantId),
      notes: sanitizeString(req.body?.notes, 1500, existing.notes),
      updatedAt: new Date().toISOString(),
    };

    all[idx] = updated;
    writeJsonAtomic('designs.json', all);
    res.json({ design: updated });
  });

  app.post('/api/designs/:id/duplicate', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
    const src = all.find(
      (d) => d.id === req.params.id && (d.isTemplate || d.userId === req.user!.id)
    );
    if (!src) {
      res.status(404).json({ error: 'Design or template not found.' });
      return;
    }
    const now = new Date().toISOString();
    const projectId =
      typeof req.body?.projectId === 'string' && req.body.projectId
        ? req.body.projectId
        : src.userId === req.user!.id
          ? src.projectId
          : null;

    const clone: DesignRecord = {
      ...JSON.parse(JSON.stringify(src)),
      id: `des-${crypto.randomUUID().slice(0, 8)}`,
      userId: req.user!.id,
      projectId,
      isTemplate: false,
      name: src.isTemplate ? src.name : `${src.name} Copy`,
      createdAt: now,
      updatedAt: now,
    };
    all.unshift(clone);
    writeJsonAtomic('designs.json', all);
    res.status(201).json({ design: clone });
  });

  app.delete('/api/designs/:id', requireAuth, (req: AuthedRequest, res) => {
    const all = readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
    const remaining = all.filter((d) => !(d.id === req.params.id && d.userId === req.user!.id && !d.isTemplate));
    if (remaining.length === all.length) {
      res.status(404).json({ error: 'Design not found.' });
      return;
    }
    writeJsonAtomic('designs.json', remaining);
    res.json({ ok: true });
  });

  // --- Import JSON Design ---
  app.post('/api/designs/import', requireAuth, (req: AuthedRequest, res) => {
    const raw = req.body?.design;
    if (!raw || typeof raw !== 'object' || !isSafeCategory(raw.category)) {
      res.status(400).json({ error: 'Imported JSON file must contain a valid JewelCraft design object.' });
      return;
    }
    const now = new Date().toISOString();
    const all = readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
    const varId = `v-${crypto.randomUUID().slice(0, 8)}`;
    const safeParams = raw.params && typeof raw.params === 'object' ? raw.params : defaultDesignParams();
    const imported: DesignRecord = {
      id: `des-${crypto.randomUUID().slice(0, 8)}`,
      projectId: null,
      userId: req.user!.id,
      name: sanitizeString(raw.name, 100, 'Imported Design'),
      subtitle: sanitizeString(raw.subtitle, 120, 'Imported from JSON'),
      category: raw.category,
      isTemplate: false,
      metalId: sanitizeString(raw.metalId, 60, 'metal-18k-yellow'),
      finishId: sanitizeString(raw.finishId, 60, 'finish-high-polish'),
      metalTintShift: Math.max(-20, Math.min(20, Number(raw.metalTintShift || 0))),
      glossOverride: Math.max(0, Math.min(1, Number(raw.glossOverride ?? 0.8))),
      highlightIntensity: Math.max(0.4, Math.min(1.6, Number(raw.highlightIntensity ?? 1.05))),
      params: safeParams,
      components: Array.isArray(raw.components) ? raw.components.slice(0, 120) : [],
      variants: [
        {
          id: varId,
          name: 'Imported Concept',
          metalId: sanitizeString(raw.metalId, 60, 'metal-18k-yellow'),
          finishId: sanitizeString(raw.finishId, 60, 'finish-high-polish'),
          primaryStoneId: 'gem-diamond',
          primaryCut: 'round',
          metalTintShift: 0,
          glossOverride: 0.8,
          highlightIntensity: 1.05,
          params: safeParams,
          components: Array.isArray(raw.components) ? raw.components.slice(0, 120) : [],
          createdAt: now,
        },
      ],
      activeVariantId: varId,
      notes: sanitizeString(raw.notes, 1000),
      createdAt: now,
      updatedAt: now,
    };
    all.unshift(imported);
    writeJsonAtomic('designs.json', all);
    res.status(201).json({ design: imported });
  });

  // --- Specification Sheets ---
  app.get('/api/specifications', requireAuth, (req: AuthedRequest, res) => {
    const specs = readJsonFile<SpecificationRecord[]>('specifications.json', []).filter((s) => s.userId === req.user!.id);
    res.json({ specifications: specs });
  });

  app.post('/api/specifications/generate/:designId', requireAuth, (req: AuthedRequest, res) => {
    const designs = readJsonFile<DesignRecord[]>('designs.json', createSeedTemplates());
    const design = designs.find(
      (d) => d.id === req.params.designId && (d.userId === req.user!.id || d.isTemplate)
    );
    if (!design) {
      res.status(404).json({ error: 'Design not found.' });
      return;
    }
    const materialBundle = readJsonFile('materials.json', { materials: SEED_MATERIALS, finishes: SEED_FINISHES });
    const gemstones = readJsonFile('gemstones.json', SEED_GEMSTONES);
    const spec = computeSpecification(
      design,
      materialBundle.materials,
      materialBundle.finishes,
      gemstones,
      req.user!.id
    );
    const specs = readJsonFile<SpecificationRecord[]>('specifications.json', []);
    const idx = specs.findIndex((s) => s.id === spec.id && s.userId === req.user!.id);
    if (idx === -1) specs.unshift(spec);
    else specs[idx] = spec;
    writeJsonAtomic('specifications.json', specs);
    res.status(201).json({ specification: spec });
  });

  // --- Full Workspace Backup Download ---
  app.get('/api/backup', requireAuth, (req: AuthedRequest, res) => {
    const projects = readJsonFile<ProjectRecord[]>('projects.json', []).filter((p) => p.userId === req.user!.id);
    const designs = readJsonFile<DesignRecord[]>('designs.json', []).filter((d) => d.userId === req.user!.id && !d.isTemplate);
    const specifications = readJsonFile<SpecificationRecord[]>('specifications.json', []).filter((s) => s.userId === req.user!.id);
    const settingsList = readJsonFile<StudioSettings[]>('settings.json', []);
    const settings = settingsList.find((s) => s.userId === req.user!.id) || null;
    res.json({
      exportedAt: new Date().toISOString(),
      app: 'JewelCraft',
      user: toPublicUser(req.user!),
      projects,
      designs,
      specifications,
      settings,
    });
  });

  // Vite dev middleware or production static build
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JewelCraft studio server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start JewelCraft server:', err);
  process.exit(1);
});
