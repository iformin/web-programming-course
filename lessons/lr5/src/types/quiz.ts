export interface Question {
  id: string | number;
  type: 'multiple-select' | 'essay';
  question: string;
  options?: string[];
  correctAnswer?: number;
  minLength?: number;
  maxLength?: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface Answer {
  questionId: string | number;
  /** В тестах и утилитах может отсутствовать */
  selectedAnswers?: number[];
  isCorrect: boolean;
  /** Для подсчёта в utils/score и отображения результатов */
  pointsEarned?: number;
}

export type GameStatus = "idle" | "playing" | "finished";
export type Theme = "light" | "dark";
