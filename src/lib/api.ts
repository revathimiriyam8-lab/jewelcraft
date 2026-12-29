import type {
  CatalogBundle,
  DesignRecord,
  JewelryCategory,
  ProjectRecord,
  SpecificationRecord,
  StudioSettings,
  UserPublic,
} from '../types/jewelry';

// Hold Bearer token strictly in JavaScript memory (never localStorage/sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'JewelCraft',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = 'Request failed. Please try again.';
    try {
      const data = await res.json();
      if (typeof data?.error === 'string') message = data.error;
    } catch {
      // ignore json parse error
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
