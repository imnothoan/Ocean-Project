// Client for the Ocean Project Express API (../backend).
//
// Every helper resolves to `{ data, error }`, the same shape the screens used
// before the API existed, so a failed request never throws inside a screen.
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ApiError = Error & { status?: number; code?: string };
export type ApiResult<T> = { data: T; error: null } | { data: null; error: ApiError };

export type SessionUser = {
  id: string;
  email?: string;
  created_at?: string;
  app_metadata: { role?: string };
};
export type Session = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  expires_in: number;
  token_type: string;
  user: SessionUser;
};
export type AuthChangeEvent = 'INITIAL_SESSION' | 'SIGNED_IN' | 'SIGNED_OUT' | 'TOKEN_REFRESHED';

const API_PORT = process.env.EXPO_PUBLIC_API_PORT || '4000';

/**
 * EXPO_PUBLIC_API_URL wins. Otherwise a phone in Expo Go talks to the computer
 * that serves the bundle (same LAN address as Metro), and the browser preview
 * talks to the page's own host.
 */
function resolveApiUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    return `${window.location.protocol}//${window.location.hostname}:${API_PORT}`;
  }
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    try {
      return `http://${new URL('http://' + hostUri).hostname}:${API_PORT}`;
    } catch { /* Standalone clients use the platform fallback. */ }
  }
  return Platform.OS === 'android' ? `http://10.0.2.2:${API_PORT}` : `http://localhost:${API_PORT}`;
}

export const apiUrl = resolveApiUrl();
export const recoveryOrigin = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://eennwumflulpfhcfzupe.supabase.co';

function apiError(message: string, status?: number, code?: string): ApiError {
  return Object.assign(new Error(message), { status, code });
}

// ---------------------------------------------------------------------------
// Session

// Retain the existing hosted Supabase session across the API migration.
const STORAGE_KEY = process.env.EXPO_PUBLIC_AUTH_SCOPE || 'sb-eennwumflulpfhcfzupe-auth-token';
let current: Session | null = null;
let loaded: Promise<Session | null> | null = null;
let refreshing: Promise<Session | null> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let autoRefresh = true;
const listeners = new Set<(event: AuthChangeEvent, session: Session | null) => void>();

function emit(event: AuthChangeEvent) {
  for (const listener of [...listeners]) listener(event, current);
}

function schedule() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!current || !autoRefresh) return;
  // Refresh one minute before the access token expires.
  const wait = Math.max(5_000, current.expires_at * 1000 - Date.now() - 60_000);
  timer = setTimeout(() => void refreshSession(), wait);
}

async function store(session: Session | null, event: AuthChangeEvent) {
  current = session;
  if (session) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else await AsyncStorage.removeItem(STORAGE_KEY);
  schedule();
  emit(event);
}

/**
 * Reads the stored session once, then always answers with the live one: the
 * first read must not pin the session, or a member who signs in after the app
 * opened would still look like a guest.
 */
async function load(): Promise<Session | null> {
  loaded ??= AsyncStorage.getItem(STORAGE_KEY)
    .then(async (raw) => {
      current = raw ? (JSON.parse(raw) as Session) : null;
      if (current && current.expires_at * 1000 < Date.now() + 30_000) await refreshSession(false);
      schedule();
      return current;
    })
    .catch(() => (current = null));
  await loaded;
  return current;
}

