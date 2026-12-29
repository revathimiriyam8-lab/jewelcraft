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
