import { describe, expect, it } from 'vitest';
import { scoringService } from './scoringService.js';

describe('ScoringService.scoreMultipleSelect', () => {
  it('два верных из трёх возможных: A и C дают 2', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'C', 'D'], ['A', 'C'])).toBe(2);
  });

  it('смесь верного и лишнего: A,B,C при эталоне A,C,D → 1.5', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'C', 'D'], ['A', 'B', 'C'])).toBe(1.5);
  });

  it('только неверные варианты: сумма отрицательная, итог 0', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'C', 'D'], ['B', 'E'])).toBe(0);
  });

  it('пустой ответ студента даёт 0', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'B'], [])).toBe(0);
  });

  it('все выбранные верны: совпадает с количеством выбранных', () => {
    expect(scoringService.scoreMultipleSelect(['X', 'Y', 'Z'], ['X', 'Y', 'Z'])).toBe(3);
  });
});

describe('ScoringService.scoreEssay', () => {
  const rubric = [
    { name: 'Clarity', maxPoints: 3 },
    { name: 'Examples', maxPoints: 2 },
    { name: 'Detail', maxPoints: 2 },
    { name: 'Code', maxPoints: 3 },
  ];

  it('сумма баллов по рубрике без превышений', () => {
    const grades = [
      { criterion: 'Clarity', points: 2 },
      { criterion: 'Examples', points: 2 },
    ];
    expect(scoringService.scoreEssay(grades, rubric)).toBe(4);
  });

  it('балл по критерию обрезается по max из рубрики', () => {
    const grades = [{ criterion: 'Clarity', points: 10 }];
    expect(scoringService.scoreEssay(grades, rubric)).toBe(3);
  });

  it('критерий не из рубрики не учитывается', () => {
    const grades = [
      { criterion: 'Clarity', points: 1 },
      { criterion: 'Unknown', points: 100 },
    ];
    expect(scoringService.scoreEssay(grades, rubric)).toBe(1);
  });

  it('пустые оценки дают 0', () => {
    expect(scoringService.scoreEssay([], rubric)).toBe(0);
  });

  it('полная рубрика: максимально возможная сумма', () => {
    const grades = rubric.map((c) => ({ criterion: c.name, points: c.maxPoints }));
    expect(scoringService.scoreEssay(grades, rubric)).toBe(10);
  });
});
