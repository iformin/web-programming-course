import { sign } from 'hono/jwt';
import { beforeAll, describe, expect, it } from 'vitest';
import { app } from '../app.js';
import { prisma } from '../prisma.js';

describe('sessions/admin feature', () => {
  let studentToken = '';

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret';

    const user = await prisma.user.upsert({
      where: { githubId: 'lr10-feature-student' },
      update: {},
      create: {
        githubId: 'lr10-feature-student',
        email: 'lr10-feature-student@example.com',
        name: 'LR10 Student',
      },
    });

    studentToken = await sign({ userId: user.id }, process.env.JWT_SECRET, 'HS256');
  });

  it('session flow security: invalid token returns 401', async () => {
    const response = await app.request('/api/sessions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer invalid-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ questionCount: 3 }),
    });
    expect(response.status).toBe(401);
  });

  it('session flow validation: invalid payload returns 400', async () => {
    const response = await app.request('/api/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ questionCount: 0 }),
    });
    expect(response.status).toBe(400);
  });

  it('role-based restriction: student on admin endpoint returns 403', async () => {
    const response = await app.request('/api/admin/questions', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(response.status).toBe(403);
  });
});
import { sign } from 'hono/jwt';
import { beforeAll, describe, expect, it } from 'vitest';
import { app } from '../app.js';
import { prisma } from '../prisma.js';

describe('sessions/admin routes feature', () => {
  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-secret';

    await prisma.user.upsert({
      where: { githubId: 'feature-student' },
      update: {},
      create: {
        githubId: 'feature-student',
        email: 'feature-student@example.com',
        name: 'Feature Student',
      },
    });
  });

  it('returns 401 for sessions endpoint without token', async () => {
    const response = await app.request('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(response.status).toBe(401);
  });

  it('returns 401 for sessions endpoint with invalid token', async () => {
    const response = await app.request('/api/sessions/session-id', {
      headers: { Authorization: 'Bearer invalid-token' },
    });
    expect(response.status).toBe(401);
  });

  it('returns 403 for student token on admin endpoint', async () => {
    const user = await prisma.user.findUnique({ where: { githubId: 'feature-student' } });
    expect(user).not.toBeNull();
    const token = await sign({ userId: user!.id }, process.env.JWT_SECRET!, 'HS256');

    const response = await app.request('/api/admin/questions', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status).toBe(403);
  });
});
