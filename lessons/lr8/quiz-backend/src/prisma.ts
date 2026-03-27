import { PrismaClient } from '@prisma/client';

const SLOW_MS = 100;

export const prisma = new PrismaClient({
  log:
    process.env.NODE_ENV === 'development'
      ? [{ level: 'query', emit: 'event' }, 'warn', 'error']
      : ['warn', 'error'],
});

if (process.env.NODE_ENV === 'development') {
  prisma.$on('query', (e) => {
    if (e.duration > SLOW_MS) {
      console.warn(`[slow query] ${e.duration}ms`, e.query.slice(0, 400));
    }
  });
}
