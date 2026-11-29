import { create } from 'zustand';
import { apiFetch, registerUnauthorizedHandler } from '../lib/api';

interface LoginResult {
  success: boolean;
  error?: string;
}

interface AppState {
  user: any;
  token: string | null;
  isLoading: boolean;
  isSyncing: boolean;
  syncError: string | null;
  locations: any[];
  assets: any[];
  complaints: any[];
  clusters: any[];
  analytics: any;
  setUser: (user: any, token?: string | null) => void;
  logout: () => void;
  verifySessionAndSync: () => Promise<void>;
  fetchGlobalState: () => Promise<void>;
  login: (username: string, password: string) => Promise<LoginResult>;
}

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('campus_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const useStore = create<AppState>((set, get) => ({
  user: getStoredUser(),
  token: localStorage.getItem('campus_token'),
  isLoading: false,
  isSyncing: false,
  syncError: null,
  locations: [],
  assets: [],
  complaints: [],
  clusters: [],
  analytics: null,

  setUser: (user, token) => {
    if (user) {
      localStorage.setItem('campus_user', JSON.stringify(user));
      if (token) {
        localStorage.setItem('campus_token', token);
        set({ user, token });
      } else {
        set({ user });
      }
      get().fetchGlobalState();
    } else {
      localStorage.removeItem('campus_user');
      localStorage.removeItem('campus_token');
      set({ user: null, token: null });
    }
  },

  logout: () => {
    localStorage.removeItem('campus_user');
    localStorage.removeItem('campus_token');
    sessionStorage.clear();
    set({
      user: null,
      token: null,
      locations: [],
      assets: [],
      complaints: [],
      clusters: [],
      analytics: null,
      syncError: null,
    });
  },

  login: async (username, password) => {
    try {
      const data = await apiFetch<{ token: string; user: any }>('/api/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
        skipAuth: true,
        timeoutMs: 35000,
      });

      if (data?.token && data?.user) {
        get().setUser(data.user, data.token);
        return { success: true };
      }
      return { success: false, error: 'Invalid server response during login.' };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Login failed. Please check your credentials.' };
    }
  },

  verifySessionAndSync: async () => {
    const token = get().token || localStorage.getItem('campus_token');
    if (!token) {
      if (get().user) get().logout();
      return;
    }

    set({ isLoading: true, syncError: null });
    try {
      const { user } = await apiFetch<{ user: any }>('/api/auth/me', { timeoutMs: 25000 });
      if (user) {
        localStorage.setItem('campus_user', JSON.stringify(user));
        set({ user });
        await get().fetchGlobalState();
      } else {
        get().logout();
      }
    } catch (e: any) {
      console.error('Session verification failed:', e);
      // If unauthorized, handler already cleared session; otherwise keep error visible
      if (localStorage.getItem('campus_token')) {
        set({ syncError: e?.message || 'Failed to sync session with server.' });
      }
    } finally {
      set({ isLoading: false });
    }
  },

  fetchGlobalState: async () => {
    const token = get().token || localStorage.getItem('campus_token');
    if (!token) return;

    set({ isSyncing: true, syncError: null });
    try {
      const [locs, asts, cmps, cls, anl] = await Promise.all([
        apiFetch<any[]>('/api/campus-map'),
        apiFetch<any[]>('/api/assets'),
        apiFetch<any[]>('/api/complaints'),
        apiFetch<any[]>('/api/clusters'),
        apiFetch<any>('/api/analytics'),
      ]);

      set({
        locations: Array.isArray(locs) ? locs : [],
        assets: Array.isArray(asts) ? asts : [],
        complaints: Array.isArray(cmps) ? cmps : [],
        clusters: Array.isArray(cls) ? cls : [],
        analytics: anl || null,
        syncError: null,
      });
    } catch (e: any) {
      console.error('Failed to sync global state', e);
      set({ syncError: e?.message || 'Failed to sync infrastructure data.' });
    } finally {
      set({ isSyncing: false });
    }
  },
}));

registerUnauthorizedHandler(() => {
  useStore.getState().logout();
});
