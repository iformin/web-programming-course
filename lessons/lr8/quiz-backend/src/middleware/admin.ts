import type { MiddlewareHandler } from 'hono';
import { prisma } from '../prisma.js';

/** После authMiddleware: только пользователи с role === "admin". */
export const adminMiddleware: MiddlewareHandler = async (c, next) => {
  const userId = c.get('userId');
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== 'admin') {
    return c.json({ error: 'Forbidden: admin only' }, 403);
  }
  await next();
};
