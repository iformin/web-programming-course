import { describe, it, expect, beforeEach } from 'vitest';
import { GameStore } from './gameStore';

describe('GameStore', () => {
  let store: GameStore;

  beforeEach(() => {
    store = new GameStore();
  });

  describe('initialization', () => {
    it('starts with correct default state', () => {
      expect(store.gameStatus).toBe('idle');
      expect(store.currentQuestionIndex).toBe(0);
      expect(store.selectedAnswers).toEqual([]);
      expect(store.questions).toEqual([]);
      expect(store.answeredQuestions).toEqual([]);
      expect(store.score).toBe(0);
    });
  });

  describe('toggleAnswer', () => {
    it('adds answer to selection', () => {
      store.toggleAnswer(0);
      expect(store.selectedAnswers).toEqual([0]);
    });

    it('removes answer if already selected', () => {
      store.selectedAnswers = [0, 1, 2];
      store.toggleAnswer(1);
      expect(store.selectedAnswers).toEqual([0, 2]);
    });

    it('maintains order when adding multiple answers', () => {
      store.toggleAnswer(2);
      store.toggleAnswer(0);
      store.toggleAnswer(1);
      expect(store.selectedAnswers).toEqual([2, 0, 1]);
    });
  });

  describe('nextQuestion', () => {
    beforeEach(() => {
      store.questions = [
        {
          id: '1',
          type: 'multiple-select',
          question: 'Q1',
          options: [],
          difficulty: 'easy',
        },
        {
          id: '2',
          type: 'essay',
          question: 'Q2',
          difficulty: 'medium',
        },
      ];
      store.currentQuestionIndex = 0;
      store.gameStatus = 'playing';
    });

    it('increments question index', () => {
      store.nextQuestion();
      expect(store.currentQuestionIndex).toBe(1);
    });

    it('clears selected answers', () => {
      store.selectedAnswers = [0, 1];
      store.nextQuestion();
      expect(store.selectedAnswers).toEqual([]);
    });

    it('on last question finishes game instead of incrementing index', () => {
      store.currentQuestionIndex = 1;
      store.nextQuestion();
      expect(store.gameStatus).toBe('finished');
      expect(store.currentQuestionIndex).toBe(1);
    });
  });

  describe('computed properties', () => {
    beforeEach(() => {
      store.questions = [
        {
          id: '1',
          type: 'multiple-select',
          question: 'Q1',
          options: [],
          difficulty: 'easy',
        },
        {
          id: '2',
          type: 'essay',
          question: 'Q2',
          difficulty: 'medium',
        },
        {
          id: '3',
          type: 'multiple-select',
          question: 'Q3',
          options: [],
          difficulty: 'hard',
        },
      ];
      store.gameStatus = 'playing';
    });

    it('currentQuestion returns correct question', () => {
      store.currentQuestionIndex = 1;
      expect(store.currentQuestion?.id).toBe('2');
    });

    it('currentQuestion returns null for invalid index', () => {
      store.currentQuestionIndex = 99;
      expect(store.currentQuestion).toBeNull();
    });

    it('isLastQuestion returns true for last question', () => {
      store.currentQuestionIndex = 2;
      expect(store.isLastQuestion).toBe(true);
    });

    it('isLastQuestion returns false for non-last question', () => {
      store.currentQuestionIndex = 0;
      expect(store.isLastQuestion).toBe(false);
    });
  });
});

