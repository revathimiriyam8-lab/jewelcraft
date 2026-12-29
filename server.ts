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
