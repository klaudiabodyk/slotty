interface DurationFieldProps {
  label: string;
  value: string;
  error?: string;
}

export default function DurationField({ label, value, error }: DurationFieldProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {label}
      </label>
      <input
        type="text"
        readOnly
        value={value}
        className={`w-full px-3 py-2 border rounded-md bg-gray-100 dark:bg-gray-700/60 text-gray-900 dark:text-gray-100 min-h-[44px] text-base ${
          error ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
        }`}
      />
      {error && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}
