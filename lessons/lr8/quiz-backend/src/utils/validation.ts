import { z } from 'zod';

export const githubCallbackSchema = z.object({
  code: z.string().min(1, 'code is required'),
});

export type GitHubCallbackInput = z.infer<typeof githubCallbackSchema>;

export const createSessionSchema = z.object({
  categoryIds: z.array(z.string()).optional(),
  questionCount: z.number().int().min(1).max(100).optional().default(10),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;

/** Ответ на вопрос: id сессии в теле должен совпадать с `:id` в URL. */
export const answerSchema = z.object({
  questionId: z.string().min(1),
  userAnswer: z.union([z.string(), z.array(z.string())]),
  sessionId: z.string().min(1),
});

export type AnswerInput = z.infer<typeof answerSchema>;

/** Тело POST /api/sessions/:id/submit — без лишних полей. */
export const submitSessionSchema = z.object({}).strict();

export type SubmitSessionInput = z.infer<typeof submitSessionSchema>;

/** Оценка эссе (ручная проверка). */
export const gradeSchema = z.object({
  grades: z
    .array(
      z.object({
        criterion: z.string().min(1),
        points: z.number().min(0),
      }),
    )
    .min(1),
  rubric: z
    .array(
      z.object({
        name: z.string().min(1),
        maxPoints: z.number().positive(),
      }),
    )
    .min(1),
});

export type GradeInput = z.infer<typeof gradeSchema>;

/** Создание вопроса (admin). */
export const questionSchema = z.object({
  text: z.string().min(1),
  type: z.enum(['multiple-select', 'essay']),
  categoryId: z.string().min(1),
  correctAnswer: z.string().nullable().optional(),
  points: z.number().int().min(1).optional(),
});

export type QuestionInput = z.infer<typeof questionSchema>;

/** Частичное обновление вопроса (admin). */
export const questionUpdateSchema = questionSchema.partial();

export type QuestionUpdateInput = z.infer<typeof questionUpdateSchema>;

/** Query: ?limit=&offset= для списков (admin). */
export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Пакетное создание вопросов (admin). */
export const questionsBatchSchema = z.object({
  items: z.array(questionSchema).min(1).max(50),
});

export type QuestionsBatchInput = z.infer<typeof questionsBatchSchema>;
