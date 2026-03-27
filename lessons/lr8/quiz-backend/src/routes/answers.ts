import { Hono } from 'hono';
import { ZodError } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { sessionService } from '../services/sessionService.js';
import { answerSchema, submitSessionSchema } from '../utils/validation.js';

const answersRoute = new Hono();

answersRoute.use('*', authMiddleware);

function mapServiceError(message: string) {
  if (message === 'Forbidden') return { status: 403 as const, body: { error: message } };
  if (message === 'Session not found' || message === 'Question not found') {
    return { status: 404 as const, body: { error: message } };
  }
  return { status: 400 as const, body: { error: message } };
}

answersRoute.post('/:id/answers', async (c) => {
  const userId = c.get('userId');
  const sessionId = c.req.param('id');
  try {
    const body = await c.req.json();
    const data = answerSchema.parse(body);
    if (data.sessionId !== sessionId) {
      return c.json(
        {
          error: 'sessionId in body must match URL',
          details: { pathSessionId: sessionId, bodySessionId: data.sessionId },
        },
        400,
      );
    }
    const answer = await sessionService.submitAnswer(
      sessionId,
      data.questionId,
      data.userAnswer,
      userId,
    );
    return c.json({ answer });
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Invalid request body', details: error.flatten() }, 400);
    }
    if (error instanceof Error) {
      const { status, body } = mapServiceError(error.message);
      return c.json(body, status);
    }
    throw error;
  }
});

answersRoute.post('/:id/submit', async (c) => {
  const userId = c.get('userId');
  const sessionId = c.req.param('id');
  try {
    const body = await c.req.json().catch(() => ({}));
    submitSessionSchema.parse(body);
    const session = await sessionService.submitSession(sessionId, userId);
    return c.json({ session });
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Invalid request body', details: error.flatten() }, 400);
    }
    if (error instanceof Error) {
      const { status, body } = mapServiceError(error.message);
      return c.json(body, status);
    }
    throw error;
  }
});

export default answersRoute;
