import { observer } from 'mobx-react-lite';
import type { Question } from '../../types/quiz';

interface Props {
  question: Question;
  selectedAnswers: number[];
  onToggleAnswer: (index: number) => void;
  disabled?: boolean;
  theme?: 'light' | 'dark';
  /** Класс для текста варианта (например text-gray-800 / text-white) */
  optionTextClass?: string;
}

export const MultipleSelectQuestion = observer(
  ({
    question,
    selectedAnswers,
    onToggleAnswer,
    disabled = false,
    theme = 'light',
    optionTextClass = '',
  }: Props) => {
    if (!question.options) return null;

    return (
      <div className="space-y-3">
        {question.options.map((option: string, index: number) => {
          const isSelected = selectedAnswers.includes(index);
          const base =
            theme === 'light'
              ? {
                  idle: 'border-gray-200 bg-white hover:border-purple-400 hover:bg-purple-50',
                  selected: 'border-purple-500 bg-purple-50',
                  circleIdle: 'bg-gray-200',
                  circleSelected: 'bg-purple-600 text-white',
                }
              : {
                  idle: 'border-gray-600 bg-gray-700 hover:border-purple-500 hover:bg-gray-700',
                  selected: 'border-purple-500 bg-gray-600',
                  circleIdle: 'bg-gray-600 text-white',
                  circleSelected: 'bg-purple-600 text-white',
                };

          return (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => onToggleAnswer(index)}
              className={`
                w-full p-4 text-left rounded-lg border-2 transition-all
                ${isSelected ? base.selected : base.idle}
              `}
            >
              <div className="flex items-center">
                <span
                  className={`
                    w-8 h-8 rounded-full flex items-center justify-center mr-3 font-semibold
                    ${isSelected ? base.circleSelected : base.circleIdle}
                  `}
                >
                  {isSelected ? '✓' : String.fromCharCode(65 + index)}
                </span>
                <span className={`flex-1 ${optionTextClass}`}>{option}</span>
              </div>
            </button>
          );
        })}
      </div>
    );
  },
);