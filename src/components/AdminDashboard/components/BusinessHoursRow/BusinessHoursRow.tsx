import type { BusinessHour } from '../../types'

type BusinessHourField = 'startTime' | 'endTime' | 'isClosed'

interface BusinessHoursRowProps {
  dayOfWeek: number
  label: string
  entry: BusinessHour
  onUpdate: (dayOfWeek: number, field: BusinessHourField, value: string | boolean) => void
}

export default function BusinessHoursRow({
  dayOfWeek,
  label,
  entry,
  onUpdate,
}: BusinessHoursRowProps) {
  return (
    <div className="flex flex-col gap-3 rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:bg-gray-700/50 dark:text-gray-200 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="w-32 font-medium">{label}</div>
        <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
          <input
            type="checkbox"
            checked={!!entry.isClosed}
            onChange={(event) => onUpdate(dayOfWeek, 'isClosed', event.target.checked)}
          />
          Zamknięte
        </label>
      </div>
      <div className="flex items-center gap-2 sm:flex-nowrap">
        <input
          type="time"
          value={entry.startTime}
          disabled={!!entry.isClosed}
          onChange={(event) => onUpdate(dayOfWeek, 'startTime', event.target.value)}
          className="w-full px-2 py-1 border border-gray-300 rounded bg-white text-gray-900 text-sm disabled:cursor-not-allowed disabled:opacity-60 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:w-24"
        />
        <span>–</span>
        <input
          type="time"
          value={entry.endTime}
          disabled={!!entry.isClosed}
          onChange={(event) => onUpdate(dayOfWeek, 'endTime', event.target.value)}
          className="w-full px-2 py-1 border border-gray-300 rounded bg-white text-gray-900 text-sm disabled:cursor-not-allowed disabled:opacity-60 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:w-24"
        />
      </div>
    </div>
  )
}
