/**
 * Appointments management hook
 * Handles fetching, grouping, and managing appointment operations
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { appointmentsApi } from '../services/api'
import type { Appointment } from '../types'
import { getDayKey, getWeekKey, POLISH_WEEKDAYS, POLISH_MONTHS_GENITIVE } from '../utils/date'

export type SortBy = 'day' | 'week'

export interface GroupedAppointments {
  key: string
  label: string
  appointments: Appointment[]
}

export interface UseAppointmentsOptions {
  onSuccess?: () => void
  onError?: (error: string) => void
}

export interface UseAppointmentsReturn {
  appointments: Appointment[]
  loading: boolean
  sortBy: SortBy
  setSortBy: (sortBy: SortBy) => void
  groupedAppointments: GroupedAppointments[]
  bookedAppointments: Appointment[]
  refetch: () => Promise<void>
  deleteAppointment: (id: string, notifyCustomer?: boolean) => Promise<boolean>
}

/**
 * Format a date for display in day grouping
 */
const formatDayLabel = (date: Date): string => {
  const weekday = POLISH_WEEKDAYS[date.getDay()]
  const day = date.getDate()
  const month = POLISH_MONTHS_GENITIVE[date.getMonth()]
  const year = date.getFullYear()
  return `${weekday}, ${day} ${month} ${year}`
}

/**
 * Format a week range for display
 */
const formatWeekLabel = (weekStart: Date): string => {
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekEnd.getDate() + 6)

  const startDay = weekStart.getDate()
  const startMonth = POLISH_MONTHS_GENITIVE[weekStart.getMonth()]
  const endDay = weekEnd.getDate()
  const endMonth = POLISH_MONTHS_GENITIVE[weekEnd.getMonth()]
  const year = weekEnd.getFullYear()

  if (weekStart.getMonth() === weekEnd.getMonth()) {
    return `${startDay}-${endDay} ${startMonth} ${year}`
  }
  return `${startDay} ${startMonth} - ${endDay} ${endMonth} ${year}`
}

/**
 * Group appointments by day or week
 */
const groupAppointments = (appointments: Appointment[], sortBy: SortBy): GroupedAppointments[] => {
  const booked = appointments.filter((apt) => apt.status === 'booked' || apt.status === 'pending')

  const grouped = new Map<string, Appointment[]>()

  booked.forEach((apt) => {
    const key = sortBy === 'day' ? getDayKey(new Date(apt.date)) : getWeekKey(new Date(apt.date))

    if (!grouped.has(key)) {
      grouped.set(key, [])
    }
    grouped.get(key)!.push(apt)
  })

  return Array.from(grouped.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, apts]) => {
      const date = new Date(key)
      const label = sortBy === 'day' ? formatDayLabel(date) : formatWeekLabel(date)

      return {
        key,
        label,
        appointments: apts.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
      }
    })
}

/**
 * Hook for managing appointments
 */
export function useAppointments(options: UseAppointmentsOptions = {}): UseAppointmentsReturn {
  const { onSuccess, onError } = options

  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [sortBy, setSortBy] = useState<SortBy>('day')

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true)
      const data = await appointmentsApi.getAll()
      setAppointments(data)
    } catch (err) {
      console.error('Error fetching appointments:', err)
      onError?.('Nie udało się pobrać rezerwacji.')
    } finally {
      setLoading(false)
    }
  }, [onError])

  // Initial fetch
  useEffect(() => {
    fetchAppointments()
  }, [fetchAppointments])

  const bookedAppointments = useMemo(
    () => appointments.filter((apt) => apt.status === 'booked'),
    [appointments],
  )

  const groupedAppointments = useMemo(
    () => groupAppointments(appointments, sortBy),
    [appointments, sortBy],
  )

  const deleteAppointment = useCallback(
    async (id: string, notifyCustomer = true): Promise<boolean> => {
      try {
        await appointmentsApi.delete(id, notifyCustomer)
        await fetchAppointments()
        onSuccess?.()
        return true
      } catch (err) {
        console.error('Error deleting appointment:', err)
        onError?.('Nie udało się usunąć rezerwacji.')
        return false
      }
    },
    [fetchAppointments, onSuccess, onError],
  )

  return {
    appointments,
    loading,
    sortBy,
    setSortBy,
    groupedAppointments,
    bookedAppointments,
    refetch: fetchAppointments,
    deleteAppointment,
  }
}

export default useAppointments
