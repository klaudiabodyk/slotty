/**
 * API Service Layer
 * Centralizes all API calls for better maintainability and testability
 */

import axios from 'axios'
import type { Appointment } from '../types'
import type { BusinessHour, BreakTime } from '../components/AdminDashboard/types'

// Configure axios defaults
const api = axios.create({
  baseURL: '/api',
})

// Auth interceptor
export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`
  } else {
    delete api.defaults.headers.common.Authorization
  }
}

// ============= Auth API =============

export interface LoginCredentials {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
}

export const authApi = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', credentials)
    return response.data
  },
}

// ============= Appointments API =============

export interface CreateAppointmentData {
  service: string
  duration: number
  date: Date
  firstName: string
  lastName: string
  customerEmail: string
  phoneNumber: string
  notes?: string
  requireSmsConfirmation?: boolean
}

export interface UpdateAppointmentData extends CreateAppointmentData {
  notifyCustomer?: boolean
}

export interface CreateAppointmentResponse {
  confirmationRequired?: boolean
  appointmentId?: string
  expiresAt?: string
}

export const appointmentsApi = {
  getAll: async (): Promise<Appointment[]> => {
    const response = await api.get<Appointment[]>('/appointments')
    return response.data
  },

  create: async (data: CreateAppointmentData): Promise<CreateAppointmentResponse> => {
    const response = await api.post<CreateAppointmentResponse>('/appointments', data)
    return response.data
  },

  update: async (id: string, data: UpdateAppointmentData): Promise<void> => {
    await api.put(`/appointments/${id}`, data)
  },

  delete: async (id: string, notifyCustomer = true): Promise<void> => {
    await api.delete(`/appointments/${id}`, {
      params: { notifyCustomer },
    })
  },

  confirmSms: async (appointmentId: string, code: string): Promise<void> => {
    await api.post(`/appointments/${appointmentId}/confirm-sms`, { code })
  },
}

// ============= Business Hours API =============

export interface BusinessHoursData {
  weeklyHours: BusinessHour[]
}

export const businessHoursApi = {
  get: async (): Promise<BusinessHoursData> => {
    const response = await api.get<BusinessHoursData>('/business-hours')
    return response.data
  },

  update: async (weeklyHours: BusinessHour[]): Promise<void> => {
    await api.put('/business-hours', { weeklyHours })
  },
}

// ============= Employee Schedule API =============

export interface EmployeeScheduleEntry {
  date: string
  status: 'working' | 'off'
  startTime?: string
  endTime?: string
  breaks?: BreakTime[]
}

export interface SaveScheduleData {
  date: string
  status: 'working' | 'off'
  startTime?: string
  endTime?: string
  breaks?: BreakTime[]
}

export const employeeScheduleApi = {
  get: async (
    employeeId: string,
    startDate: string,
    endDate: string,
  ): Promise<EmployeeScheduleEntry[]> => {
    const response = await api.get<EmployeeScheduleEntry[]>(`/employees/${employeeId}/schedule`, {
      params: { startDate, endDate },
    })
    return response.data
  },

  save: async (employeeId: string, data: SaveScheduleData): Promise<void> => {
    await api.put(`/employees/${employeeId}/schedule`, data)
  },
}

// ============= Availability API =============

export interface AvailabilitySlot {
  start: string
  end: string
}

export const availabilityApi = {
  getForDate: async (serviceId: string, date: string): Promise<AvailabilitySlot[]> => {
    const response = await api.get<AvailabilitySlot[]>('/availability', {
      params: { serviceId, date },
    })
    return response.data
  },

  getForRange: async (
    serviceId: string,
    startDate: string,
    endDate: string,
  ): Promise<AvailabilitySlot[]> => {
    const response = await api.get<AvailabilitySlot[]>('/availability', {
      params: { serviceId, startDate, endDate },
    })
    return response.data
  },
}

export default api
