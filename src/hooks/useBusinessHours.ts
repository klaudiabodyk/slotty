/**
 * Business Hours management hook
 * Encapsulates all business hours fetching, updating, and saving logic
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { businessHoursApi } from '../services/api'
import type { BusinessHour } from '../components/AdminDashboard/types'

const CACHE_TTL_MS = 30_000
let cachedWeeklyHours: BusinessHour[] | null = null
let lastFetchedAt: number | null = null
let inFlightRequest: Promise<{ weeklyHours: BusinessHour[] } | null> | null = null
import { parseDateKey, getWeekOfMonth } from '../utils/date'

// Default business hours when none are configured
const DEFAULT_BUSINESS_HOURS: BusinessHour[] = [
  { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 2, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 3, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 4, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 5, startTime: '09:00', endTime: '18:00' },
  { dayOfWeek: 6, startTime: '00:00', endTime: '00:00', isClosed: true },
  { dayOfWeek: 0, startTime: '00:00', endTime: '00:00', isClosed: true },
]

export type BusinessHourField = 'startTime' | 'endTime' | 'isClosed' | 'weekOfMonth'

export interface UseBusinessHoursOptions {
  selectedWeekOfMonth?: number
  onSuccess?: () => void
  onError?: (error: string) => void
}

export interface UseBusinessHoursReturn {
  businessHours: BusinessHour[]
  loading: boolean
  saving: boolean
  error: string | null
  updateBusinessHour: (
    dayOfWeek: number,
    field: BusinessHourField,
    value: string | boolean | number | undefined,
  ) => void
  copyWeek: (sourceWeek: number, targetWeek: number) => BusinessHour[] | null
  saveBusinessHoursWithList: (weeklyHours: BusinessHour[]) => Promise<boolean>
  saveBusinessHoursForWeek: (weekOfMonth: number, weekdayOrder: number[]) => Promise<boolean>
  saveBusinessHours: () => Promise<boolean>
  getBusinessHoursForDate: (dateKey: string) => BusinessHour | null
  refetch: () => Promise<void>
}

export const __resetBusinessHoursCache = (): void => {
  cachedWeeklyHours = null
  lastFetchedAt = null
  inFlightRequest = null
}

/**
 * Hook for managing business hours state and operations
 */
