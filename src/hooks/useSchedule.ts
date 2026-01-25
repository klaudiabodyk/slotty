/**
 * Employee Schedule management hook
 * Handles schedule fetching, break management, and saving
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { employeeScheduleApi } from '../services/api'
import type { EmployeeScheduleEntry } from '../services/api'
import type { BreakTime, BusinessHour } from '../components/AdminDashboard/types'
import { toMinutes, isRangeValid, getDefaultBreakStart, toTimeString } from '../utils/date'

export interface UseScheduleOptions {
  employeeId?: string
  getBusinessHoursForDate: (dateKey: string) => BusinessHour | null
  onSuccess?: () => void
  onError?: (error: string) => void
}

export interface ScheduleWarning {
  message: string
  breakIndex?: number
}

export interface UseScheduleReturn {
  scheduleDate: string
  setScheduleDate: (date: string) => void
  scheduleStart: string
  scheduleEnd: string
  scheduleBreaks: BreakTime[]
  loading: boolean
  saving: boolean
  error: string | null
  warnings: string[]
  isBusinessClosed: boolean
  isSaveDisabled: boolean
  businessHours: BusinessHour | null
  addBreak: (duration?: number) => void
  updateBreak: (index: number, field: 'startTime' | 'endTime', value: string) => void
  removeBreak: (index: number) => void
  saveSchedule: () => Promise<boolean>
}

const DEFAULT_EMPLOYEE_ID = 'default'
const CACHE_TTL_MS = 30_000
const scheduleCache = new Map<string, EmployeeScheduleEntry[]>()
const scheduleFetchedAt = new Map<string, number>()
const scheduleInFlight = new Map<string, Promise<EmployeeScheduleEntry[]>>()

/**
 * Hook for managing employee schedule and breaks
 */
