import InfoTooltip from '../../../InfoTooltip/InfoTooltip';

interface DateFieldProps {
  label: string;
  tooltip?: string;
  value: string;
  min: string;
  disabled: boolean;
  error?: string;
  onChange: (value: string) => void;
}

export default function DateField({
  label,
  tooltip,
  value,
  min,
  disabled,
  error,
  onChange,
}: DateFieldProps) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        <span>{label}</span>
        {tooltip && <InfoTooltip content={tooltip} />}
      </label>
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        min={min}
        disabled={disabled}
        className={`w-full px-3 py-2 border rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[44px] text-base ${
          error ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
        }`}
      />
      {error && <p className="text-red-500 dark:text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}
