interface TimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  availableTimes: string[];
  availabilityError: string | null;
  useSelect: boolean;
}

export default function TimeField({
  label,
  value,
  onChange,
  disabled,
  availableTimes,
  availabilityError,
  useSelect,
}: TimeFieldProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {label}
      </label>
      {useSelect ? (
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          {availableTimes.map((timeValue) => (
            <option key={timeValue} value={timeValue}>
              {timeValue}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="time"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      )}
      {availabilityError && <p className="text-xs text-red-500 mt-1">{availabilityError}</p>}
    </div>
  );
}
