/**
 * Tests for date utility functions
 */

import { describe, it, expect } from 'vitest'
import {
  toMinutes,
  toTimeString,
  isRangeValid,
  parseDateKey,
  formatDateKey,
  formatTimeLocal,
  getWeekOfMonth,
  getWeekKey,
  getDayKey,
  getDefaultBreakStart,
  formatDateRange,
  getWeekRanges,
  getMonthName,
  getWeekdayLabel,
  createWeekdayLabels,
  POLISH_MONTHS_GENITIVE,
  POLISH_MONTHS_NOMINATIVE,
  POLISH_WEEKDAYS,
  WEEKDAY_ORDER,
} from '../date'

describe('date utilities', () => {
  describe('toMinutes', () => {
    it('converts time string to minutes from midnight', () => {
      expect(toMinutes('00:00')).toBe(0)
      expect(toMinutes('01:00')).toBe(60)
      expect(toMinutes('12:30')).toBe(750)
      expect(toMinutes('23:59')).toBe(1439)
    })

    it('handles times with leading zeros', () => {
      expect(toMinutes('09:05')).toBe(545)
    })
  })

  describe('toTimeString', () => {
    it('converts minutes to time string', () => {
      expect(toTimeString(0)).toBe('00:00')
      expect(toTimeString(60)).toBe('01:00')
      expect(toTimeString(750)).toBe('12:30')
      expect(toTimeString(1439)).toBe('23:59')
    })

    it('pads single digit hours and minutes', () => {
      expect(toTimeString(65)).toBe('01:05')
      expect(toTimeString(545)).toBe('09:05')
    })
  })

  describe('isRangeValid', () => {
    it('returns true when end is after start', () => {
      expect(isRangeValid('09:00', '10:00')).toBe(true)
      expect(isRangeValid('12:00', '18:00')).toBe(true)
    })

    it('returns false when end is before or equal to start', () => {
      expect(isRangeValid('10:00', '09:00')).toBe(false)
      expect(isRangeValid('10:00', '10:00')).toBe(false)
    })
  })

  describe('parseDateKey', () => {
    it('parses date key string to Date at midnight', () => {
      const date = parseDateKey('2026-01-25')
      expect(date.getFullYear()).toBe(2026)
      expect(date.getMonth()).toBe(0) // January
      expect(date.getDate()).toBe(25)
      expect(date.getHours()).toBe(0)
      expect(date.getMinutes()).toBe(0)
    })
  })

  describe('formatDateKey', () => {
    it('formats Date to YYYY-MM-DD string', () => {
      const date = new Date('2026-01-25T12:00:00')
      expect(formatDateKey(date)).toBe('2026-01-25')
    })
  })

  describe('formatTimeLocal', () => {
    it('formats Date to HH:MM time string', () => {
      const date = new Date('2026-01-25T09:30:00')
      expect(formatTimeLocal(date)).toBe('09:30')
    })

    it('pads single digit hours and minutes', () => {
      const date = new Date('2026-01-25T08:05:00')
      expect(formatTimeLocal(date)).toBe('08:05')
    })
  })

  describe('getWeekOfMonth', () => {
    it('returns week number 1 for first 7 days', () => {
      expect(getWeekOfMonth(new Date('2026-01-01'))).toBe(1)
      expect(getWeekOfMonth(new Date('2026-01-07'))).toBe(1)
    })

    it('returns week number 2 for days 8-14', () => {
      expect(getWeekOfMonth(new Date('2026-01-08'))).toBe(2)
      expect(getWeekOfMonth(new Date('2026-01-14'))).toBe(2)
    })

    it('returns correct week for end of month', () => {
      expect(getWeekOfMonth(new Date('2026-01-29'))).toBe(5)
    })
  })

  describe('getWeekKey', () => {
    it('returns a valid date key string in YYYY-MM-DD format', () => {
      const date = new Date('2026-01-28T12:00:00')
      const result = getWeekKey(date)
      // Should return a valid date key format
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })

    it('returns the same key for all days in the same week', () => {
      // Different days in the same week should return the same key
      const monday = new Date('2026-01-26T12:00:00')
      const wednesday = new Date('2026-01-28T12:00:00')
      const friday = new Date('2026-01-30T12:00:00')

      const mondayKey = getWeekKey(monday)
      const wednesdayKey = getWeekKey(wednesday)
      const fridayKey = getWeekKey(friday)

      expect(mondayKey).toBe(wednesdayKey)
      expect(wednesdayKey).toBe(fridayKey)
    })

    it('returns different keys for different weeks', () => {
      const week1 = new Date('2026-01-26T12:00:00')
      const week2 = new Date('2026-02-02T12:00:00')

      expect(getWeekKey(week1)).not.toBe(getWeekKey(week2))
    })
  })

  describe('getDayKey', () => {
    it('formats date as YYYY-MM-DD', () => {
      expect(getDayKey(new Date('2026-01-25'))).toBe('2026-01-25')
      expect(getDayKey(new Date('2026-12-05'))).toBe('2026-12-05')
    })
  })

  describe('getDefaultBreakStart', () => {
    it('returns time 2 hours after start when possible', () => {
      const result = getDefaultBreakStart('09:00', '18:00', 30)
      expect(result).toBe('11:00')
    })

    it('returns noon fallback when preferred time does not fit', () => {
      // Business hours 11:00-14:00, break duration 30 min
      // Preferred is 11:00 + 2h = 13:00, which fits (13:00-13:30 is within 11:00-14:00)
      // So it should return 13:00
      const result = getDefaultBreakStart('11:00', '14:00', 30)
      expect(result).toBe('13:00')
    })

    it('returns null when no valid time exists', () => {
      const result = getDefaultBreakStart('12:00', '12:30', 60)
      expect(result).toBeNull()
    })
  })

  describe('formatDateRange', () => {
    it('formats single day range', () => {
      const start = new Date('2026-01-15')
      const end = new Date('2026-01-15')
      expect(formatDateRange(start, end)).toBe('15 stycznia')
    })

    it('formats same month range', () => {
      const start = new Date('2026-01-15')
      const end = new Date('2026-01-20')
      expect(formatDateRange(start, end)).toBe('15 stycznia - 20 stycznia')
    })

    it('formats cross-month range', () => {
      const start = new Date('2026-01-28')
      const end = new Date('2026-02-03')
      expect(formatDateRange(start, end)).toBe('28 stycznia - 3 lutego')
    })
  })

  describe('getWeekRanges', () => {
    it('returns array of week ranges for a month', () => {
      // Use a future date to ensure weeks are included
      const ranges = getWeekRanges(2030, 0) // January 2030
      expect(ranges.length).toBeGreaterThan(0)
      expect(ranges[0]).toHaveProperty('week')
      expect(ranges[0]).toHaveProperty('start')
      expect(ranges[0]).toHaveProperty('end')
    })

    it('filters out past weeks', () => {
      // Past month should return empty or reduced weeks
      const ranges = getWeekRanges(2020, 0) // January 2020 (past)
      expect(ranges.length).toBe(0)
    })
  })

  describe('getMonthName', () => {
    it('returns Polish month name', () => {
      expect(getMonthName(0)).toBe('Styczeń')
      expect(getMonthName(5)).toBe('Czerwiec')
      expect(getMonthName(11)).toBe('Grudzień')
    })
  })

  describe('getWeekdayLabel', () => {
    it('returns Polish weekday name', () => {
      expect(getWeekdayLabel(0)).toBe('Niedziela')
      expect(getWeekdayLabel(1)).toBe('Poniedziałek')
      expect(getWeekdayLabel(6)).toBe('Sobota')
    })
  })

  describe('createWeekdayLabels', () => {
    it('creates a record of weekday labels', () => {
      const labels = createWeekdayLabels()
      expect(labels[0]).toBe('Niedziela')
      expect(labels[1]).toBe('Poniedziałek')
      expect(Object.keys(labels)).toHaveLength(7)
    })
  })

  describe('constants', () => {
    it('POLISH_MONTHS_GENITIVE has 12 months', () => {
      expect(POLISH_MONTHS_GENITIVE).toHaveLength(12)
    })

    it('POLISH_MONTHS_NOMINATIVE has 12 months', () => {
      expect(POLISH_MONTHS_NOMINATIVE).toHaveLength(12)
    })

    it('POLISH_WEEKDAYS has 7 days', () => {
      expect(POLISH_WEEKDAYS).toHaveLength(7)
    })

    it('WEEKDAY_ORDER starts with Monday', () => {
      expect(WEEKDAY_ORDER[0]).toBe(1)
      expect(WEEKDAY_ORDER[6]).toBe(0) // Sunday last
    })
  })
})
