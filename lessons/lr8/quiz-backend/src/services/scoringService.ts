/** Баллы по критерию эссе после ручной проверки. */
export interface EssayGrade {
  criterion: string;
  points: number;
}

/** Максимум баллов по каждому критерию в рубрике. */
export interface RubricCriterion {
  name: string;
  maxPoints: number;
}

export class ScoringService {
  /**
   * Multiple-select: за каждый выбранный вариант +1 если верный, −0.5 если неверный.
   */
  scoreMultipleSelect(correctAnswers: string[], studentAnswers: string[]): number {
    let score = 0;
    for (const answer of studentAnswers) {
      score += correctAnswers.includes(answer) ? 1 : -0.5;
    }
    return Math.max(0, score);
  }

  /**
   * Эссе: сумма баллов по критериям, каждое значение не больше max из рубрики, неизвестные критерии пропускаются.
   */
  scoreEssay(grades: EssayGrade[], rubric: RubricCriterion[]): number {
    let total = 0;
    for (const grade of grades) {
      const criterion = rubric.find((r) => r.name === grade.criterion);
      if (!criterion) continue;
      total += Math.min(grade.points, criterion.maxPoints);
    }
    return total;
  }
}

export const scoringService = new ScoringService();
