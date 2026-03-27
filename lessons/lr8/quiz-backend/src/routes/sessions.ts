import { Hono } from 'hono';
import { ZodError } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { sessionService } from '../services/sessionService.js';
import { createSessionSchema } from '../utils/validation.js';

const sessionsRoute = new Hono();

sessionsRoute.use('*', authMiddleware);

sessionsRoute.post('/', async (c) => {
  const userId = c.get('userId');
  try {
    const body = await c.req.json();
    const data = createSessionSchema.parse(body);
    const { session, questions } = await sessionService.createSession(userId, {
      categoryIds: data.categoryIds,
      questionCount: data.questionCount,
    });

    return c.json(
      {
        session: {
          id: session.id,
          userId: session.userId,
          status: session.status,
          score: session.score,
          totalQuestions: questions.length,
          startedAt: session.startedAt,
          expiresAt: session.expiresAt,
          completedAt: session.completedAt,
        },
        questions,
        questionIds: questions.map((q) => q.id),
      },
      201,
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Invalid request body', details: error.flatten() }, 400);
    }
    if (error instanceof Error) {
      const msg = error.message;
      if (msg === 'Not enough questions for this quiz') {
        return c.json({ error: msg }, 400);
      }
    }
    throw error;
  }
});

sessionsRoute.get('/:id', async (c) => {
  const userId = c.get('userId');
  const id = c.req.param('id');
  try {
    const session = await sessionService.getSessionForUser(id, userId);
    if (!session) {
      return c.json({ error: 'Session not found' }, 404);
    }
    return c.json({ session });
  } catch (error) {
    if (error instanceof Error && error.message === 'Forbidden') {
      return c.json({ error: 'Forbidden' }, 403);
    }
    throw error;
  }
});

export default sessionsRoute;
