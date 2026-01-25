/**
 * Tests for API service layer
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import {
  setAuthToken,
  authApi,
  appointmentsApi,
  businessHoursApi,
  employeeScheduleApi,
  availabilityApi,
} from '../api'

vi.mock('axios', () => {
  const mockAxios = {
    create: vi.fn(() => mockAxios),
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    defaults: {
      headers: {
        common: {} as Record<string, string>,
      },
    },
  }
  return { default: mockAxios }
})

const mockedAxios = vi.mocked(axios, true)

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedAxios.defaults.headers.common = {}
  })

  describe('setAuthToken', () => {
    it('sets authorization header when token is provided', () => {
      setAuthToken('test-token')
      expect(mockedAxios.defaults.headers.common.Authorization).toBe('Bearer test-token')
    })

    it('removes authorization header when token is null', () => {
      mockedAxios.defaults.headers.common.Authorization = 'Bearer existing-token'
      setAuthToken(null)
      expect(mockedAxios.defaults.headers.common.Authorization).toBeUndefined()
    })
  })

  describe('authApi', () => {
    it('calls login endpoint with credentials', async () => {
      const mockResponse = { data: { token: 'jwt-token' } }
      mockedAxios.post.mockResolvedValue(mockResponse)

      const result = await authApi.login({
        email: 'test@example.com',
        password: 'password123',
      })

      expect(mockedAxios.post).toHaveBeenCalledWith('/auth/login', {
        email: 'test@example.com',
        password: 'password123',
      })
      expect(result).toEqual({ token: 'jwt-token' })
    })
  })

  describe('appointmentsApi', () => {
    it('fetches all appointments', async () => {
      const mockAppointments = [{ _id: '1', service: 'test' }]
      mockedAxios.get.mockResolvedValue({ data: mockAppointments })

      const result = await appointmentsApi.getAll()

      expect(mockedAxios.get).toHaveBeenCalledWith('/appointments')
      expect(result).toEqual(mockAppointments)
    })

    it('creates new appointment', async () => {
      const appointmentData = {
        service: 'test-service',
        duration: 60,
        date: new Date('2026-01-26'),
        firstName: 'John',
        lastName: 'Doe',
        customerEmail: 'john@example.com',
        phoneNumber: '+48123456789',
      }
      mockedAxios.post.mockResolvedValue({ data: { appointmentId: '123' } })

      const result = await appointmentsApi.create(appointmentData)

      expect(mockedAxios.post).toHaveBeenCalledWith('/appointments', appointmentData)
      expect(result).toEqual({ appointmentId: '123' })
    })

    it('updates appointment', async () => {
      const updateData = {
        service: 'test-service',
        duration: 60,
        date: new Date('2026-01-26'),
        firstName: 'John',
        lastName: 'Doe',
        customerEmail: 'john@example.com',
        phoneNumber: '+48123456789',
        notifyCustomer: true,
      }
      mockedAxios.put.mockResolvedValue({ data: {} })

      await appointmentsApi.update('123', updateData)

      expect(mockedAxios.put).toHaveBeenCalledWith('/appointments/123', updateData)
    })

    it('deletes appointment with notification', async () => {
      mockedAxios.delete.mockResolvedValue({ data: {} })

      await appointmentsApi.delete('123', true)

      expect(mockedAxios.delete).toHaveBeenCalledWith('/appointments/123', {
        params: { notifyCustomer: true },
      })
    })

    it('deletes appointment without notification', async () => {
      mockedAxios.delete.mockResolvedValue({ data: {} })

      await appointmentsApi.delete('123', false)

      expect(mockedAxios.delete).toHaveBeenCalledWith('/appointments/123', {
        params: { notifyCustomer: false },
      })
    })

    it('confirms SMS code', async () => {
      mockedAxios.post.mockResolvedValue({ data: {} })

      await appointmentsApi.confirmSms('123', '1234')

      expect(mockedAxios.post).toHaveBeenCalledWith('/appointments/123/confirm-sms', {
        code: '1234',
      })
    })
  })

  describe('businessHoursApi', () => {
    it('fetches business hours', async () => {
      const mockData = { weeklyHours: [{ dayOfWeek: 1, startTime: '09:00', endTime: '18:00' }] }
      mockedAxios.get.mockResolvedValue({ data: mockData })

      const result = await businessHoursApi.get()

      expect(mockedAxios.get).toHaveBeenCalledWith('/business-hours')
      expect(result).toEqual(mockData)
    })

    it('updates business hours', async () => {
      const weeklyHours = [{ dayOfWeek: 1, startTime: '09:00', endTime: '18:00' }]
      mockedAxios.put.mockResolvedValue({ data: {} })

      await businessHoursApi.update(weeklyHours)

      expect(mockedAxios.put).toHaveBeenCalledWith('/business-hours', { weeklyHours })
    })
  })

  describe('employeeScheduleApi', () => {
    it('fetches employee schedule', async () => {
      const mockSchedule = [{ date: '2026-01-26', status: 'working' }]
      mockedAxios.get.mockResolvedValue({ data: mockSchedule })

      const result = await employeeScheduleApi.get('emp-1', '2026-01-26', '2026-01-26')

      expect(mockedAxios.get).toHaveBeenCalledWith('/employees/emp-1/schedule', {
        params: { startDate: '2026-01-26', endDate: '2026-01-26' },
      })
      expect(result).toEqual(mockSchedule)
    })

    it('saves employee schedule', async () => {
      const scheduleData = {
        date: '2026-01-26',
        status: 'working' as const,
        startTime: '09:00',
        endTime: '18:00',
        breaks: [],
      }
      mockedAxios.put.mockResolvedValue({ data: {} })

      await employeeScheduleApi.save('emp-1', scheduleData)

      expect(mockedAxios.put).toHaveBeenCalledWith('/employees/emp-1/schedule', scheduleData)
    })
  })

  describe('availabilityApi', () => {
    it('fetches availability for date', async () => {
      const mockSlots = [{ start: '2026-01-26T10:00:00', end: '2026-01-26T11:00:00' }]
      mockedAxios.get.mockResolvedValue({ data: mockSlots })

      const result = await availabilityApi.getForDate('service-1', '2026-01-26')

      expect(mockedAxios.get).toHaveBeenCalledWith('/availability', {
        params: { serviceId: 'service-1', date: '2026-01-26' },
      })
      expect(result).toEqual(mockSlots)
    })

    it('fetches availability for range', async () => {
      const mockSlots = [{ start: '2026-01-26T10:00:00', end: '2026-01-26T11:00:00' }]
      mockedAxios.get.mockResolvedValue({ data: mockSlots })

      const result = await availabilityApi.getForRange('service-1', '2026-01-26', '2026-01-30')

      expect(mockedAxios.get).toHaveBeenCalledWith('/availability', {
        params: { serviceId: 'service-1', startDate: '2026-01-26', endDate: '2026-01-30' },
      })
      expect(result).toEqual(mockSlots)
    })
  })
})
