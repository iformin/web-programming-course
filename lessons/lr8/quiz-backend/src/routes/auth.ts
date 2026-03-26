import { Hono } from 'hono';
import { sign, verify } from 'hono/jwt';
import { PrismaClient } from '@prisma/client';
import { ZodError } from 'zod';
import { getGitHubUserByCode, GitHubServiceError } from '../github.js';
import { githubCallbackSchema } from '../utils/validation.js';

const prisma = new PrismaClient();
const authRoute = new Hono();

async function verifyJwtFromHeader(authHeader: string | undefined) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: 'Unauthorized' as const };
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { error: 'Unauthorized' as const };
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return { error: 'JWT secret is not configured' as const };
  }

  try {
    const payload = await verify(token, secret, 'HS256');
    return { payload };
  } catch {
    return { error: 'Invalid token' as const };
  }
}

authRoute.post('/github/callback', async (c) => {
  try {
    const body = await c.req.json();
    const { code } = githubCallbackSchema.parse(body);

    const githubUser = await getGitHubUserByCode(code);

    const user = await prisma.user.upsert({
      where: { githubId: String(githubUser.id) },
      update: {
        email: githubUser.email ?? `${githubUser.id}@users.noreply.github.com`,
        name: githubUser.name ?? `github_${githubUser.id}`,
      },
      create: {
        githubId: String(githubUser.id),
        email: githubUser.email ?? `${githubUser.id}@users.noreply.github.com`,
        name: githubUser.name ?? `github_${githubUser.id}`,
      },
    });

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return c.json({ error: 'JWT secret is not configured' }, 500);
    }

    const token = await sign(
      {
        userId: user.id,
        email: user.email,
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
      },
      secret,
      'HS256',
    );

    return c.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        githubId: user.githubId,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Invalid request body', details: error.flatten() }, 400);
    }

    if (error instanceof GitHubServiceError) {
      return c.json({ error: error.message }, error.statusCode);
    }

    return c.json({ error: 'Failed to authenticate with GitHub' }, 500);
  }
});

authRoute.get('/me', async (c) => {
  const verified = await verifyJwtFromHeader(c.req.header('Authorization'));

  if ('error' in verified) {
    if (verified.error === 'JWT secret is not configured') {
      return c.json({ error: verified.error }, 500);
    }
    if (verified.error === 'Invalid token') {
      return c.json({ error: 'Invalid token' }, 401);
    }
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const userId = typeof verified.payload.userId === 'string'
    ? verified.payload.userId
    : '';

  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  return c.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      githubId: user.githubId,
      createdAt: user.createdAt,
    },
  });
});

export default authRoute;
