interface Props {
  current: number;
  total: number;
  theme?: 'light' | 'dark';
  /** Процент ширины полосы (0–100), если нужно совпадать с gameStore.progress */
  progressPercent?: number;
  /** false — только полоса (как в шапке Task4: счётчик вынесен отдельно) */
  showLabels?: boolean;
}

export function QuizProgress({
  current,
  total,
  theme = 'light',
  progressPercent,
  showLabels = true,
}: Props) {
  const percentage =
    progressPercent ?? (total > 0 ? ((current + 1) / total) * 100 : 0);

  const labelClass = theme === 'light' ? 'text-gray-600' : 'text-gray-400';
  const trackClass = theme === 'light' ? 'bg-gray-200' : 'bg-gray-700';
  const barClass = theme === 'light' ? 'bg-purple-600' : 'bg-purple-500';

  const bar = (
    <div className={`w-full ${trackClass} rounded-full h-2`}>
      <div
        className={`${barClass} h-2 rounded-full transition-all duration-300`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );

  if (!showLabels) {
    return <div className="w-full">{bar}</div>;
  }

  return (
    <div className="mb-4">
      <div className={`flex justify-between text-sm ${labelClass} mb-2`}>
        <span>
          Вопрос {current + 1} из {total}
        </span>
        <span>{Math.round(percentage)}%</span>
      </div>
      {bar}
    </div>
  );
}