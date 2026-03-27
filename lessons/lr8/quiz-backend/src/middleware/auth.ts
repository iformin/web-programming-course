import type { MiddlewareHandler } from 'hono';
import { verifyJwtFromHeader } from '../utils/jwt.js';

export const authMiddleware: MiddlewareHandler = async (c, next) => {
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

  const userId =
    typeof verified.payload.userId === 'string' ? verified.payload.userId : '';

  if (!userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  c.set('userId', userId);
  await next();
};
