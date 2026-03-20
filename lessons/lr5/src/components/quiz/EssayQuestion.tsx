import type { Question } from '../../types/quiz';

interface Props {
  question: Question;
  textAnswer: string;
  onTextChange: (text: string) => void;
  disabled?: boolean;
  theme?: 'light' | 'dark';
  /** Доп. класс для строки со счётчиком (muted) */
  counterClass?: string;
}

export function EssayQuestion({
  question,
  textAnswer,
  onTextChange,
  disabled = false,
  theme = 'light',
  counterClass = '',
}: Props) {
  const charCount = textAnswer.length;
  const minLength = question.minLength ?? 1;
  const maxLength = question.maxLength ?? 1000;
  const isValid = charCount >= minLength;

  const areaClass =
    theme === 'light'
      ? 'border-gray-300 bg-white text-gray-800 focus:border-purple-500'
      : 'border-gray-600 bg-gray-700 text-white focus:border-purple-500';

  return (
    <div className="space-y-3">
      <textarea
        value={textAnswer}
        onChange={(e) => onTextChange(e.target.value.slice(0, maxLength))}
        disabled={disabled}
        placeholder="Введите развернутый ответ..."
        rows={10}
        className={`w-full min-h-40 p-4 rounded-lg border-2 resize-y outline-none ${areaClass}`}
      />
      <div
        className={`text-sm flex justify-between ${counterClass} ${isValid ? '' : 'text-red-500'}`}
      >
        <span>Минимум: {minLength} символов</span>
        <span>
          {charCount}/{maxLength}
        </span>
      </div>
    </div>
  );
}