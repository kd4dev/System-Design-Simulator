import { create } from 'zustand';
import { User } from '../types/api';
import { apiPost, apiGet } from '../lib/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (e: string, p: string) => Promise<void>;
  register: (e: string, u: string, p: string) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null,
  isLoading: false,
  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const response = await apiPost<{access_token: string}>('/auth/login', { email, password });
      const token = response.access_token;
      localStorage.setItem('auth_token', token);
      set({ token });
      await get().loadUser();
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },
  register: async (email, username, password) => {
    set({ isLoading: true });
    try {
      const response = await apiPost<{access_token: string}>('/auth/register', { email, username, password });
      const token = response.access_token;
      localStorage.setItem('auth_token', token);
      set({ token });
      await get().loadUser();
    } catch (e) {
      set({ isLoading: false });
      throw e;
    }
  },
  logout: () => {
    localStorage.removeItem('auth_token');
    set({ user: null, token: null });
  },
  loadUser: async () => {
    const token = get().token;
    if (!token) return;
    set({ isLoading: true });
    try {
      const user = await apiGet<User>('/auth/me');
      set({ user, isLoading: false });
    } catch {
      localStorage.removeItem('auth_token');
      set({ token: null, user: null, isLoading: false });
    }
  }
}));
