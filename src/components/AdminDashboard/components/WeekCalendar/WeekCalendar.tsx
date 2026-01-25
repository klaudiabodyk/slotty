import type { BusinessHour } from '../../types'
import type { WeekRange } from '../../../../utils/date'

interface WeekCalendarProps {
  selectedMonth: number
  selectedYear: number
  weekRanges: WeekRange[]
  businessHours: BusinessHour[]
  selectedWeekOfMonth?: number
  onWeekSelect: (week: number) => void
  getMonthName: (month: number) => string
}

/**
 * Visual calendar component showing weeks in a month with indicators for scheduled weeks
 */
export default function WeekCalendar({
  selectedMonth,
  selectedYear,
  weekRanges,
  businessHours,
  selectedWeekOfMonth,
  onWeekSelect,
  getMonthName,
}: WeekCalendarProps) {
  // Determine which weeks have scheduled business hours
  const scheduledWeeks = new Set<number>()
  businessHours.forEach((hour) => {
    if (hour.weekOfMonth !== undefined) {
      scheduledWeeks.add(hour.weekOfMonth)
    }
  })

  // Get the first day of the month to determine the layout
  const firstDay = new Date(selectedYear, selectedMonth, 1)
  const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate()

  // Calculate which day of week the month starts on (0 = Sunday, 1 = Monday, etc.)
  const startDayOfWeek = firstDay.getDay()
  // Convert to Monday-first (0 = Monday, 6 = Sunday)
  const mondayFirstStartDay = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1

  // Create calendar grid
  const weeks: Array<Array<number | null>> = []
  let currentWeek: Array<number | null> = []

  // Add empty cells for days before the first day of the month
  for (let i = 0; i < mondayFirstStartDay; i++) {
    currentWeek.push(null)
  }

  // Add days of the month
  for (let day = 1; day <= daysInMonth; day++) {
    currentWeek.push(day)
    if (currentWeek.length === 7) {
      weeks.push(currentWeek)
      currentWeek = []
    }
  }

  // Fill the last week with nulls if needed
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      currentWeek.push(null)
    }
    weeks.push(currentWeek)
  }

  // Map week ranges to week numbers in the calendar
  const getWeekNumberForDay = (day: number | null): number | null => {
    if (day === null) return null
    const dayDate = new Date(selectedYear, selectedMonth, day)
    dayDate.setHours(12, 0, 0, 0)
    const weekRange = weekRanges.find((range) => dayDate >= range.start && dayDate <= range.end)
    return weekRange?.week ?? null
  }

  return (
    <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
        Kalendarz tygodni - {getMonthName(selectedMonth)} {selectedYear}
      </h3>
      <div className="grid grid-cols-7 gap-1 mb-2">
        {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'].map((day) => (
          <div
            key={day}
            className="text-xs font-medium text-center text-gray-600 dark:text-gray-400 py-1"
          >
            {day}
          </div>
        ))}
      </div>
      <div className="space-y-1">
        {weeks.map((week, weekIndex) => {
          const weekNumber = getWeekNumberForDay(week.find((day) => day !== null) ?? null)
          const isSelected = weekNumber === selectedWeekOfMonth

          return (
            <div
              key={weekIndex}
              className={`grid grid-cols-7 gap-1 ${
                isSelected ? 'ring-2 ring-indigo-500 rounded' : ''
              }`}
            >
              {week.map((day, dayIndex) => {
                const dayWeekNumber = getWeekNumberForDay(day)
                const dayIsScheduled = dayWeekNumber !== null && scheduledWeeks.has(dayWeekNumber)
                const dayIsSelected = dayWeekNumber === selectedWeekOfMonth

                return (
                  <button
                    key={dayIndex}
                    onClick={() => {
                      if (dayWeekNumber !== null) {
                        onWeekSelect(dayWeekNumber)
                      }
                    }}
                    disabled={day === null || dayWeekNumber === null}
                    className={`
                      aspect-square text-xs p-1 rounded transition-colors
                      ${day === null ? 'bg-transparent' : ''}
                      ${day !== null && dayWeekNumber === null ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed' : ''}
                      ${dayIsSelected ? 'bg-indigo-500 text-white font-semibold' : ''}
                      ${!dayIsSelected && dayIsScheduled && day !== null ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50' : ''}
                      ${!dayIsSelected && !dayIsScheduled && day !== null && dayWeekNumber !== null ? 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700' : ''}
                    `}
                    title={
                      day === null
                        ? ''
                        : dayIsScheduled
                          ? `Tydzień ${dayWeekNumber} - zaplanowany`
                          : `Tydzień ${dayWeekNumber} - niezaplanowany`
                    }
                  >
                    {day}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700 rounded"></div>
          <span className="text-gray-600 dark:text-gray-400">Zaplanowany</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded"></div>
          <span className="text-gray-600 dark:text-gray-400">Niezaplanowany</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-indigo-500 rounded"></div>
          <span className="text-gray-600 dark:text-gray-400">Wybrany</span>
        </div>
      </div>
    </div>
  )
}