describe('LR7: GameStore', () => {
  let store: GameStore;

  beforeEach(() => {
    store = new GameStore();
  });

  it('setQuestionsFromAPI переводит в playing и сбрасывает счёт и ответы', () => {
    store.score = 99;
    store.answeredQuestions = [
      { questionId: 1, selectedAnswers: [0], isCorrect: true },
    ];
    const qs = [
      {
        id: 'x',
        type: 'multiple-select' as const,
        question: 'Q?',
        options: ['a', 'b'],
        correctAnswer: 0,
        difficulty: 'easy' as const,
      },
    ];
    store.setQuestionsFromAPI(qs);
    expect(store.gameStatus).toBe('playing');
    expect(store.questions).toEqual(qs);
    expect(store.score).toBe(0);
    expect(store.answeredQuestions).toEqual([]);
    expect(store.currentQuestionIndex).toBe(0);
  });

  it('saveCurrentAnswer для multiple-select сохраняет выбор и верность по correctAnswer', () => {
    store.questions = [
      {
        id: 1,
        type: 'multiple-select',
        question: '2+2',
        options: ['3', '4'],
        correctAnswer: 1,
        difficulty: 'easy',
      },
    ];
    store.gameStatus = 'playing';
    store.selectedAnswers = [1];
    store.saveCurrentAnswer();
    expect(store.answeredQuestions).toHaveLength(1);
    expect(store.answeredQuestions[0].questionId).toBe(1);
    expect(store.answeredQuestions[0].isCorrect).toBe(true);
    expect(store.answeredQuestions[0].selectedAnswers).toEqual([1]);
  });

  it('saveCurrentAnswer для essay сохраняет ответ с isCorrect: false', () => {
    store.questions = [
      {
        id: 'e1',
        type: 'essay',
        question: 'Опишите',
        difficulty: 'hard',
      },
    ];
    store.gameStatus = 'playing';
    store.selectedAnswers = [];
    store.saveCurrentAnswer();
    expect(store.answeredQuestions[0].isCorrect).toBe(false);
  });

  it('updateAnswerResult обновляет флаг и добавляет баллы к score', () => {
    store.answeredQuestions = [
      { questionId: 10, selectedAnswers: [0], isCorrect: false },
    ];
    store.updateAnswerResult(10, true, 7);
    expect(store.answeredQuestions[0].isCorrect).toBe(true);
    expect(store.score).toBe(7);
  });

  it('resetGame возвращает store в исходное idle-состояние', () => {
    store.gameStatus = 'finished';
    store.questions = [{ id: 1, type: 'essay', question: 'x', difficulty: 'easy' }];
    store.score = 5;
    store.resetGame();
    expect(store.gameStatus).toBe('idle');
    expect(store.questions).toEqual([]);
    expect(store.score).toBe(0);
  });

  it('progress отражает долю пройденных вопросов', () => {
    store.questions = [
      { id: 1, type: 'multiple-select', question: 'a', options: [], difficulty: 'easy' },
      { id: 2, type: 'multiple-select', question: 'b', options: [], difficulty: 'easy' },
      { id: 3, type: 'multiple-select', question: 'c', options: [], difficulty: 'easy' },
    ];
    store.gameStatus = 'playing';
    store.currentQuestionIndex = 1;
    expect(store.progress).toBeCloseTo((2 / 3) * 100, 5);
  });
});

describe('LR7: GameStore integration', () => {
  it('multiple-select then essay: full flow ends in finished', () => {
    const store = new GameStore();

    store.setQuestionsFromAPI([
      {
        id: 'q1',
        type: 'multiple-select',
        question: '2 + 2 = ?',
        options: ['3', '4', '5'],
        correctAnswer: 1,
        difficulty: 'easy',
      },
      {
        id: 'q2',
        type: 'essay',
        question: 'Объясни своими словами',
        difficulty: 'medium',
      },
    ]);

    expect(store.currentQuestion?.id).toBe('q1');
    expect(store.progress).toBe(50);

    store.selectedAnswers = [1];
    store.saveCurrentAnswer();
    store.updateAnswerResult('q1', true, 10);
    expect(store.score).toBe(10);
    expect(store.correctAnswersCount).toBe(1);
    store.nextQuestion();

    expect(store.currentQuestion?.id).toBe('q2');
    store.selectedAnswers = [];
    store.saveCurrentAnswer();
    store.updateAnswerResult('q2', false, 0);
    expect(store.answeredQuestions).toHaveLength(2);
    expect(store.score).toBe(10);

    store.nextQuestion();
    expect(store.gameStatus).toBe('finished');
    expect(store.currentQuestionIndex).toBe(1);
  });
});
