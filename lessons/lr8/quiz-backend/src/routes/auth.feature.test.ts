import { beforeAll, describe, expect, it } from 'vitest';
import { app } from '../app.js';

describe('auth feature', () => {
  beforeAll(() => {
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret';
  });

  it('auth flow: github callback with test code returns token', async () => {
    const response = await app.request('/api/auth/github/callback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'test_lr10' }),
    });
    expect(response.status).toBe(200);
    const data = (await response.json()) as { token?: string };
    expect(typeof data.token).toBe('string');
  });

  it('invalid payload returns 400', async () => {
    const response = await app.request('/api/auth/github/callback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(response.status).toBe(400);
  });

  it('no token on /me returns 401', async () => {
    const response = await app.request('/api/auth/me');
    expect(response.status).toBe(401);
  });
});
import { beforeAll, describe, expect, it } from 'vitest';
import { app } from '../app.js';

describe('auth routes feature', () => {
  beforeAll(() => {
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret';
  });

  it('returns 400 for invalid github callback payload', async () => {
    const response = await app.request('/api/auth/github/callback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
  });

  it('returns 401 for /me without token', async () => {
    const response = await app.request('/api/auth/me');
    expect(response.status).toBe(401);
  });

  it('returns 401 for /me with invalid token', async () => {
    const response = await app.request('/api/auth/me', {
      headers: { Authorization: 'Bearer invalid-token' },
    });
    expect(response.status).toBe(401);
  });
});
