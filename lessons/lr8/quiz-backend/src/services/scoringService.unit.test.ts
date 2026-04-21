import { describe, expect, it } from 'vitest';
import { scoringService } from './scoringService.js';

describe('scoringService unit', () => {
  it('multiple-select: only correct answers', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'C', 'D'], ['A', 'C'])).toBe(2);
  });

  it('multiple-select: applies penalty for wrong answers', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'C', 'D'], ['A', 'B', 'C'])).toBe(1.5);
  });

  it('multiple-select: result cannot be negative', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'C'], ['X', 'Y', 'Z'])).toBe(0);
  });

  it('essay: sums criteria within max bounds', () => {
    const rubric = [
      { name: 'Clarity', maxPoints: 3 },
      { name: 'Examples', maxPoints: 2 },
    ];
    const grades = [
      { criterion: 'Clarity', points: 2 },
      { criterion: 'Examples', points: 2 },
    ];
    expect(scoringService.scoreEssay(grades, rubric)).toBe(4);
  });

  it('essay: ignores unknown criterion and caps overflow', () => {
    const rubric = [{ name: 'Code', maxPoints: 3 }];
    const grades = [
      { criterion: 'Code', points: 10 },
      { criterion: 'Unknown', points: 100 },
    ];
    expect(scoringService.scoreEssay(grades, rubric)).toBe(3);
  });
});
import { describe, expect, it } from 'vitest';
import { scoringService } from './scoringService.js';

describe('ScoringService.scoreMultipleSelect', () => {
  it('returns full score for only correct answers', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'C', 'D'], ['A', 'C'])).toBe(2);
  });

  it('applies penalty for wrong answer', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'C', 'D'], ['A', 'B', 'C'])).toBe(1.5);
  });

  it('does not go below zero', () => {
    expect(scoringService.scoreMultipleSelect(['A', 'C', 'D'], ['B', 'E'])).toBe(0);
  });
});

describe('ScoringService.scoreEssay', () => {
  const rubric = [
    { name: 'Clarity', maxPoints: 3 },
    { name: 'Examples', maxPoints: 2 },
  ];

  it('sums scores inside rubric limits', () => {
    const grades = [
      { criterion: 'Clarity', points: 2 },
      { criterion: 'Examples', points: 2 },
    ];
    expect(scoringService.scoreEssay(grades, rubric)).toBe(4);
  });

  it('caps grade by rubric max points', () => {
    const grades = [{ criterion: 'Clarity', points: 10 }];
    expect(scoringService.scoreEssay(grades, rubric)).toBe(3);
  });

  it('ignores unknown criteria', () => {
    const grades = [{ criterion: 'Unknown', points: 10 }];
    expect(scoringService.scoreEssay(grades, rubric)).toBe(0);
  });
});
