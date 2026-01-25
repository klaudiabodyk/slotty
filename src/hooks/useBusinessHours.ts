/**
 * Business Hours management hook
 * Encapsulates all business hours fetching, updating, and saving logic
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { businessHoursApi } from '../services/api'
import type { BusinessHour } from '../components/AdminDashboard/types'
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
  saveBusinessHours: () => Promise<boolean>
  getBusinessHoursForDate: (dateKey: string) => BusinessHour | null
  refetch: () => Promise<void>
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

  const fetchBusinessHours = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const data = await businessHoursApi.get()
      const hours = data?.weeklyHours ?? []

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

  const saveBusinessHours = useCallback(async (): Promise<boolean> => {
    setSaving(true)
    setError(null)

    try {
      await businessHoursApi.update(businessHours)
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
    saveBusinessHours,
    getBusinessHoursForDate,
    refetch: fetchBusinessHours,
  }
}

export default useBusinessHours
