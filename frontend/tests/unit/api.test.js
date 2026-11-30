import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('frontend/src/lib/api.js', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    global.fetch = vi.fn();
  });

  it('does NOT trigger demo mode on HTTP 4xx/5xx responses from a live backend', async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ success: false, error: '[AUTH] Invalid credentials.' }),
    });

    const { authAPI } = await import('@/lib/api');

    await expect(
      authAPI.login({ email: 'user@quizzz.io', password: 'wrong' })
    ).rejects.toThrow('[AUTH] Invalid credentials.');

    // Subsequent call should STILL hit fetch (not switched to DEMO_MODE)
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, data: { token: 'real-jwt', user: { username: 'alice' } } }),
    });

    const ok = await authAPI.login({ email: 'user@quizzz.io', password: 'correct' });
    expect(ok.data.token).toBe('real-jwt');
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('falls back to demo mode on network failure', async () => {
    global.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const { authAPI } = await import('@/lib/api');
    const res = await authAPI.register({
      username: 'demo_user',
      email: 'demo@quizzz.io',
      password: 'Password123!',
    });

    expect(res.success).toBe(true);
    expect(res.data.token).toBe('demo_token');
    expect(res.data.user.username).toBe('demo_user');
  });
});
