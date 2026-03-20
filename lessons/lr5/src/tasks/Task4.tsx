import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { gameStore } from '../stores/gameStore';
import { useUIStore } from '../stores/uiStore';
import {
  usePostApiSessions,
  usePostApiSessionsSessionIdAnswers,
  usePostApiSessionsSessionIdSubmit,
} from '../../generated/api/sessions/sessions';
import type { QuestionPreview } from '../../generated/api/quizBattleAPI.schemas';
import type { Question } from '../types/quiz';
import { QuizButton } from '../components/quiz/QuizButton';
import { QuizProgress } from '../components/quiz/QuizProgress';
import { MultipleSelectQuestion } from '../components/quiz/MultipleSelectQuestion';
import { EssayQuestion } from '../components/quiz/EssayQuestion';

const Task4 = observer(() => {
  const { gameStatus, currentQuestion, selectedAnswers, score, progress } = gameStore;

  const theme = useUIStore((state) => state.theme);
  const soundEnabled = useUIStore((state) => state.soundEnabled);
  const toggleTheme = useUIStore((state) => state.toggleTheme);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [essayAnswer, setEssayAnswer] = useState('');

  const createSession = usePostApiSessions();
  const submitAnswer = usePostApiSessionsSessionIdAnswers();
  const submitSession = usePostApiSessionsSessionIdSubmit();

  const mapApiQuestionToUi = (question: QuestionPreview): Question | null => {
    return {
      id: question.id,
      type: question.type,
      question: question.question,
      options: question.options,
      correctAnswer: -1,
      minLength: question.minLength,
      maxLength: question.maxLength,
      difficulty: question.difficulty,
    };
  };

  const handleStartGame = () => {
    setSubmitError(null);
    createSession.mutate(
      {
        data: {},
      },
      {
        onSuccess: (response) => {
          setSessionId(response.sessionId);

          const mappedQuestions = (response.questions ?? [])
            .map(mapApiQuestionToUi)
            .filter((q): q is Question => q !== null);

          if (mappedQuestions.length === 0) {
            setSubmitError('Сервер не вернул доступные вопросы.');
            return;
          }

          gameStore.setQuestionsFromAPI(mappedQuestions);
        },
        onError: () => {
          setSubmitError('Не удалось создать игровую сессию.');
        },
      },
    );
  };

  const handleNextQuestion = () => {
    if (!sessionId || !currentQuestion) return;

    const isEssay = currentQuestion.type === 'essay';
    const trimmedEssay = essayAnswer.trim();

    if (!isEssay && selectedAnswers.length === 0) return;
    if (isEssay) {
      const minLength = currentQuestion.minLength ?? 1;
      if (trimmedEssay.length < minLength) return;
    }

    gameStore.saveCurrentAnswer();

    submitAnswer.mutate(
      {
        sessionId,
        data: isEssay
          ? {
              questionId: String(currentQuestion.id),
              text: trimmedEssay,
            }
          : {
              questionId: String(currentQuestion.id),
              selectedOptions: selectedAnswers,
            },
      },
      {
        onSuccess: (response) => {
          if ('pointsEarned' in response) {
            gameStore.updateAnswerResult(
              currentQuestion.id,
              response.status === 'correct' || response.status === 'partial',
              response.pointsEarned,
            );
          }
          setEssayAnswer('');
          if (gameStore.isLastQuestion) {
            completeSession();
          } else {
            gameStore.nextQuestion();
          }
        },
        onError: () => {
          setSubmitError('Ошибка отправки ответа. Переходим к следующему вопросу.');
          setEssayAnswer('');
          if (gameStore.isLastQuestion) {
            completeSession();
          } else {
            gameStore.nextQuestion();
          }
        },
      },
    );
  };

  const completeSession = () => {
    if (!sessionId) {
      gameStore.finishGame();
      return;
    }

    submitSession.mutate(
      { sessionId },
      {
        onSuccess: () => {
          gameStore.finishGame();
        },
        onError: () => {
          setSubmitError('Не удалось завершить сессию на сервере.');
          gameStore.finishGame();
        },
      },
    );
  };

  // Цвета в зависимости от темы
  const bgGradient = theme === 'light'
    ? 'from-purple-500 to-indigo-600'
    : 'from-gray-900 to-black';

  const cardBg = theme === 'light' ? 'bg-white' : 'bg-gray-800';
  const textColor = theme === 'light' ? 'text-gray-800' : 'text-white';
  const mutedText = theme === 'light' ? 'text-gray-600' : 'text-gray-400';
  const primaryHover = theme === 'light' ? 'hover:bg-purple-700' : 'hover:bg-purple-800';

  // Стартовый экран
  if (gameStatus === 'idle') {
    return (
      <div className={`min-h-screen bg-gradient-to-br ${bgGradient} flex items-center justify-center p-4 transition-colors duration-300`}>
        <div className={`${cardBg} rounded-2xl shadow-2xl p-8 max-w-md w-full transition-colors duration-300`}>
          {/* Переключатель темы */}
          <div className="flex justify-end mb-4">
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-lg ${theme === 'light' ? 'bg-gray-100 hover:bg-gray-200' : 'bg-gray-700 hover:bg-gray-600'} transition-colors`}
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
          </div>

          <h1 className={`text-4xl font-bold mb-2 text-center ${textColor}`}>
            Quiz Game
          </h1>
          <p className={`${mutedText} mb-2 text-center`}>MobX + Zustand Edition</p>
          <p className={`text-sm ${mutedText} mb-8 text-center`}>
            Звук: {soundEnabled ? '🔊' : '🔇'}
          </p>

          <QuizButton
            onClick={handleStartGame}
            disabled={createSession.isPending}
            className={`w-full py-4 px-6 rounded-xl font-semibold transition-all transform hover:scale-105 disabled:hover:scale-100 ${primaryHover}`}
          >
            {createSession.isPending ? 'Загрузка...' : 'Начать игру'}
          </QuizButton>

          {submitError && (
            <div className="mt-4 rounded-lg p-3 bg-red-100 text-red-700 text-sm">
              {submitError}
            </div>
          )}

          {/* Информация о разделении ответственности */}
          <div className={`mt-6 rounded-lg p-4 ${theme === 'light' ? 'bg-purple-50' : 'bg-gray-700'}`}>
            <p className={`text-sm ${theme === 'light' ? 'text-purple-900' : 'text-gray-300'} mb-2`}>
              <strong>Task 4:</strong> Комбинация MobX + Zustand
            </p>
            <ul className={`text-xs ${theme === 'light' ? 'text-purple-800' : 'text-gray-400'} space-y-1`}>
              <li>• <strong>MobX:</strong> Игровая логика (вопросы, счёт)</li>
              <li>• <strong>Zustand:</strong> UI настройки (тема, звук)</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // Экран результатов
  if (gameStatus === 'finished') {
    const total = Math.max(1, gameStore.questions.length);
    const percentage = Math.round((gameStore.correctAnswersCount / total) * 100);
    const getEmoji = () => {
      if (percentage >= 80) return '🏆';
      if (percentage >= 60) return '😊';
      if (percentage >= 40) return '🤔';
      return '😢';
    };

    return (
      <div className={`min-h-screen bg-gradient-to-br ${bgGradient} flex items-center justify-center p-4 transition-colors duration-300`}>
        <div className={`${cardBg} rounded-2xl shadow-2xl p-8 max-w-md w-full text-center transition-colors duration-300`}>
          <div className="text-6xl mb-4">{getEmoji()}</div>

          <h2 className={`text-3xl font-bold mb-4 ${textColor}`}>
            Игра завершена!
          </h2>

          <div className="mb-6">
            <p className={`text-5xl font-bold ${theme === 'light' ? 'text-purple-600' : 'text-purple-400'} mb-2`}>
              {score}
            </p>
            <p className={mutedText}>очков заработано</p>
          </div>

          <div className={`${theme === 'light' ? 'bg-gray-100' : 'bg-gray-700'} rounded-lg p-4 mb-6`}>
            <p className={`text-lg ${textColor}`}>
              Правильных ответов: <span className="font-bold">{gameStore.correctAnswersCount} из {gameStore.questions.length}</span>
            </p>
            <p className={`text-2xl font-bold mt-2 ${theme === 'light' ? 'text-purple-600' : 'text-purple-400'}`}>
              {percentage}%
            </p>
          </div>

          <QuizButton
            onClick={() => gameStore.resetGame()}
            className="w-full py-3 px-6 rounded-xl font-semibold transition-all transform hover:scale-105"
          >
            Играть снова
          </QuizButton>
        </div>
      </div>
    );
  }

  // Игровой экран
  if (!currentQuestion) return null;

  const isEssayQuestion = currentQuestion.type === 'essay';
  const essayMinLength = currentQuestion.minLength ?? 1;
  const trimmedEssayLength = essayAnswer.trim().length;
  const isEssayValid = trimmedEssayLength >= essayMinLength;
  const canProceed = isEssayQuestion ? isEssayValid : selectedAnswers.length > 0;

  return (
    <div className={`min-h-screen bg-gradient-to-br ${bgGradient} p-4 transition-colors duration-300`}>
      <div className="max-w-2xl mx-auto">
        {/* Заголовок с темой */}
        <div className={`${cardBg} rounded-lg shadow-md p-4 mb-4 transition-colors duration-300`}>
          <div className="flex justify-between items-center mb-2">
            <span className={`text-sm ${mutedText}`}>
              Вопрос {gameStore.currentQuestionIndex + 1} из {gameStore.questions.length}
            </span>
            <div className="flex items-center gap-3">
              <span className={`text-xl font-bold ${theme === 'light' ? 'text-purple-600' : 'text-purple-400'}`}>
                Счёт: {score}
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                className={`p-2 rounded ${theme === 'light' ? 'bg-gray-100 hover:bg-gray-200' : 'bg-gray-700 hover:bg-gray-600'} transition-colors`}
              >
                {theme === 'light' ? '🌙' : '☀️'}
              </button>
            </div>
          </div>
          <QuizProgress
            current={gameStore.currentQuestionIndex}
            total={gameStore.questions.length}
            theme={theme}
            progressPercent={progress}
            showLabels={false}
          />
        </div>

        {/* Карточка с вопросом */}
        <div className={`${cardBg} rounded-2xl shadow-2xl p-6 transition-colors duration-300`}>
          <div className="mb-4">
            <span className={`
              text-xs px-2 py-1 rounded-full
              ${currentQuestion.difficulty === 'easy' && 'bg-green-100 text-green-700'}
              ${currentQuestion.difficulty === 'medium' && 'bg-yellow-100 text-yellow-700'}
              ${currentQuestion.difficulty === 'hard' && 'bg-red-100 text-red-700'}
            `}>
              {currentQuestion.difficulty === 'easy' && 'Легкий'}
              {currentQuestion.difficulty === 'medium' && 'Средний'}
              {currentQuestion.difficulty === 'hard' && 'Сложный'}
            </span>
          </div>

          <h2 className={`text-2xl font-bold mb-6 ${textColor}`}>
            {currentQuestion.question}
          </h2>

          {!isEssayQuestion ? (
            <MultipleSelectQuestion
              question={currentQuestion}
              selectedAnswers={selectedAnswers}
              onToggleAnswer={(index) => gameStore.toggleAnswer(index)}
              disabled={submitAnswer.isPending || submitSession.isPending}
              theme={theme}
              optionTextClass={textColor}
            />
          ) : (
            <EssayQuestion
              question={currentQuestion}
              textAnswer={essayAnswer}
              onTextChange={setEssayAnswer}
              disabled={submitAnswer.isPending || submitSession.isPending}
              theme={theme}
              counterClass={mutedText}
            />
          )}

          <QuizButton
            onClick={handleNextQuestion}
            disabled={submitAnswer.isPending || submitSession.isPending || !canProceed}
            className="mt-6 w-full py-3 px-6 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitAnswer.isPending || submitSession.isPending
              ? 'Отправка...'
              : gameStore.isLastQuestion
                ? 'Завершить'
                : 'Следующий вопрос'}
          </QuizButton>
        </div>

        {/* Подсказка */}
        <div className={`mt-4 backdrop-blur-sm rounded-lg p-4 ${theme === 'light' ? 'bg-white/20' : 'bg-black/20'}`}>
          <p className={`text-sm ${theme === 'light' ? 'text-white' : 'text-gray-300'}`}>
            <strong>MobX + Zustand:</strong> GameStore управляет игровой логикой (observer автообновление),
            UIStore управляет темой (селекторы). Оба работают независимо!
          </p>
        </div>
      </div>
    </div>
  );
});

export default Task4;
