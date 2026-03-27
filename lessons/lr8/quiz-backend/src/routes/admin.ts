import { Prisma } from '@prisma/client';
import { Hono } from 'hono';
import { ZodError } from 'zod';
import { adminMiddleware } from '../middleware/admin.js';
import { authMiddleware } from '../middleware/auth.js';
import { prisma } from '../prisma.js';
import { adminService } from '../services/adminService.js';
import {
  gradeSchema,
  paginationQuerySchema,
  questionSchema,
  questionUpdateSchema,
  questionsBatchSchema,
} from '../utils/validation.js';

const adminRoute = new Hono();

adminRoute.use('*', authMiddleware);
adminRoute.use('*', adminMiddleware);

const pendingWhere = {
  score: null,
  question: { type: 'essay' as const },
} satisfies Prisma.AnswerWhereInput;

adminRoute.get('/questions', async (c) => {
  const questions = await prisma.question.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      text: true,
      type: true,
      points: true,
      categoryId: true,
      correctAnswer: true,
      createdAt: true,
      updatedAt: true,
      category: { select: { id: true, name: true, slug: true } },
      _count: { select: { answers: true } },
    },
  });
  return c.json({ questions });
});

/** Пакетное создание вопросов (createMany). */
adminRoute.post('/questions/batch', async (c) => {
  try {
    const body = await c.req.json();
    const { items } = questionsBatchSchema.parse(body);
    const result = await prisma.question.createMany({
      data: items.map((d) => ({
        text: d.text,
        type: d.type,
        categoryId: d.categoryId,
        correctAnswer: d.correctAnswer ?? null,
        points: d.points ?? 1,
      })),
    });
    return c.json({ created: result.count }, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Invalid request body', details: error.flatten() }, 400);
    }
    throw error;
  }
});

adminRoute.post('/questions', async (c) => {
  try {
    const body = await c.req.json();
    const data = questionSchema.parse(body);
    const question = await prisma.question.create({
      data: {
        text: data.text,
        type: data.type,
        categoryId: data.categoryId,
        correctAnswer: data.correctAnswer ?? null,
        points: data.points ?? 1,
      },
    });
    return c.json({ question }, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Invalid request body', details: error.flatten() }, 400);
    }
    throw error;
  }
});

adminRoute.put('/questions/:id', async (c) => {
  try {
    const body = await c.req.json();
    const data = questionUpdateSchema.parse(body);
    if (Object.keys(data).length === 0) {
      return c.json({ error: 'No fields to update' }, 400);
    }
    const id = c.req.param('id');
    const question = await prisma.question.update({
      where: { id },
      data,
    });
    return c.json({ question });
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Invalid request body', details: error.flatten() }, 400);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return c.json({ error: 'Question not found' }, 404);
    }
    throw error;
  }
});

adminRoute.get('/answers/pending', async (c) => {
  try {
    const q = c.req.query();
    const { limit, offset } = paginationQuerySchema.parse({
      limit: q.limit,
      offset: q.offset,
    });

    const [total, answers] = await Promise.all([
      prisma.answer.count({ where: pendingWhere }),
      prisma.answer.findMany({
        where: pendingWhere,
        select: {
          id: true,
          sessionId: true,
          questionId: true,
          userAnswer: true,
          score: true,
          createdAt: true,
          updatedAt: true,
          question: {
            select: {
              id: true,
              text: true,
              type: true,
              points: true,
              categoryId: true,
            },
          },
          session: {
            select: {
              id: true,
              status: true,
              userId: true,
              startedAt: true,
              expiresAt: true,
              user: {
                select: { id: true, email: true, name: true, role: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
        skip: offset,
        take: limit,
      }),
    ]);

    return c.json({ answers, total, limit, offset });
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Invalid query', details: error.flatten() }, 400);
    }
    throw error;
  }
});

adminRoute.post('/answers/:id/grade', async (c) => {
  try {
    const body = await c.req.json();
    const data = gradeSchema.parse(body);
    const answerId = c.req.param('id');

    const result = await adminService.gradeEssayAnswer(answerId, data);
    return c.json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return c.json({ error: 'Invalid request body', details: error.flatten() }, 400);
    }
    if (error instanceof Error) {
      if (error.message === 'Answer not found') {
        return c.json({ error: error.message }, 404);
      }
      if (error.message === 'Only essay answers can be graded here') {
        return c.json({ error: 'Only essay answers can be graded with this endpoint' }, 400);
      }
      if (error.message === 'Session not found') {
        return c.json({ error: error.message }, 404);
      }
    }
    throw error;
  }
});

adminRoute.get('/students/:userId/stats', async (c) => {
  const userId = c.req.param('userId');

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, name: true },
  });
  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  const completedWhere = {
    userId,
    status: 'completed' as const,
    score: { not: null },
  };

  const [totalSessions, agg] = await Promise.all([
    prisma.session.count({ where: { userId } }),
    prisma.session.aggregate({
      where: completedWhere,
      _avg: { score: true },
      _count: { _all: true },
    }),
  ]);

  const completedSessionsWithScore = agg._count._all;
  const averageScore = agg._avg.score ?? 0;

  return c.json({
    user,
    totalSessions,
    completedSessionsWithScore,
    averageScore,
  });
});

export default adminRoute;
