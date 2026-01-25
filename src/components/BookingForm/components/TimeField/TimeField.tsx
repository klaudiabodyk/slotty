import InfoTooltip from '../../../InfoTooltip/InfoTooltip'

interface TimeFieldProps {
  label: string
  tooltip?: string
  value: string
  onChange: (value: string) => void
  disabled: boolean
  availableTimes: string[]
  availabilityError: string | null
  useSelect: boolean
}

export default function TimeField({
  label,
  tooltip,
  value,
  onChange,
  disabled,
  availableTimes,
  availabilityError,
  useSelect,
}: TimeFieldProps) {
  return (
    <div>
      <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        <span>{label}</span>
        {tooltip && <InfoTooltip content={tooltip} />}
      </label>
      {useSelect ? (
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[44px] text-base"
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
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[44px] text-base"
        />
      )}
      {availabilityError && (
        <p className="text-xs text-red-500 dark:text-red-400 mt-1">{availabilityError}</p>
      )}
    </div>
  )
}