export function useBusinessHours(options: UseBusinessHoursOptions = {}): UseBusinessHoursReturn {
  const { selectedWeekOfMonth, onSuccess, onError } = options

  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onErrorRef = useRef(onError)

  useEffect(() => {
    onErrorRef.current = onError
  }, [onError])

  const fetchBusinessHours = useCallback(async (options?: { force?: boolean }) => {
    try {
      const now = Date.now()
      if (
        !options?.force &&
        cachedWeeklyHours &&
        lastFetchedAt &&
        now - lastFetchedAt < CACHE_TTL_MS
      ) {
        setBusinessHours(cachedWeeklyHours)
        return
      }

      setLoading(true)
      setError(null)

      if (options?.force) {
        cachedWeeklyHours = null
        lastFetchedAt = null
        inFlightRequest = null
      }

      if (!inFlightRequest) {
        inFlightRequest = businessHoursApi
          .get()
          .then((data) => data ?? null)
          .finally(() => {
            inFlightRequest = null
          })
      }

      const data = await inFlightRequest
      const hours = data?.weeklyHours ?? []

      cachedWeeklyHours = hours
      lastFetchedAt = Date.now()

      if (hours.length === 0) {
        setBusinessHours(DEFAULT_BUSINESS_HOURS)
      } else {
        setBusinessHours(hours)
      }
    } catch (err) {
      console.error('Error fetching business hours:', err)
      setError('Nie udało się pobrać godzin otwarcia.')
      onErrorRef.current?.('Nie udało się pobrać godzin otwarcia.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial fetch
  useEffect(() => {
    fetchBusinessHours()
  }, [fetchBusinessHours])

  const getBusinessHoursForDate = useCallback(
    (dateKey: string): BusinessHour | null => {
      const date = parseDateKey(dateKey)
      const day = date.getDay()
      const weekOfMonth = getWeekOfMonth(date)

      // First, look for week-specific hours
      const weekSpecific = businessHours.find(
        (item) => item.dayOfWeek === day && item.weekOfMonth === weekOfMonth,
      )
      if (weekSpecific) return weekSpecific

      // Fall back to default hours (without weekOfMonth)
      return businessHours.find((item) => item.dayOfWeek === day && !item.weekOfMonth) ?? null
    },
    [businessHours],
  )

  const updateBusinessHour = useCallback(
    (dayOfWeek: number, field: BusinessHourField, value: string | boolean | number | undefined) => {
      setBusinessHours((prev) => {
        const existing = prev.find(
          (entry) => entry.dayOfWeek === dayOfWeek && entry.weekOfMonth === selectedWeekOfMonth,
        )

        if (existing) {
          return prev.map((entry) =>
            entry.dayOfWeek === dayOfWeek && entry.weekOfMonth === selectedWeekOfMonth
              ? { ...entry, [field]: value }
              : entry,
          )
        } else {
          // Create new entry based on default
          const defaultEntry = prev.find(
            (entry) => entry.dayOfWeek === dayOfWeek && !entry.weekOfMonth,
          ) ?? {
            dayOfWeek,
            startTime: '09:00',
            endTime: '18:00',
            isClosed: false,
          }

          return [
            ...prev.filter(
              (entry) =>
                !(entry.dayOfWeek === dayOfWeek && entry.weekOfMonth === selectedWeekOfMonth),
            ),
            { ...defaultEntry, [field]: value, weekOfMonth: selectedWeekOfMonth },
          ]
        }
      })
    },
    [selectedWeekOfMonth],
  )

  const copyWeek = useCallback(
    (sourceWeek: number, targetWeek: number): BusinessHour[] | null => {
      // Get all business hours for the source week
      const sourceHours = businessHours.filter((hour) => hour.weekOfMonth === sourceWeek)

      if (sourceHours.length === 0) {
        return null
      }

      // Remove existing hours for target week
      const updatedHours = businessHours.filter((hour) => hour.weekOfMonth !== targetWeek)

      // Copy source hours to target week
      const copiedHours = sourceHours.map((hour) => ({
        ...hour,
        weekOfMonth: targetWeek,
      }))

      const nextHours = [...updatedHours, ...copiedHours]
      setBusinessHours(nextHours)
      return nextHours
    },
    [businessHours],
  )

  const saveBusinessHoursWithList = useCallback(
    async (weeklyHours: BusinessHour[]): Promise<boolean> => {
      setSaving(true)
      setError(null)

      try {
        await businessHoursApi.update(weeklyHours)
        cachedWeeklyHours = weeklyHours
        lastFetchedAt = Date.now()
        setBusinessHours(weeklyHours)
        onSuccess?.()
        return true
      } catch (err) {
        console.error('Error saving business hours:', err)
        setError('Nie udało się zapisać godzin otwarcia.')
        onError?.('Nie udało się zapisać godzin otwarcia.')
        return false
      } finally {
        setSaving(false)
      }
    },
    [onSuccess, onError],
  )

  const saveBusinessHoursForWeek = useCallback(
    async (weekOfMonth: number, weekdayOrder: number[]): Promise<boolean> => {
      const nextHours = (() => {
        const defaultByDay = new Map<number, BusinessHour>()
        businessHours
          .filter((hour) => hour.weekOfMonth === undefined)
          .forEach((hour) => defaultByDay.set(hour.dayOfWeek, hour))

        const existingByDay = new Map<number, BusinessHour>()
        businessHours
          .filter((hour) => hour.weekOfMonth === weekOfMonth)
          .forEach((hour) => existingByDay.set(hour.dayOfWeek, hour))

        const weekHours = weekdayOrder.map((dayOfWeek) => {
          const existing = existingByDay.get(dayOfWeek)
          if (existing) return { ...existing, weekOfMonth }

          const fallback = defaultByDay.get(dayOfWeek) ?? {
            dayOfWeek,
            startTime: '09:00',
            endTime: '18:00',
            isClosed: false,
          }

          return { ...fallback, weekOfMonth }
        })

        const withoutWeek = businessHours.filter((hour) => hour.weekOfMonth !== weekOfMonth)
        return [...withoutWeek, ...weekHours]
      })()

      return saveBusinessHoursWithList(nextHours)
    },
    [businessHours, saveBusinessHoursWithList],
  )

  const saveBusinessHours = useCallback(async (): Promise<boolean> => {
    setSaving(true)
    setError(null)

    try {
      await businessHoursApi.update(businessHours)
      cachedWeeklyHours = businessHours
      lastFetchedAt = Date.now()
      onSuccess?.()
      return true
    } catch (err) {
      console.error('Error saving business hours:', err)
      setError('Nie udało się zapisać godzin otwarcia.')
      onError?.('Nie udało się zapisać godzin otwarcia.')
      return false
    } finally {
      setSaving(false)
    }
  }, [businessHours, onSuccess, onError])

  return {
    businessHours,
    loading,
    saving,
    error,
    updateBusinessHour,
    copyWeek,
    saveBusinessHoursWithList,
    saveBusinessHoursForWeek,
    saveBusinessHours,
    getBusinessHoursForDate,
    refetch: () => fetchBusinessHours({ force: true }),
  }
}

export default useBusinessHours
