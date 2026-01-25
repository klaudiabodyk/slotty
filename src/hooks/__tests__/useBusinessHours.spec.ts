/**
 * Tests for useBusinessHours hook
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { useBusinessHours, __resetBusinessHoursCache } from '../useBusinessHours'
import { businessHoursApi } from '../../services/api'
import type { BusinessHour } from '../../components/AdminDashboard/types'
import { WEEKDAY_ORDER } from '../../utils/date'

vi.mock('../../services/api', () => ({
  businessHoursApi: {
    get: vi.fn(),
    update: vi.fn(),
  },
}))

const mockedApi = vi.mocked(businessHoursApi, true)

describe('useBusinessHours', () => {
  const mockBusinessHours: BusinessHour[] = [
    { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
    { dayOfWeek: 2, startTime: '09:00', endTime: '18:00' },
    { dayOfWeek: 6, startTime: '00:00', endTime: '00:00', isClosed: true },
  ]

  beforeEach(() => {
    __resetBusinessHoursCache()
    vi.clearAllMocks()
    mockedApi.get.mockResolvedValue({ weeklyHours: mockBusinessHours })
    mockedApi.update.mockResolvedValue(undefined)
  })

  it('fetches business hours on mount', async () => {
    const { result } = renderHook(() => useBusinessHours())

    expect(result.current.loading).toBe(true)

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(mockedApi.get).toHaveBeenCalled()
    expect(result.current.businessHours).toEqual(mockBusinessHours)
  })

  it('uses default business hours when API returns empty', async () => {
    mockedApi.get.mockResolvedValue({ weeklyHours: [] })

    const { result } = renderHook(() => useBusinessHours())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(result.current.businessHours).toHaveLength(7)
    expect(result.current.businessHours[0].dayOfWeek).toBe(1)
  })

  it('handles fetch error', async () => {
    const onError = vi.fn()
    mockedApi.get.mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => useBusinessHours({ onError }))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(result.current.error).toBe('Nie udało się pobrać godzin otwarcia.')
    expect(onError).toHaveBeenCalled()
  })

  it('updates business hour entry', async () => {
    const { result } = renderHook(() => useBusinessHours())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    act(() => {
      result.current.updateBusinessHour(1, 'startTime', '10:00')
    })

    const updated = result.current.businessHours.find((h) => h.dayOfWeek === 1)
    expect(updated?.startTime).toBe('10:00')
  })

  it('creates new entry for week-specific hours', async () => {
    const { result } = renderHook(() => useBusinessHours({ selectedWeekOfMonth: 2 }))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    const initialCount = result.current.businessHours.length

    act(() => {
      result.current.updateBusinessHour(1, 'startTime', '10:00')
    })

    expect(result.current.businessHours.length).toBe(initialCount + 1)
  })

  it('saves business hours', async () => {
    const onSuccess = vi.fn()
    const { result } = renderHook(() => useBusinessHours({ onSuccess }))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    let success: boolean
    await act(async () => {
      success = await result.current.saveBusinessHours()
    })

    expect(success!).toBe(true)
    expect(mockedApi.update).toHaveBeenCalledWith(result.current.businessHours)
    expect(onSuccess).toHaveBeenCalled()
  })

  it('saves business hours with provided list', async () => {
    const onSuccess = vi.fn()
    const { result } = renderHook(() => useBusinessHours({ onSuccess }))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    const customHours: BusinessHour[] = [
      { dayOfWeek: 1, startTime: '08:00', endTime: '16:00' },
      { dayOfWeek: 2, startTime: '10:00', endTime: '19:00' },
    ]

    let success: boolean
    await act(async () => {
      success = await result.current.saveBusinessHoursWithList(customHours)
    })

    expect(success!).toBe(true)
    expect(mockedApi.update).toHaveBeenCalledWith(customHours)
    expect(result.current.businessHours).toEqual(customHours)
    expect(onSuccess).toHaveBeenCalled()
  })

  it('saves full week schedule for selected week', async () => {
    const { result } = renderHook(() => useBusinessHours())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    let success: boolean
    await act(async () => {
      success = await result.current.saveBusinessHoursForWeek(2, [...WEEKDAY_ORDER])
    })

    expect(success!).toBe(true)
    const updated = mockedApi.update.mock.calls.at(-1)?.[0] as BusinessHour[]
    expect(updated).toHaveLength(mockBusinessHours.length + WEEKDAY_ORDER.length)

    WEEKDAY_ORDER.forEach((dayOfWeek) => {
      const entry = updated.find((hour) => hour.dayOfWeek === dayOfWeek && hour.weekOfMonth === 2)
      expect(entry).toBeTruthy()
    })

    const saturday = updated.find((hour) => hour.dayOfWeek === 6 && hour.weekOfMonth === 2)
    expect(saturday?.isClosed).toBe(true)
  })

  it('handles save error', async () => {
    const onError = vi.fn()
    mockedApi.update.mockRejectedValue(new Error('Save failed'))

    const { result } = renderHook(() => useBusinessHours({ onError }))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    let success: boolean
    await act(async () => {
      success = await result.current.saveBusinessHours()
    })

    expect(success!).toBe(false)
    expect(result.current.error).toBe('Nie udało się zapisać godzin otwarcia.')
    expect(onError).toHaveBeenCalled()
  })

  it('copies week hours into another week', async () => {
    const { result } = renderHook(() => useBusinessHours({ selectedWeekOfMonth: 2 }))

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    act(() => {
      result.current.updateBusinessHour(1, 'startTime', '10:30')
      result.current.updateBusinessHour(1, 'endTime', '18:30')
    })

    let copied: BusinessHour[] | null = null
    act(() => {
      copied = result.current.copyWeek(2, 3)
    })

    expect(copied).not.toBeNull()
    const copiedHours: BusinessHour[] = copied ?? []
    expect(
      copiedHours.some((hour: BusinessHour) => hour.weekOfMonth === 3 && hour.dayOfWeek === 1),
    ).toBe(true)
  })

  it('gets business hours for specific date', async () => {
    const { result } = renderHook(() => useBusinessHours())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    // Monday (dayOfWeek = 1)
    const monday = result.current.getBusinessHoursForDate('2026-01-26')
    expect(monday?.dayOfWeek).toBe(1)
    expect(monday?.startTime).toBe('09:00')

    // Saturday (dayOfWeek = 6)
    const saturday = result.current.getBusinessHoursForDate('2026-01-24')
    expect(saturday?.dayOfWeek).toBe(6)
    expect(saturday?.isClosed).toBe(true)
  })

  it('refetches business hours', async () => {
    const { result } = renderHook(() => useBusinessHours())

    await waitFor(() => {
      expect(result.current.loading).toBe(false)
    })

    expect(mockedApi.get).toHaveBeenCalledTimes(1)

    await act(async () => {
      await result.current.refetch()
    })

    expect(mockedApi.get).toHaveBeenCalledTimes(2)
  })
})
