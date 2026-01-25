/**
 * Custom hooks barrel export
 * Central export point for all custom hooks
 */

export { useToast } from './useToast'
export type { ToastState, ToastVariant, UseToastOptions, UseToastReturn } from './useToast'

export { useBusinessHours } from './useBusinessHours'
export type {
  BusinessHourField,
  UseBusinessHoursOptions,
  UseBusinessHoursReturn,
} from './useBusinessHours'

export { useSchedule } from './useSchedule'
export type { UseScheduleOptions, UseScheduleReturn, ScheduleWarning } from './useSchedule'

export { useAppointments } from './useAppointments'
export type {
  SortBy,
  GroupedAppointments,
  UseAppointmentsOptions,
  UseAppointmentsReturn,
} from './useAppointments'
