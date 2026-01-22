interface BreaksActionsProps {
  disabled: boolean;
  onAddBreak: (duration: number) => void;
}

export default function BreaksActions({ disabled, onAddBreak }: BreaksActionsProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onAddBreak(15)}
        disabled={disabled}
        className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded text-xs disabled:opacity-60"
      >
        +15 min
      </button>
      <button
        onClick={() => onAddBreak(30)}
        disabled={disabled}
        className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded text-xs disabled:opacity-60"
      >
        +30 min
      </button>
      <button
        onClick={() => onAddBreak(60)}
        disabled={disabled}
        className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded text-xs disabled:opacity-60"
      >
        +60 min
      </button>
    </div>
  );
}
