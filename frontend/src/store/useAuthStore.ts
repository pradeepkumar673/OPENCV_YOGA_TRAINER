import { create } from 'zustand';
import { apiRequest } from '../api/client';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '../lib/supabase';

export interface AuthUser {
  id: string;
  email: string | null;
  displayName?: string;
}

export type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated' | 'expired';

interface AuthState {
  status: AuthStatus;
  user: AuthUser | null;
  accessToken: string | null;
  error: string | null;
  notice: string | null;
  supabaseConfigured: boolean;
  initialize: () => () => void;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUp: (email: string, password: string, displayName: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
  markSessionExpired: () => void;
  clearMessages: () => void;
  setSession: (user: AuthUser | null, accessToken: string | null, status?: AuthStatus) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: isSupabaseConfigured() ? 'initializing' : 'unauthenticated',
  user: null,
  accessToken: null,
  error: null,
  notice: null,
  supabaseConfigured: isSupabaseConfigured(),

  initialize: () => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      if (get().status === 'initializing') {
        set({ status: 'unauthenticated', supabaseConfigured: false });
      }
      return () => {};
    }

    let active = true;

    client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          set({ status: 'unauthenticated', user: null, accessToken: null, error: error.message });
          return;
        }
        const session = data.session;
        if (session?.user && session.access_token) {
          set({
            status: 'authenticated',
            user: { id: session.user.id, email: session.user.email ?? null },
            accessToken: session.access_token,
            error: null,
          });
        } else if (get().status === 'initializing') {
          set({ status: 'unauthenticated', user: null, accessToken: null });
        }
      })
      .catch(() => {
        if (active) {
          set({ status: 'unauthenticated', error: 'Unable to restore session.' });
        }
      });

    const { data: sub } = client.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        set((prev) => ({
          status: prev.status === 'expired' ? 'expired' : 'unauthenticated',
          user: null,
          accessToken: null,
        }));
        return;
      }
      if (session?.user && session.access_token) {
        set({
          status: 'authenticated',
          user: { id: session.user.id, email: session.user.email ?? null },
          accessToken: session.access_token,
          error: null,
        });
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  },

  signIn: async (email, password) => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      set({
        error:
          'Supabase Auth is not configured in .env (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).',
      });
      return false;
    }

    set({ error: null, notice: null });
    try {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error || !data.session?.access_token || !data.user) {
        set({ error: error?.message || 'Sign-in failed. Check your credentials.' });
        return false;
      }

      const token = data.session.access_token;
      await apiRequest('/api/me/bootstrap', {
        method: 'POST',
        body: {},
        accessToken: token,
      }).catch(() => {});

      set({
        status: 'authenticated',
        user: { id: data.user.id, email: data.user.email ?? null },
        accessToken: token,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Network error during sign-in.',
      });
      return false;
    }
  },

  signUp: async (email, password, displayName) => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      set({
        error:
          'Supabase Auth is not configured in .env (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).',
      });
      return false;
    }

    set({ error: null, notice: null });
    try {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName } },
      });
      if (error) {
        set({ error: error.message });
        return false;
      }

      if (data.session?.access_token && data.user) {
        const token = data.session.access_token;
        await apiRequest('/api/me/bootstrap', {
          method: 'POST',
          body: { displayName },
          accessToken: token,
        }).catch(() => {});

        set({
          status: 'authenticated',
          user: { id: data.user.id, email: data.user.email ?? null, displayName },
          accessToken: token,
          notice: 'Account created! Complete onboarding preferences next.',
        });
        return true;
      }

      set({
        notice: 'Check your email to confirm your account, then sign in.',
      });
      return true;
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Network error during sign-up.' });
      return false;
    }
  },

  signOut: async () => {
    const client = getSupabaseBrowserClient();
    if (client) {
      await client.auth.signOut().catch(() => {});
    }
    set({
      status: 'unauthenticated',
      user: null,
      accessToken: null,
      error: null,
      notice: 'Signed out cleanly.',
    });
  },

  deleteAccount: async () => {
    const token = get().accessToken;
    if (!token) return false;
    try {
      await apiRequest('/api/me', {
        method: 'DELETE',
        accessToken: token,
        onUnauthorized: () => get().markSessionExpired(),
      });
      await get().signOut();
      set({ notice: 'Account deletion request recorded and session closed.' });
      return true;
    } catch (err) {
      set({ error: err instanceof Error ? err.message : 'Unable to delete account.' });
      return false;
    }
  },

  markSessionExpired: () => {
    set({
      status: 'expired',
      user: null,
      accessToken: null,
      error: 'Your session expired. Please sign in again to continue securely.',
    });
  },

  clearMessages: () => set({ error: null, notice: null }),

  setSession: (user, accessToken, status) =>
    set({
      user,
      accessToken,
      status: status ?? (user && accessToken ? 'authenticated' : 'unauthenticated'),
      error: null,
    }),
}));
