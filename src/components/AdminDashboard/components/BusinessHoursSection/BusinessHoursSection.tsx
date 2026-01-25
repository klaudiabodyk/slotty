import type { BusinessHour } from '../../types'
import BusinessHoursRow from '../BusinessHoursRow/BusinessHoursRow'

type BusinessHourField = 'startTime' | 'endTime' | 'isClosed'

interface WeekRange {
  week: number
  start: Date
  end: Date
}

interface BusinessHoursSectionProps {
  title: string
  weekdayOrder: number[]
  weekdayLabels: Record<number, string>
  businessHours: BusinessHour[]
  error: string | null
  saving: boolean
  selectedWeekOfMonth?: number | undefined
  selectedMonth: number
  selectedYear: number
  weekRanges: WeekRange[]
  onWeekOfMonthChange: (week: number | undefined) => void
  onMonthChange: (month: number) => void
  onYearChange: (year: number) => void
  onUpdate: (
    dayOfWeek: number,
    field: BusinessHourField | 'weekOfMonth',
    value: string | boolean | number | undefined,
  ) => void
  onSave: () => void
  formatDateRange: (start: Date, end: Date) => string
  getMonthName: (month: number) => string
}

export default function BusinessHoursSection({
  title,
  weekdayOrder,
  weekdayLabels,
  businessHours,
  error,
  saving,
  selectedWeekOfMonth,
  selectedMonth,
  selectedYear,
  weekRanges,
  onWeekOfMonthChange,
  onMonthChange,
  onYearChange,
  onUpdate,
  onSave,
  formatDateRange,
  getMonthName,
}: BusinessHoursSectionProps) {
  const filteredHours = businessHours.filter(
    (hour) =>
      hour.weekOfMonth === selectedWeekOfMonth || (!hour.weekOfMonth && !selectedWeekOfMonth),
  )

  const selectedWeekRange = selectedWeekOfMonth
    ? weekRanges.find((range) => range.week === selectedWeekOfMonth)
    : null

  const monthNames = [
    'Styczeń',
    'Luty',
    'Marzec',
    'Kwiecień',
    'Maj',
    'Czerwiec',
    'Lipiec',
    'Sierpień',
    'Wrzesień',
    'Październik',
    'Listopad',
    'Grudzień',
  ]

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()
  const availableMonths: Array<{ value: number; label: string; year: number }> = []

  // Generuj dostępne miesiące: aktualny i przyszłe
  for (let yearOffset = 0; yearOffset < 2; yearOffset++) {
    const year = currentYear + yearOffset
    const startMonth = yearOffset === 0 ? currentMonth : 0
    const endMonth = yearOffset === 0 ? 11 : 11

    for (let month = startMonth; month <= endMonth; month++) {
      availableMonths.push({
        value: month,
        label: `${monthNames[month]} ${year}`,
        year: year,
      })
    }
  }

  return (
    <div>
      <div className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h2>
        </div>
        <div className="text-sm text-gray-600 dark:text-gray-400 mb-3 p-2 bg-gray-50 dark:bg-gray-700 rounded">
          <strong>Miesiąc:</strong> {getMonthName(selectedMonth)} {selectedYear}
          {selectedWeekRange && (
            <>
              {' '}
              | <strong>Tydzień:</strong>{' '}
              {formatDateRange(selectedWeekRange.start, selectedWeekRange.end)}
            </>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center mb-3">
          <label className="text-sm text-gray-700 dark:text-gray-300">Wybierz miesiąc:</label>
          <select
            value={`${selectedMonth}-${selectedYear}`}
            onChange={(e) => {
              const [month, year] = e.target.value.split('-').map(Number)
              onMonthChange(month)
              onYearChange(year)
            }}
            className="min-w-[14rem] w-full sm:w-auto sm:min-w-0 px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {availableMonths.map((monthOption) => (
              <option
                key={`${monthOption.value}-${monthOption.year}`}
                value={`${monthOption.value}-${monthOption.year}`}
              >
                {monthOption.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="text-sm text-gray-700 dark:text-gray-300">Wybierz tydzień:</label>
          <select
            value={selectedWeekOfMonth ?? ''}
            onChange={(e) =>
              onWeekOfMonthChange(e.target.value ? parseInt(e.target.value) : undefined)
            }
            className="min-w-[14rem] w-full sm:w-auto sm:min-w-0 px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="">Wybierz tydzień</option>
            {weekRanges.map((range) => (
              <option key={range.week} value={range.week}>
                {formatDateRange(range.start, range.end)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {!selectedWeekOfMonth ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
          Wybierz zakres tygodnia, aby wyświetlić i edytować godziny otwarcia
        </div>
      ) : (
        <>
          {error && (
            <div className="mb-3 rounded border border-red-300 dark:border-red-600 bg-red-50 dark:bg-red-900/30 px-3 py-2 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
          <div className="space-y-3">
            {weekdayOrder.map((dayOfWeek) => {
              const entry = filteredHours.find((item) => item.dayOfWeek === dayOfWeek) ??
                businessHours.find((item) => item.dayOfWeek === dayOfWeek && !item.weekOfMonth) ?? {
                  dayOfWeek,
                  startTime: '09:00',
                  endTime: '18:00',
                  isClosed: false,
                  weekOfMonth: selectedWeekOfMonth,
                }
              return (
                <BusinessHoursRow
                  key={dayOfWeek}
                  dayOfWeek={dayOfWeek}
                  label={weekdayLabels[dayOfWeek]}
                  entry={entry}
                  onUpdate={onUpdate}
                />
              )
            })}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={onSave}
              disabled={saving}
              className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? 'Zapisywanie...' : 'Zapisz godziny'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
