import { ApiError } from '../types/api';

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000') + '/api';

let tokenGetter: (() => Promise<string | null>) | null = null;

export function setAuthTokenGetter(getter: () => Promise<string | null>) {
  tokenGetter = getter;
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  let token: string | null = null;

  if (tokenGetter) {
    try {
      token = await tokenGetter();
    } catch {
      // Ignore getter errors, fallback to window.Clerk or storage
    }
  }

  if (!token && typeof window !== 'undefined') {
    if ((window as any).Clerk?.session) {
      try {
        token = await (window as any).Clerk.session.getToken();
      } catch {
        // Fallback
      }
    }
    if (!token) {
      token = localStorage.getItem('auth_token');
    }
  }

  const headers = new Headers(options.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  } catch (err: any) {
    throw {
      message: `Unable to connect to API server (${BASE_URL}). Please verify the backend is running.`,
      code: 'NETWORK_ERROR',
    } as ApiError;
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw {
      message: errorBody.detail || errorBody.message || 'API Request failed',
      code: response.status.toString(),
    } as ApiError;
  }
  if (response.status === 204) return {} as T;
  return response.json();
}

export const apiGet = <T>(path: string) => apiFetch<T>(path, { method: 'GET' });
export const apiPost = <T>(path: string, data: Record<string, unknown>) =>
  apiFetch<T>(path, { method: 'POST', body: JSON.stringify(data) });
export const apiPut = <T>(path: string, data: Record<string, unknown>) =>
  apiFetch<T>(path, { method: 'PUT', body: JSON.stringify(data) });
export const apiDelete = <T>(path: string) => apiFetch<T>(path, { method: 'DELETE' });