async function refreshSession(notify = true): Promise<Session | null> {
  if (!current) return null;
  refreshing ??= (async () => {
    const token = current?.refresh_token;
    const res = await send<{ session: Session }>('POST', '/api/auth/refresh', { refresh_token: token }, null);
    if (current?.refresh_token !== token) return current; // signed out or replaced meanwhile
    if (res.error) {
      // A network failure keeps the session for the next attempt; a rejected token ends it.
      if (res.error.status === 401) await store(null, 'SIGNED_OUT');
      else if (autoRefresh) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void refreshSession(), 30_000);
      }
      return current;
    }
    current = res.data.session;
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    schedule();
    if (notify) emit('TOKEN_REFRESHED');
    return current;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

// ---------------------------------------------------------------------------
// Requests

async function send<T>(
  method: string,
  path: string,
  body: unknown,
  token: string | null,
  signal?: AbortSignal,
): Promise<ApiResult<T>> {
  try {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const response = await fetch(`${apiUrl}${path}`, {
      method,
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
    const text = await response.text();
    const json = text ? JSON.parse(text) : null;
    if (!response.ok) {
      return {
        data: null,
        error: apiError(json?.error?.message ?? `Request failed (${response.status})`, response.status, json?.error?.code),
      };
    }
    return { data: json as T, error: null };
  } catch (error) {
    return {
      data: null,
      error: apiError(
        error instanceof Error && error.message !== 'Network request failed'
          ? error.message
          : `Không kết nối được máy chủ (${apiUrl}).`,
        0,
        'network',
      ),
    };
  }
}

/** Call the API as the signed-in member (or as a guest). Retries once after refreshing an expired token. */
export async function request<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<ApiResult<T>> {
  await load();
  if (refreshing) await refreshing;
  const session = current;
  const first = await send<T>(method, path, body, session?.access_token ?? null, signal);
  if (first.error?.code !== 'session_expired' || !session || signal?.aborted || current?.user.id !== session.user.id) return first;
  const renewed = await refreshSession();
  return renewed?.user.id === session.user.id ? send<T>(method, path, body, renewed.access_token, signal) : first;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body ?? {}),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body ?? {}),
  delete: <T>(path: string, body?: unknown) => request<T>('DELETE', path, body),
};

/** Build a query string, skipping empty values. */
export function qs(params: Record<string, string | number | boolean | null | undefined | string[]>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, Array.isArray(value) ? value.join(',') : String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

// ---------------------------------------------------------------------------
// Auth, with the method names the screens already used.

type AuthResult = { data: { session: Session | null; user: SessionUser | null; nameNotSaved?: boolean }; error: ApiError | null };

async function begin(path: string, body: unknown, displayName?: string): Promise<AuthResult> {
  await load();
  const res = await send<{ session: Session }>('POST', path, body, null);
  if (res.error) return { data: { session: null, user: null }, error: res.error };
  const { session } = res.data;
  // The first profile read starts at SIGNED_IN. Save the optional public name before emitting it.
  // A failed profile write must never turn a created account into a second signup attempt.
  const name = displayName?.trim();
  const profile = name
    ? await send('PUT', '/api/profiles/me', { display_name: name }, session.access_token)
    : null;
  await store(session, 'SIGNED_IN');
  return { data: { session, user: session.user, nameNotSaved: !!profile?.error }, error: null };
}

export const auth = {
  async getSession(): Promise<{ data: { session: Session | null }; error: ApiError | null }> {
    return { data: { session: await load() }, error: null };
  },
  async getUser() {
    const session = await load();
    return session
      ? { data: { user: session.user }, error: null }
      : { data: { user: null }, error: apiError('You must be signed in.', 401, 'not_signed_in') };
  },
  onAuthStateChange(listener: (event: AuthChangeEvent, session: Session | null) => void) {
    listeners.add(listener);
    void load().then(() => listeners.has(listener) && listener('INITIAL_SESSION', current));
    return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
  },
  signInWithPassword({ email, password }: { email: string; password: string }) {
    return begin('/api/auth/login', { email, password });
  },
  signUp({ email, password, displayName }: { email: string; password: string; displayName?: string }) {
    return begin('/api/auth/signup', { email, password }, displayName);
  },
  async signOut() {
    await load();
    const previous = current;
    await store(null, 'SIGNED_OUT');
    if (previous) await send('POST', '/api/auth/logout', { refresh_token: previous.refresh_token }, previous.access_token);
    return { error: null };
  },
  async resend(input: { type: 'signup'; email: string }) {
    const res = await send('POST', '/api/auth/resend', input, null);
    return { data: null, error: res.error };
  },
  /** Request a recovery email from the configured authentication provider. */
  async resetPasswordForEmail(email: string) {
    const res = await send('POST', '/api/auth/recover', { email }, null);
    return { data: null, error: res.error };
  },
  startAutoRefresh() {
    autoRefresh = true;
    if (current && current.expires_at * 1000 < Date.now() + 60_000) void refreshSession();
    else schedule();
  },
  stopAutoRefresh() {
    autoRefresh = false;
    schedule();
  },
};

/**
 * A password recovery runs beside the active session and never replaces it:
 * verifying the code yields a short-lived token that can only set a new password.
 */
export function createRecoveryAuth() {
  let recoveryToken: string | null = null;
  return {
    async verifyOtp(input: { email: string; token: string } | { token_hash: string }) {
      const res = await send<{ recovery_token: string; user: SessionUser }>('POST', '/api/auth/recover/verify', input, null);
      if (res.error) return { data: { session: null }, error: res.error };
      recoveryToken = res.data.recovery_token;
      return { data: { session: { user: res.data.user } }, error: null };
    },
    async updateUser({ password }: { password: string }) {
      if (!recoveryToken) return { data: null, error: apiError('Your reset code has expired.', 401) };
      const res = await send('POST', '/api/auth/password', { password }, recoveryToken);
      return { data: res.data, error: res.error };
    },
    async signOut(_options?: { scope: 'local' }) {
      recoveryToken = null;
      return { error: null };
    },
  };
}
