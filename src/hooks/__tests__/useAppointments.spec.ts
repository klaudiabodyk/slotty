/**
 * Tests for useAppointments hook
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { useAppointments } from '../useAppointments'
import { appointmentsApi } from '../../services/api'
import type { Appointment } from '../../types'

vi.mock('../../services/api', () => ({
  appointmentsApi: {
    getAll: vi.fn(),
    delete: vi.fn(),
  },
}))

const mockedApi = vi.mocked(appointmentsApi, true)

describe('useAppointments', () => {
  const mockAppointments: Appointment[] = [
    {
      _id: '1',
      service: 'test-service',
      duration: 60,
      customerEmail: 'test@example.com',
      phoneNumber: '+48123456789',
      firstName: 'John',
      lastName: 'Doe',
      date: '2026-01-26T10:00:00',
      status: 'booked',
    },
    {
      _id: '2',
      service: 'test-service-2',
      duration: 30,
      customerEmail: 'test2@example.com',
      phoneNumber: '+48987654321',
      firstName: 'Jane',
      lastName: 'Smith',
      date: '2026-01-26T11:00:00',
      status: 'pending',
    },
    {
      _id: '3',
      service: 'test-service',
      duration: 60,
      customerEmail: 'test3@example.com',
      phoneNumber: '+48111222333',
      firstName: 'Bob',
      lastName: 'Wilson',
      date: '2026-01-27T10:00:00',
      status: 'booked',
    },
    {
      _id: '4',
      service: 'test-service',
      duration: 60,
      customerEmail: 'test4@example.com',
      phoneNumber: '+48444555666',
      firstName: 'Alice',
      lastName: 'Brown',
      date: '2026-01-26T12:00:00',
      status: 'cancelled',
    },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    mockedApi.getAll.mockResolvedValue(mockAppointments)
    mockedApi.delete.mockResolvedValue(undefined)
  })

  it('fetches appointments on mount', async () => {
    const { result } = renderHook(() => useAppointments())

    expect(result.current.loading).toBe(true)

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(mockedApi.getAll).toHaveBeenCalled()
    expect(result.current.appointments).toEqual(mockAppointments)
  })

  it('filters booked appointments', async () => {
    const { result } = renderHook(() => useAppointments())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    // Only returns appointments with status 'booked' (not 'pending' or 'cancelled')
    expect(result.current.bookedAppointments).toHaveLength(2)
    expect(result.current.bookedAppointments.every((a) => a.status === 'booked')).toBe(true)
  })

  it('groups appointments by day', async () => {
    const { result } = renderHook(() => useAppointments())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    // Default sort is by day
    expect(result.current.sortBy).toBe('day')

    // Should have 2 groups (2 different days from booked/pending)
    expect(result.current.groupedAppointments.length).toBe(2)
  })

  it('changes sort by to week', async () => {
    const { result } = renderHook(() => useAppointments())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    act(() => {
      result.current.setSortBy('week')
    })

    expect(result.current.sortBy).toBe('week')
    // With week sorting, appointments in the same week are grouped together
    expect(result.current.groupedAppointments.length).toBeGreaterThan(0)
  })

  it('deletes appointment', async () => {
    const onSuccess = vi.fn()
    const { result } = renderHook(() => useAppointments({ onSuccess }))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    let success: boolean
    await act(async () => {
      success = await result.current.deleteAppointment('1')
    })

    expect(success!).toBe(true)
    expect(mockedApi.delete).toHaveBeenCalledWith('1', true)
    expect(onSuccess).toHaveBeenCalled()
  })

  it('deletes appointment without notification', async () => {
    const { result } = renderHook(() => useAppointments())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    await act(async () => {
      await result.current.deleteAppointment('1', false)
    })

    expect(mockedApi.delete).toHaveBeenCalledWith('1', false)
  })

  it('handles delete error', async () => {
    const onError = vi.fn()
    mockedApi.delete.mockRejectedValue(new Error('Delete failed'))

    const { result } = renderHook(() => useAppointments({ onError }))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    let success: boolean
    await act(async () => {
      success = await result.current.deleteAppointment('1')
    })

    expect(success!).toBe(false)
    expect(onError).toHaveBeenCalled()
  })

  it('handles fetch error', async () => {
    const onError = vi.fn()
    mockedApi.getAll.mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => useAppointments({ onError }))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(onError).toHaveBeenCalled()
  })

  it('refetches appointments', async () => {
    const { result } = renderHook(() => useAppointments())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(mockedApi.getAll).toHaveBeenCalledTimes(1)

    await act(async () => {
      await result.current.refetch()
    })

    expect(mockedApi.getAll).toHaveBeenCalledTimes(2)
  })

  it('sorts appointments within groups by time', async () => {
    const { result } = renderHook(() => useAppointments())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    const firstGroup = result.current.groupedAppointments[0]
    const times = firstGroup.appointments.map((a) => new Date(a.date).getTime())

    // Verify sorted in ascending order
    for (let i = 1; i < times.length; i++) {
      expect(times[i]).toBeGreaterThanOrEqual(times[i - 1])
    }
  })
})
