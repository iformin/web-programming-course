import { prisma } from '../prisma.js';
import { scoringService } from './scoringService.js';

export class SessionService {
  private parseCorrectAnswers(correctAnswer: string | null): string[] {
    if (!correctAnswer) return [];
    try {
      const parsed = JSON.parse(correctAnswer) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x));
      }
    } catch {
      /* не JSON — считаем пустым */
    }
    return [];
  }

  /** Нормализация raw-балла к `question.points` по числу правильных вариантов (см. GUIDE). */
  private normalizeMultipleSelectScore(
    raw: number,
    correctCount: number,
    maxPoints: number
  ): number {
    if (correctCount <= 0) return 0;
    const scaled = (raw / correctCount) * maxPoints;
    return Math.max(0, Math.min(maxPoints, scaled));
  }

  async createSession(
    userId: string,
    opts: { categoryIds?: string[]; questionCount: number }
  ) {
    const where = opts.categoryIds?.length
      ? { categoryId: { in: opts.categoryIds } }
      : {};

    const available = await prisma.question.count({ where });
    if (available < opts.questionCount) {
      throw new Error('Not enough questions for this quiz');
    }

    const all = await prisma.question.findMany({ where });
    const shuffled = [...all].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, opts.questionCount);

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    const session = await prisma.session.create({
      data: {
        userId,
        expiresAt,
        selectedQuestionIds: JSON.stringify(selected.map((q) => q.id)),
      },
    });

    return {
      session,
      questions: selected.map((q) => ({
        id: q.id,
        text: q.text,
        type: q.type,
        points: q.points,
      })),
    };
  }

  async submitAnswer(
    sessionId: string,
    questionId: string,
    userAnswer: string | string[],
    userId: string
  ) {
    return await prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
      });

      if (!session) {
        throw new Error('Session not found');
      }
      if (session.userId !== userId) {
        throw new Error('Forbidden');
      }
      if (session.status !== 'in_progress') {
        throw new Error('Session is not active');
      }
      if (session.expiresAt < new Date()) {
        await tx.session.update({
          where: { id: sessionId },
          data: { status: 'expired' },
        });
        throw new Error('Session expired');
      }

      if (session.selectedQuestionIds) {
        const allowed = JSON.parse(session.selectedQuestionIds) as string[];
        if (!allowed.includes(questionId)) {
          throw new Error('Question is not part of this session');
        }
      }

      const question = await tx.question.findUnique({
        where: { id: questionId },
      });
      if (!question) {
        throw new Error('Question not found');
      }

      let userAnswerStr: string;
      let score: number | null = null;
      let isCorrect: boolean | null = null;

      if (question.type === 'multiple-select') {
        const student =
          typeof userAnswer === 'string'
            ? (JSON.parse(userAnswer) as unknown)
            : userAnswer;
        if (!Array.isArray(student)) {
          throw new Error('Invalid answer format for multiple-select');
        }
        const studentStr = student.map((x) => String(x));
        userAnswerStr = JSON.stringify(studentStr);

        const correct = this.parseCorrectAnswers(question.correctAnswer);
        const raw = scoringService.scoreMultipleSelect(correct, studentStr);
        score = this.normalizeMultipleSelectScore(
          raw,
          correct.length,
          question.points
        );

        const correctSet = new Set(correct);
        const studentSet = new Set(studentStr);
        isCorrect =
          correct.length > 0 &&
          studentStr.length === correct.length &&
          [...correctSet].every((c) => studentSet.has(c)) &&
          [...studentSet].every((s) => correctSet.has(s));
      } else if (question.type === 'essay') {
        const text =
          typeof userAnswer === 'string'
            ? userAnswer
            : Array.isArray(userAnswer)
              ? userAnswer.join('\n')
              : String(userAnswer);
        userAnswerStr = text;
        score = null;
        isCorrect = null;
      } else {
        userAnswerStr =
          typeof userAnswer === 'string'
            ? userAnswer
            : JSON.stringify(userAnswer);
        score = null;
      }

      return await tx.answer.upsert({
        where: {
          sessionId_questionId: { sessionId, questionId },
        },
        create: {
          sessionId,
          questionId,
          userAnswer: userAnswerStr,
          score,
          isCorrect,
        },
        update: {
          userAnswer: userAnswerStr,
          score,
          isCorrect,
        },
      });
    });
  }

  async submitSession(sessionId: string, userId: string) {
    return await prisma.$transaction(async (tx) => {
      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: { answers: true },
      });

      if (!session) {
        throw new Error('Session not found');
      }
      if (session.userId !== userId) {
        throw new Error('Forbidden');
      }
      if (session.status !== 'in_progress') {
        throw new Error('Session is not in progress');
      }
      if (session.expiresAt < new Date()) {
        throw new Error('Session expired');
      }

      const totalScore = session.answers.reduce<number>(
        (sum: number, a: { score: number | null }) => sum + (a.score ?? 0),
        0,
      );

      return await tx.session.update({
        where: { id: sessionId },
        data: {
          status: 'completed',
          score: totalScore,
          completedAt: new Date(),
        },
      });
    });
  }

  async getSessionForUser(sessionId: string, userId: string) {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      select: {
        id: true,
        userId: true,
        status: true,
        score: true,
        selectedQuestionIds: true,
        startedAt: true,
        expiresAt: true,
        completedAt: true,
        createdAt: true,
        updatedAt: true,
        answers: {
          select: {
            id: true,
            sessionId: true,
            questionId: true,
            userAnswer: true,
            score: true,
            isCorrect: true,
            createdAt: true,
            updatedAt: true,
            question: {
              select: {
                id: true,
                text: true,
                type: true,
                points: true,
                categoryId: true,
                createdAt: true,
                updatedAt: true,
              },
            },
          },
        },
      },
    });

    if (!session) {
      return null;
    }
    if (session.userId !== userId) {
      throw new Error('Forbidden');
    }

    return session;
  }
}

export const sessionService = new SessionService();
