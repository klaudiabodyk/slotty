import { useState } from 'react'
import type { BusinessHour } from '../../types'
import BusinessHoursRow from '../BusinessHoursRow/BusinessHoursRow'
import WeekCalendar from '../WeekCalendar/WeekCalendar'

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
  onCopyWeek?: (sourceWeek: number, targetWeek: number) => void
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
  onCopyWeek,
  formatDateRange,
  getMonthName,
}: BusinessHoursSectionProps) {
  const [showCopyDialog, setShowCopyDialog] = useState(false)
  const [targetWeek, setTargetWeek] = useState<number | ''>('')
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

  // Generuj dostępne miesiące: poprzednie 12, aktualny i kolejne 12
  const monthRange = 12
  for (let offset = -monthRange; offset <= monthRange; offset++) {
    const date = new Date(currentYear, currentMonth + offset, 1)
    const year = date.getFullYear()
    const month = date.getMonth()

    availableMonths.push({
      value: month,
      label: `${monthNames[month]} ${year}`,
      year,
    })
  }

  const handleCopyWeek = () => {
    if (!selectedWeekOfMonth || !targetWeek || typeof targetWeek !== 'number') {
      return
    }
    if (selectedWeekOfMonth === targetWeek) {
      alert('Nie można skopiować tygodnia do samego siebie')
      return
    }
    onCopyWeek?.(selectedWeekOfMonth, targetWeek)
    setShowCopyDialog(false)
    setTargetWeek('')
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
          {selectedWeekOfMonth && onCopyWeek && (
            <button
              onClick={() => setShowCopyDialog(true)}
              className="px-3 py-1 text-sm bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
            >
              Kopiuj tydzień
            </button>
          )}
        </div>
      </div>

      {/* Visual Calendar */}
      <WeekCalendar
        selectedMonth={selectedMonth}
        selectedYear={selectedYear}
        weekRanges={weekRanges}
        businessHours={businessHours}
        selectedWeekOfMonth={selectedWeekOfMonth}
        onWeekSelect={onWeekOfMonthChange}
        getMonthName={getMonthName}
      />

      {/* Copy Week Dialog */}
      {showCopyDialog && selectedWeekOfMonth && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Skopiuj tydzień {selectedWeekOfMonth}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Wybierz tydzień docelowy, do którego chcesz skopiować godziny otwarcia:
            </p>
            <select
              value={targetWeek}
              onChange={(e) => setTargetWeek(e.target.value ? parseInt(e.target.value) : '')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 mb-4"
            >
              <option value="">Wybierz tydzień docelowy</option>
              {weekRanges
                .filter((range) => range.week !== selectedWeekOfMonth)
                .map((range) => (
                  <option key={range.week} value={range.week}>
                    Tydzień {range.week}: {formatDateRange(range.start, range.end)}
                  </option>
                ))}
            </select>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowCopyDialog(false)
                  setTargetWeek('')
                }}
                className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
              >
                Anuluj
              </button>
              <button
                onClick={handleCopyWeek}
                disabled={!targetWeek || typeof targetWeek !== 'number'}
                className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Skopiuj
              </button>
            </div>
          </div>
        </div>
      )}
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
