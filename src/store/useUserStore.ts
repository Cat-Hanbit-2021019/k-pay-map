import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

export interface AppUser {
  id: string;
  device_id: string;
  exp: number;
  level: number;
  is_registered: boolean;
  email?: string | null;
  nickname?: string | null;
}

interface AuthResult {
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface UserState {
  user: AppUser | null;
  isLoading: boolean;
  initUser: () => Promise<void>;
  updateProgress: (exp: number, level: number) => void;
  signInWithGoogle: () => Promise<AuthResult>;
  signUp: (email: string, password: string, nickname: string) => Promise<AuthResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
}

const DEVICE_ID_KEY = 'kpay_device_id';
let authListenerAttached = false;

function generateDeviceId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateDeviceId(): string {
  const existing = localStorage.getItem(DEVICE_ID_KEY);
  if (existing) return existing;
  const newId = generateDeviceId();
  localStorage.setItem(DEVICE_ID_KEY, newId);
  return newId;
}

function resetDeviceId(): string {
  const newId = generateDeviceId();
  localStorage.setItem(DEVICE_ID_KEY, newId);
  return newId;
}

async function syncAuthenticatedUser(
  deviceId: string,
  nickname: string | null = null
): Promise<{ user?: AppUser; error?: string }> {
  const { data, error } = await supabase.rpc('sync_auth_user', {
    p_device_id: deviceId,
    p_nickname: nickname,
  });

  if (error || !data) {
    return { error: error?.message ?? 'Failed to sync user profile.' };
  }

  return { user: data as AppUser };
}

async function initGuestProfile(deviceId: string): Promise<AppUser | null> {
  const { data: existingGuest, error: selectError } = await supabase
    .from('users')
    .select('id, device_id, exp, level, is_registered, email, nickname')
    .eq('device_id', deviceId)
    .eq('is_registered', false)
    .maybeSingle();

  if (!selectError && existingGuest) {
    return existingGuest as AppUser;
  }

  const { data: created, error: insertError } = await supabase
    .from('users')
    .insert({ device_id: deviceId })
    .select('id, device_id, exp, level, is_registered, email, nickname')
    .single();

  if (!insertError && created) {
    return created as AppUser;
  }

  const freshId = resetDeviceId();
  const { data: retryCreated } = await supabase
    .from('users')
    .insert({ device_id: freshId })
    .select('id, device_id, exp, level, is_registered, email, nickname')
    .single();

  return (retryCreated as AppUser | null) ?? null;
}

export const useUserStore = create<UserState>((set, get) => ({
  user: null,
  isLoading: false,

  initUser: async () => {
    if (typeof window === 'undefined') return;

    // Google OAuth 리디렉션 복귀 시 세션 감지 및 게스트 EXP 자동 승계
    if (!authListenerAttached) {
      authListenerAttached = true;
      supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session?.user && !get().user?.is_registered) {
          const deviceId = getOrCreateDeviceId();
          void syncAuthenticatedUser(deviceId).then((res) => {
            if (res.user) {
              set({ user: res.user, isLoading: false });
            }
          });
        }
      });
    }

    if (get().user || get().isLoading) return;
    set({ isLoading: true });

    try {
      const deviceId = getOrCreateDeviceId();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        const res = await syncAuthenticatedUser(deviceId);
        if (res.user) {
          set({ user: res.user, isLoading: false });
          return;
        }
      }

      const guest = await initGuestProfile(deviceId);
      set({ user: guest, isLoading: false });
    } catch (err) {
      console.error('유저 초기화 예외:', err);
      set({ isLoading: false });
    }
  },

  updateProgress: (exp, level) => {
    const current = get().user;
    if (!current) return;
    set({ user: { ...current, exp, level } });
  },

  signInWithGoogle: async () => {
    if (typeof window === 'undefined') return { error: 'Browser required.' };

    // 현재 게스트 device_id를 미리 확정해 둔 뒤 구글 OAuth로 이동
    getOrCreateDeviceId();

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          prompt: 'select_account',
        },
      },
    });

    if (error) {
      return { error: error.message };
    }

    return {};
  },

  signUp: async (email, password, nickname) => {
    const trimmedEmail = email.trim();
    const trimmedNick = nickname.trim();

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: { nickname: trimmedNick || undefined },
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (!data.session) {
      return { needsEmailConfirmation: true };
    }

    const deviceId = getOrCreateDeviceId();
    const res = await syncAuthenticatedUser(deviceId, trimmedNick || null);
    if (res.error || !res.user) {
      return { error: res.error ?? 'Failed to sync user profile.' };
    }

    set({ user: res.user });
    return {};
  },

  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { error: error.message };
    }

    if (!data.session) {
      return { error: 'Could not establish session.' };
    }

    const deviceId = getOrCreateDeviceId();
    const res = await syncAuthenticatedUser(deviceId);
    if (res.error || !res.user) {
      return { error: res.error ?? 'Failed to load user profile.' };
    }

    set({ user: res.user });
    return {};
  },

  signOut: async () => {
    await supabase.auth.signOut();
    const freshDeviceId = resetDeviceId();
    const guest = await initGuestProfile(freshDeviceId);
    set({ user: guest });
  },
}));