import type { BreakTime } from '../../types';

interface BreakItemProps {
  breakTime: BreakTime;
  index: number;
  disabled: boolean;
  onUpdate: (index: number, field: 'startTime' | 'endTime', value: string) => void;
  onRemove: (index: number) => void;
}

export default function BreakItem({
  breakTime,
  index,
  disabled,
  onUpdate,
  onRemove,
}: BreakItemProps) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="time"
        value={breakTime.startTime}
        disabled={disabled}
        onChange={(event) => onUpdate(index, 'startTime', event.target.value)}
        className="px-2 py-1 border border-gray-300 rounded bg-white dark:bg-gray-700 dark:border-gray-600 text-gray-900 dark:text-white text-sm"
      />
      <span>–</span>
      <input
        type="time"
        value={breakTime.endTime}
        disabled={disabled}
        onChange={(event) => onUpdate(index, 'endTime', event.target.value)}
        className="px-2 py-1 border border-gray-300 rounded bg-white dark:bg-gray-700 dark:border-gray-600 text-gray-900 dark:text-white text-sm"
      />
      <button
        onClick={() => onRemove(index)}
        disabled={disabled}
        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 text-xs disabled:opacity-60"
      >
        Usuń
      </button>
    </div>
  );
}
