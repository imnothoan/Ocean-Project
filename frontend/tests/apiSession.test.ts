import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (key: string) => store.get(key) ?? null,
    setItem: async (key: string, value: string) => void store.set(key, value),
    removeItem: async (key: string) => void store.delete(key),
  },
}));

const session = {
  access_token: 'access',
  refresh_token: 'refresh',
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  expires_in: 3600,
  token_type: 'bearer',
  user: { id: 'member-1', email: 'member@ocean.local', app_metadata: {} },
};

describe('api session', () => {
  beforeEach(() => {
    store.clear();
    vi.resetModules();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ session }), { status: 200 })),
    );
  });

  it('sees a member who signs in after the app opened as a guest', async () => {
    const { auth } = await import('../src/lib/api');
    expect((await auth.getUser()).data.user).toBeNull();
    await auth.signUp({ email: 'member@ocean.local', password: 'secret123' });
    expect((await auth.getUser()).data.user?.id).toBe('member-1');
    expect((await auth.getSession()).data.session?.access_token).toBe('access');
    await auth.stopAutoRefresh();
  });
});