export function useSchedule(options: UseScheduleOptions): UseScheduleReturn {
  const { employeeId = DEFAULT_EMPLOYEE_ID, getBusinessHoursForDate, onSuccess, onError } = options

  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0])
  const [scheduleStart, setScheduleStart] = useState('09:00')
  const [scheduleEnd, setScheduleEnd] = useState('18:00')
  const [scheduleBreaks, setScheduleBreaks] = useState<BreakTime[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onErrorRef = useRef(onError)
  const getBusinessHoursForDateRef = useRef(getBusinessHoursForDate)

  useEffect(() => {
    onErrorRef.current = onError
  }, [onError])

  useEffect(() => {
    getBusinessHoursForDateRef.current = getBusinessHoursForDate
  }, [getBusinessHoursForDate])

  // Get business hours for the selected date
  const businessHours = getBusinessHoursForDateRef.current(scheduleDate)
  const isBusinessClosed = businessHours?.isClosed ?? false

  // Calculate warnings
  const warnings: string[] = []

  if (isBusinessClosed) {
    warnings.push('Salon jest zamknięty w tym dniu.')
  } else if (businessHours) {
    scheduleBreaks.forEach((pause, index) => {
      if (!isRangeValid(pause.startTime, pause.endTime)) {
        warnings.push(`Przerwa ${index + 1} ma nieprawidłowy zakres.`)
      }
      if (
        toMinutes(pause.startTime) < toMinutes(businessHours.startTime) ||
        toMinutes(pause.endTime) > toMinutes(businessHours.endTime)
      ) {
        warnings.push(`Przerwa ${index + 1} wychodzi poza godziny otwarcia.`)
      }
    })
  }

  const isSaveDisabled = warnings.length > 0

  // Fetch employee schedule when date changes
  const fetchSchedule = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const cacheKey = `${employeeId}:${scheduleDate}:${scheduleDate}`
      const now = Date.now()
      const cached = scheduleCache.get(cacheKey)
      const cachedAt = scheduleFetchedAt.get(cacheKey)
      if (cached && cachedAt && now - cachedAt < CACHE_TTL_MS) {
        const entry = cached?.[0]
        if (!entry) {
          const business = getBusinessHoursForDateRef.current(scheduleDate)
          if (business && !business.isClosed) {
            setScheduleStart(business.startTime)
            setScheduleEnd(business.endTime)
          }
          setScheduleBreaks([])
          return
        }

        setScheduleStart(entry.startTime ?? '09:00')
        setScheduleEnd(entry.endTime ?? '18:00')
        setScheduleBreaks(entry.breaks ?? [])
        return
      }

      if (!scheduleInFlight.has(cacheKey)) {
        scheduleInFlight.set(
          cacheKey,
          employeeScheduleApi.get(employeeId, scheduleDate, scheduleDate).finally(() => {
            scheduleInFlight.delete(cacheKey)
          }),
        )
      }

      const data = await scheduleInFlight.get(cacheKey)!
      scheduleCache.set(cacheKey, data)
      scheduleFetchedAt.set(cacheKey, Date.now())

      const entry = data?.[0]
      if (!entry) {
        // Use business hours defaults
        const business = getBusinessHoursForDateRef.current(scheduleDate)
        if (business && !business.isClosed) {
          setScheduleStart(business.startTime)
          setScheduleEnd(business.endTime)
        }
        setScheduleBreaks([])
        return
      }

      setScheduleStart(entry.startTime ?? '09:00')
      setScheduleEnd(entry.endTime ?? '18:00')
      setScheduleBreaks(entry.breaks ?? [])
    } catch (err) {
      console.error('Error fetching employee schedule:', err)
      setError('Nie udało się pobrać grafiku pracownika.')
      onErrorRef.current?.('Nie udało się pobrać grafiku pracownika.')
    } finally {
      setLoading(false)
    }
  }, [employeeId, scheduleDate])

  useEffect(() => {
    fetchSchedule()
  }, [fetchSchedule])

  // Update schedule times when business hours change
  useEffect(() => {
    if (!businessHours || businessHours.isClosed) return
    setScheduleStart(businessHours.startTime)
    setScheduleEnd(businessHours.endTime)
  }, [businessHours])

  const addBreak = useCallback(
    (duration = 30) => {
      if (businessHours?.isClosed) return

      const startBase = businessHours?.startTime ?? scheduleStart
      const endBase = businessHours?.endTime ?? scheduleEnd
      const defaultStart = getDefaultBreakStart(startBase, endBase, duration) ?? '12:00'

      const startMinutes = toMinutes(defaultStart)
      const endMinutes = startMinutes + duration
      const endTime = toTimeString(endMinutes)

      setScheduleBreaks((prev) => [...prev, { startTime: defaultStart, endTime }])
    },
    [businessHours, scheduleStart, scheduleEnd],
  )

  const updateBreak = useCallback(
    (index: number, field: 'startTime' | 'endTime', value: string) => {
      setScheduleBreaks((prev) =>
        prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
      )
    },
    [],
  )

  const removeBreak = useCallback((index: number) => {
    setScheduleBreaks((prev) => prev.filter((_, idx) => idx !== index))
  }, [])

  const saveSchedule = useCallback(async (): Promise<boolean> => {
    setSaving(true)
    setError(null)

    try {
      await employeeScheduleApi.save(employeeId, {
        date: scheduleDate,
        status: isBusinessClosed ? 'off' : 'working',
        startTime: !isBusinessClosed ? (businessHours?.startTime ?? scheduleStart) : undefined,
        endTime: !isBusinessClosed ? (businessHours?.endTime ?? scheduleEnd) : undefined,
        breaks: !isBusinessClosed ? scheduleBreaks : [],
      })

      // Refresh schedule
      scheduleCache.delete(`${employeeId}:${scheduleDate}:${scheduleDate}`)
      scheduleFetchedAt.delete(`${employeeId}:${scheduleDate}:${scheduleDate}`)
      await fetchSchedule()
      onSuccess?.()
      return true
    } catch (err: any) {
      if (err?.response?.status === 409 && err.response.data?.conflicts) {
        setError('Grafik koliduje z istniejącymi wizytami.')
        onError?.('Grafik koliduje z istniejącymi wizytami.')
        return false
      }

      console.error('Error saving schedule:', err)
      setError('Nie udało się zapisać grafiku.')
      onError?.('Nie udało się zapisać grafiku.')
      return false
    } finally {
      setSaving(false)
    }
  }, [
    employeeId,
    scheduleDate,
    isBusinessClosed,
    businessHours,
    scheduleStart,
    scheduleEnd,
    scheduleBreaks,
    fetchSchedule,
    onSuccess,
    onError,
  ])

  return {
    scheduleDate,
    setScheduleDate,
    scheduleStart,
    scheduleEnd,
    scheduleBreaks,
    loading,
    saving,
    error,
    warnings,
    isBusinessClosed,
    isSaveDisabled,
    businessHours,
    addBreak,
    updateBreak,
    removeBreak,
    saveSchedule,
  }
}

export default useSchedule
