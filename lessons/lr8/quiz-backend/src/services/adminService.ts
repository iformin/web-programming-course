import { prisma } from '../prisma.js';
import { scoringService } from './scoringService.js';
import type { GradeInput } from '../utils/validation.js';

export class AdminService {
  /**
   * Оценка essay + при полной проверке всех ответов сессии — пересчёт Session.score.
   */
  async gradeEssayAnswer(answerId: string, input: GradeInput) {
    return prisma.$transaction(async (tx) => {
      const answer = await tx.answer.findUnique({
        where: { id: answerId },
        include: { question: true },
      });

      if (!answer) {
        throw new Error('Answer not found');
      }
      if (answer.question.type !== 'essay') {
        throw new Error('Only essay answers can be graded here');
      }

      const score = scoringService.scoreEssay(input.grades, input.rubric);

      await tx.answer.update({
        where: { id: answerId },
        data: { score, isCorrect: null },
      });

      const sessionId = answer.sessionId;

      const session = await tx.session.findUnique({
        where: { id: sessionId },
        include: { answers: true },
      });

      if (!session) {
        throw new Error('Session not found');
      }

      const allHaveScore = session.answers.every((a) => a.score !== null);
      const totalScore = session.answers.reduce((sum, a) => sum + (a.score ?? 0), 0);

      if (allHaveScore) {
        await tx.session.update({
          where: { id: sessionId },
          data: { score: totalScore },
        });
      }

      const updatedAnswer = await tx.answer.findUnique({ where: { id: answerId } });
      const updatedSession = await tx.session.findUnique({ where: { id: sessionId } });

      return { answer: updatedAnswer, session: updatedSession };
    });
  }
}

export const adminService = new AdminService();
