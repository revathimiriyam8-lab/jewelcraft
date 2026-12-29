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
  }

  return res.json() as Promise<T>;
}

export const api = {
  getCatalog: () => apiRequest<CatalogBundle>('/api/catalog'),
  getTemplates: () => apiRequest<{ templates: DesignRecord[] }>('/api/templates'),

  me: () => apiRequest<{ user: UserPublic; settings: StudioSettings }>('/api/auth/me'),
  register: (payload: { name: string; email: string; password: string }) =>
    apiRequest<{ token: string; user: UserPublic; settings: StudioSettings }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    apiRequest<{ token: string; user: UserPublic; settings: StudioSettings }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  updateProfile: (payload: Partial<UserPublic>) =>
    apiRequest<{ user: UserPublic }>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    apiRequest<{ ok: boolean }>('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  saveSettings: (payload: Partial<StudioSettings>) =>
    apiRequest<{ settings: StudioSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getProjects: () => apiRequest<{ projects: ProjectRecord[] }>('/api/projects'),
  createProject: (payload: { name: string; description: string; category: JewelryCategory }) =>
    apiRequest<{ project: ProjectRecord }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProject: (id: string, payload: Partial<ProjectRecord>) =>
    apiRequest<{ project: ProjectRecord }>(`/api/projects/${encodeURIComponent(id)}`, {
