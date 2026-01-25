/**
 * Date and time utility functions
 * Centralized date manipulation to follow DRY principle
 */

/**
 * Convert time string (HH:MM) to minutes from midnight
 */
export const toMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

/**
 * Convert minutes from midnight to time string (HH:MM)
 */
export const toTimeString = (minutes: number): string => {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

/**
 * Check if a time range is valid (end is after start)
 */
export const isRangeValid = (start: string, end: string): boolean => {
  return toMinutes(end) > toMinutes(start)
}

/**
 * Parse a date key string (YYYY-MM-DD) to a Date object at midnight
 */
export const parseDateKey = (dateKey: string): Date => {
  return new Date(`${dateKey}T00:00:00`)
}

/**
 * Format a Date to date key string (YYYY-MM-DD)
 */
export const formatDateKey = (date: Date): string => {
  return date.toISOString().split('T')[0]
}

/**
 * Format a Date to time string (HH:MM) in local time
 */
export const formatTimeLocal = (date: Date): string => {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/**
 * Get the week of the month for a given date (1-6),
 * aligned to Monday-Sunday weeks.
 */
export const getWeekOfMonth = (date: Date): number => {
  const target = new Date(date)
  target.setHours(0, 0, 0, 0)

  const startOfMonth = new Date(target.getFullYear(), target.getMonth(), 1)
  startOfMonth.setHours(0, 0, 0, 0)

  const dayOfWeek = target.getDay() // 0 = Sunday, 1 = Monday
  const diffToMonday = (dayOfWeek + 6) % 7
  const weekStart = new Date(target)
  weekStart.setDate(target.getDate() - diffToMonday)

  const monthStartDayOfWeek = startOfMonth.getDay()
  const monthStartDiffToMonday = (monthStartDayOfWeek + 6) % 7
  const monthStartWeek = new Date(startOfMonth)
  monthStartWeek.setDate(startOfMonth.getDate() - monthStartDiffToMonday)

  const diffWeeks = Math.floor(
    (weekStart.getTime() - monthStartWeek.getTime()) / (7 * 24 * 60 * 60 * 1000),
  )

  return diffWeeks + 1
}

/**
 * Get ISO week key for a date (Monday of that week in YYYY-MM-DD format)
 */
export const getWeekKey = (date: Date): string => {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  d.setDate(diff)
  return formatDateKey(d)
}

/**
 * Get day key for a date (YYYY-MM-DD format)
 */
export const getDayKey = (date: Date): string => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * Calculate default break start time within business hours
 */
export const getDefaultBreakStart = (
  businessStart: string,
  businessEnd: string,
  breakDuration: number,
): string | null => {
  const startMinutes = toMinutes(businessStart)
  const endMinutes = toMinutes(businessEnd)

  // Prefer 2 hours after start, fallback to noon
  const preferred = startMinutes + 120
  const fallback = 12 * 60
  const candidate = preferred + breakDuration <= endMinutes ? preferred : fallback
  const candidateEnd = candidate + breakDuration

  if (candidate < startMinutes || candidateEnd > endMinutes) {
    return null
  }

  return toTimeString(candidate)
}

/**
 * Polish month names (genitive case for dates)
 */
export const POLISH_MONTHS_GENITIVE = [
  'stycznia',
  'lutego',
  'marca',
  'kwietnia',
  'maja',
  'czerwca',
  'lipca',
  'sierpnia',
  'września',
  'października',
  'listopada',
  'grudnia',
] as const

/**
 * Polish month names (nominative case for headers)
 */
export const POLISH_MONTHS_NOMINATIVE = [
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
] as const

/**
 * Polish weekday names
 */
export const POLISH_WEEKDAYS = [
  'Niedziela',
  'Poniedziałek',
  'Wtorek',
  'Środa',
  'Czwartek',
  'Piątek',
  'Sobota',
] as const

/**
 * Standard weekday order (Monday first)
 */
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

/**
 * Get Polish month name (nominative)
 */
export const getMonthName = (month: number): string => {
  return POLISH_MONTHS_NOMINATIVE[month]
}

/**
 * Format a date range for display
 */
export const formatDateRange = (start: Date, end: Date): string => {
  const startDay = start.getDate()
  const endDay = end.getDate()
  const startMonth = POLISH_MONTHS_GENITIVE[start.getMonth()]
  const endMonth = POLISH_MONTHS_GENITIVE[end.getMonth()]

  if (start.getMonth() === end.getMonth()) {
    if (startDay === endDay) {
      return `${startDay} ${startMonth}`
    }
    return `${startDay} ${startMonth} - ${endDay} ${endMonth}`
  }

  return `${startDay} ${startMonth} - ${endDay} ${endMonth}`
}

export interface WeekRange {
  week: number
  start: Date
  end: Date
}

/**
 * Get week ranges for a given month (Monday-Sunday weeks),
 * including weeks that overlap the month boundaries.
 */
export const getWeekRanges = (year: number, month: number): WeekRange[] => {
  const startOfMonth = new Date(year, month, 1)
  startOfMonth.setHours(0, 0, 0, 0)
  const endOfMonth = new Date(year, month + 1, 0)
  endOfMonth.setHours(23, 59, 59, 999)

  const startDayOfWeek = startOfMonth.getDay()
  const diffToMonday = (startDayOfWeek + 6) % 7
  const firstWeekStart = new Date(startOfMonth)
  firstWeekStart.setDate(startOfMonth.getDate() - diffToMonday)
  firstWeekStart.setHours(0, 0, 0, 0)

  const endDayOfWeek = endOfMonth.getDay()
  const diffToSunday = (7 - endDayOfWeek) % 7
  const lastWeekEnd = new Date(endOfMonth)
  lastWeekEnd.setDate(endOfMonth.getDate() + diffToSunday)
  lastWeekEnd.setHours(23, 59, 59, 999)

  const weeks: WeekRange[] = []
  let currentWeek = 1
  const cursor = new Date(firstWeekStart)

  while (cursor <= lastWeekEnd) {
    const weekStart = new Date(cursor)
    const weekEnd = new Date(cursor)
    weekEnd.setDate(weekEnd.getDate() + 6)
    weekEnd.setHours(23, 59, 59, 999)

    weeks.push({
      week: currentWeek,
      start: weekStart,
      end: weekEnd,
    })

    cursor.setDate(cursor.getDate() + 7)
    currentWeek++
  }

  return weeks
}

/**
 * Format a weekday label
 */
export const getWeekdayLabel = (dayOfWeek: number): string => {
  return POLISH_WEEKDAYS[dayOfWeek]
}

/**
 * Create weekday labels record
 */
export const createWeekdayLabels = (): Record<number, string> => {
  return POLISH_WEEKDAYS.reduce(
    (acc, label, index) => {
      acc[index] = label
      return acc
    },
    {} as Record<number, string>,
  )
}
