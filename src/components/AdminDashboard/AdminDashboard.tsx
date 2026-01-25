/**
 * Admin Dashboard Component
 * Main admin panel for managing appointments, business hours, and schedules
 * Refactored to use custom hooks for better separation of concerns
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { setAuthToken } from '../../services/api'
import { useToast, useBusinessHours, useSchedule, useAppointments } from '../../hooks'
import {
  formatDateRange,
  getMonthName,
  getWeekRanges,
  createWeekdayLabels,
  WEEKDAY_ORDER,
} from '../../utils/date'
import type { Appointment } from '../../types'
import AdminHeader from './components/AdminHeader/AdminHeader'
import BusinessHoursSection from './components/BusinessHoursSection/BusinessHoursSection'
import BreaksSection from './components/BreaksSection/BreaksSection'
import BookingForm from '../BookingForm/BookingForm'
import Calendar from '../Calendar/Calendar'
import DarkModeToggle from '../DarkModeToggle/DarkModeToggle'
import InfoTooltip from '../InfoTooltip/InfoTooltip'
import OnboardingCallout from '../OnboardingCallout/OnboardingCallout'
import Toast from '../Toast/Toast'
import AppointmentsTable from './components/AppointmentsTable/AppointmentsTable'

const WEEKDAY_LABELS = createWeekdayLabels()

export default function AdminDashboard() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  // Calendar form state
  const [showCalendarForm, setShowCalendarForm] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<{ start: Date; end: Date } | null>(null)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [lockedSlotDuration, setLockedSlotDuration] = useState<number | null>(null)
  const [lockDateTime, setLockDateTime] = useState(false)
  const [notifyCustomerOnEdit, setNotifyCustomerOnEdit] = useState(true)
  const [notifyCustomerOnCancel, setNotifyCustomerOnCancel] = useState(true)
  const calendarFormRef = useRef<HTMLDivElement | null>(null)

  // Section expansion state
  const [isNewAppointmentExpanded, setIsNewAppointmentExpanded] = useState(true)
  const [isScheduleExpanded, setIsScheduleExpanded] = useState(true)
  const [isBookingsExpanded, setIsBookingsExpanded] = useState(true)
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(true)
  const [showNewAppointmentForm, setShowNewAppointmentForm] = useState(false)

  // Business hours week selection
  const [selectedWeekOfMonth, setSelectedWeekOfMonth] = useState<number | undefined>(undefined)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

  // Toast management
  const { toast, showToast, hideToast } = useToast()

  // Business hours hook
  const handleBusinessHoursSuccess = useCallback(
    () => showToast(t('toast.businessHoursSaved'), 'success'),
    [showToast, t],
  )

  const handleBusinessHoursError = useCallback(
    () => showToast(t('toast.businessHoursSaveFailed'), 'error'),
    [showToast, t],
  )

  const {
    businessHours,
    loading: businessHoursLoading,
    saving: businessHoursSaving,
    error: businessHoursError,
    updateBusinessHour,
    copyWeek,
    saveBusinessHoursWithList,
    saveBusinessHoursForWeek,
    saveBusinessHours,
    getBusinessHoursForDate,
  } = useBusinessHours({
    selectedWeekOfMonth,
    onSuccess: handleBusinessHoursSuccess,
    onError: handleBusinessHoursError,
  })

  // Schedule hook
  const handleScheduleSuccess = useCallback(
    () => showToast(t('toast.scheduleSaved'), 'success'),
    [showToast, t],
  )

  const handleScheduleError = useCallback(
    (error: string) => {
      if (error.includes('koliduje')) {
        showToast(t('toast.scheduleSaveConflict'), 'error')
      } else {
        showToast(t('toast.scheduleSaveFailed'), 'error')
      }
    },
    [showToast, t],
  )

  const {
    scheduleDate,
    setScheduleDate,
    scheduleBreaks,
    saving: breaksSaving,
    error: scheduleError,
    warnings: scheduleWarnings,
    isBusinessClosed,
    isSaveDisabled,
    businessHours: scheduleBusinessHours,
    addBreak,
    updateBreak,
    removeBreak,
    saveSchedule,
  } = useSchedule({
    getBusinessHoursForDate,
    onSuccess: handleScheduleSuccess,
    onError: handleScheduleError,
  })

  // Appointments hook
  const {
    appointments,
    loading: appointmentsLoading,
    sortBy: bookingsSortBy,
    setSortBy: setBookingsSortBy,
    groupedAppointments,
    refetch: fetchAppointments,
    deleteAppointment,
  } = useAppointments()

  // Week ranges for business hours selection
  const weekRanges = getWeekRanges(selectedYear, selectedMonth)

  // Auth check
  useEffect(() => {
    const token = localStorage.getItem('adminToken')
    if (!token) {
      navigate('/admin/login', { replace: true })
      return undefined
    }
    setAuthToken(token)
    return () => setAuthToken(null)
  }, [navigate])

  // Auto-select first available week when month changes
  useEffect(() => {
    if (weekRanges.length === 0) {
      if (selectedWeekOfMonth !== undefined) {
        setSelectedWeekOfMonth(undefined)
      }
      return
    }

    const hasSelectedWeek = weekRanges.some((range) => range.week === selectedWeekOfMonth)
    if (!hasSelectedWeek) {
      setSelectedWeekOfMonth(weekRanges[0].week)
    }
  }, [selectedWeekOfMonth, weekRanges])

  // Scroll to form when showing calendar form
  useEffect(() => {
    if (!showCalendarForm) return undefined
    const timer = window.setTimeout(() => {
      calendarFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [showCalendarForm])

  const handleLogout = () => {
    localStorage.removeItem('adminToken')
    setAuthToken(null)
    navigate('/admin/login')
  }

  const handleDeleteAppointment = async (id: string) => {
    if (window.confirm(t('appointment.confirmDelete'))) {
      const success = await deleteAppointment(id, notifyCustomerOnCancel)
      if (success) {
        setShowCalendarForm(false)
        setSelectedAppointment(null)
      }
    }
  }

  const handleSelectSlot = (slotInfo: { start: Date; end: Date }) => {
    setSelectedSlot(slotInfo)
    setSelectedAppointment(null)
    setLockedSlotDuration(null)
    setLockDateTime(false)
    setShowCalendarForm(true)
  }

  const handleSelectEvent = (event: { resource?: Appointment }) => {
    const apt = event.resource as Appointment
    if (apt.status === 'available') {
      const start = new Date(apt.date)
      const end = new Date(start)
      end.setMinutes(end.getMinutes() + apt.duration)
      setSelectedSlot({ start, end })
      setSelectedAppointment(null)
      setLockedSlotDuration(apt.duration)
      setLockDateTime(true)
      setShowCalendarForm(true)
      return
    }
    if (apt.status === 'booked' || apt.status === 'pending') {
      setSelectedAppointment(apt)
      setSelectedSlot(null)
      setLockedSlotDuration(null)
      setLockDateTime(false)
      setShowCalendarForm(true)
    }
  }

  const handleEditAppointment = (appointment: Appointment) => {
    setSelectedAppointment(appointment)
    setSelectedSlot(null)
    setLockedSlotDuration(null)
    setLockDateTime(false)
    setShowCalendarForm(true)
    setIsCalendarExpanded(true)
  }

  const handleCalendarFormSuccess = () => {
    setShowCalendarForm(false)
    setSelectedSlot(null)
    setSelectedAppointment(null)
    setLockedSlotDuration(null)
    setLockDateTime(false)
    fetchAppointments()
  }

  const handleSaveBreaks = async () => {
    await saveSchedule()
  }

  const handleSaveBusinessHours = async () => {
    if (selectedWeekOfMonth) {
      await saveBusinessHoursForWeek(selectedWeekOfMonth, [...WEEKDAY_ORDER])
      return
    }

    await saveBusinessHours()
  }

  const handleCopyWeek = useCallback(
    async (sourceWeek: number, targetWeek: number) => {
      // Check if source week has any hours
      const sourceHours = businessHours.filter((hour) => hour.weekOfMonth === sourceWeek)

      if (sourceHours.length === 0) {
        showToast('Brak godzin do skopiowania dla wybranego tygodnia', 'error')
        return
      }

      // Copy the week using the hook's method
      const nextHours = copyWeek(sourceWeek, targetWeek)

      if (!nextHours) {
        showToast('Brak godzin do skopiowania dla wybranego tygodnia', 'error')
        return
      }

      // Save the changes
      const success = await saveBusinessHoursWithList(nextHours)

      if (success) {
        showToast(`Skopiowano tydzień ${sourceWeek} do tygodnia ${targetWeek}`, 'success')
      }
    },
    [businessHours, copyWeek, saveBusinessHoursWithList, showToast],
  )

  if (businessHoursLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-xl text-gray-600 dark:text-gray-400">{t('common.loading')}</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {toast && <Toast message={toast.message} variant={toast.variant} onClose={hideToast} />}
      <div className="container mx-auto px-4 py-4 sm:py-6 md:py-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6 sm:mb-8">
          <AdminHeader
            title={t('admin.title')}
            onBack={() => navigate('/admin-entry')}
            onLogout={handleLogout}
            backLabel={t('home.back')}
            logoutLabel={t('admin.logout')}
          />
          <div className="flex justify-end sm:justify-start">
            <DarkModeToggle />
          </div>
        </div>

        {/* Calendar Section */}
        <CalendarSection
          isExpanded={isCalendarExpanded}
          onToggle={() => setIsCalendarExpanded(!isCalendarExpanded)}
          appointments={appointments}
          showCalendarForm={showCalendarForm}
          selectedSlot={selectedSlot}
          selectedAppointment={selectedAppointment}
          lockDateTime={lockDateTime}
          lockedSlotDuration={lockedSlotDuration}
          notifyCustomerOnEdit={notifyCustomerOnEdit}
          notifyCustomerOnCancel={notifyCustomerOnCancel}
          calendarFormRef={calendarFormRef}
          onSelectSlot={handleSelectSlot}
          onSelectEvent={handleSelectEvent}
          onCalendarFormSuccess={handleCalendarFormSuccess}
          onCalendarFormCancel={() => {
            setShowCalendarForm(false)
            setSelectedSlot(null)
            setSelectedAppointment(null)
            setLockedSlotDuration(null)
            setLockDateTime(false)
          }}
          onNotifyEditChange={setNotifyCustomerOnEdit}
          onNotifyCancelChange={setNotifyCustomerOnCancel}
          onDeleteAppointment={handleDeleteAppointment}
          showToast={showToast}
          t={t}
        />

        {/* New Appointment Section */}
        <NewAppointmentSection
          isExpanded={isNewAppointmentExpanded}
          onToggle={() => setIsNewAppointmentExpanded(!isNewAppointmentExpanded)}
          showForm={showNewAppointmentForm}
          onShowForm={() => setShowNewAppointmentForm(true)}
          onFormSuccess={() => {
            setShowNewAppointmentForm(false)
            fetchAppointments()
          }}
          onFormCancel={() => setShowNewAppointmentForm(false)}
          showToast={showToast}
          t={t}
        />

        {/* Business Hours and Breaks Section */}
        <ScheduleSection
          isExpanded={isScheduleExpanded}
          onToggle={() => setIsScheduleExpanded(!isScheduleExpanded)}
          businessHours={businessHours}
          businessHoursError={businessHoursError}
          businessHoursSaving={businessHoursSaving}
          selectedWeekOfMonth={selectedWeekOfMonth}
          selectedMonth={selectedMonth}
          selectedYear={selectedYear}
          weekRanges={weekRanges}
          onWeekOfMonthChange={setSelectedWeekOfMonth}
          onMonthChange={setSelectedMonth}
          onYearChange={setSelectedYear}
          onUpdateBusinessHour={updateBusinessHour}
          onSaveBusinessHours={handleSaveBusinessHours}
          onCopyWeek={handleCopyWeek}
          scheduleDate={scheduleDate}
          onScheduleDateChange={setScheduleDate}
          scheduleBusinessHours={scheduleBusinessHours}
          scheduleWarnings={scheduleWarnings}
          scheduleBreaks={scheduleBreaks}
          isBusinessClosed={isBusinessClosed}
          scheduleError={scheduleError}
          isSaveDisabled={isSaveDisabled}
          breaksSaving={breaksSaving}
          onAddBreak={addBreak}
          onUpdateBreak={updateBreak}
          onRemoveBreak={removeBreak}
          onSaveBreaks={handleSaveBreaks}
          t={t}
        />

        {/* Bookings Section */}
        <BookingsSection
          isExpanded={isBookingsExpanded}
          onToggle={() => setIsBookingsExpanded(!isBookingsExpanded)}
          loading={appointmentsLoading}
          sortBy={bookingsSortBy}
          onSortByChange={setBookingsSortBy}
          groupedAppointments={groupedAppointments}
          onEditAppointment={handleEditAppointment}
          onDeleteAppointment={handleDeleteAppointment}
          t={t}
        />
      </div>
    </div>
  )
}

// ============= Sub-components =============

interface CalendarSectionProps {
  isExpanded: boolean
  onToggle: () => void
  appointments: Appointment[]
  showCalendarForm: boolean
  selectedSlot: { start: Date; end: Date } | null
  selectedAppointment: Appointment | null
  lockDateTime: boolean
  lockedSlotDuration: number | null
  notifyCustomerOnEdit: boolean
  notifyCustomerOnCancel: boolean
  calendarFormRef: React.RefObject<HTMLDivElement | null>
  onSelectSlot: (slotInfo: { start: Date; end: Date }) => void
  onSelectEvent: (event: { resource?: Appointment }) => void
  onCalendarFormSuccess: () => void
  onCalendarFormCancel: () => void
  onNotifyEditChange: (value: boolean) => void
  onNotifyCancelChange: (value: boolean) => void
  onDeleteAppointment: (id: string) => void
  showToast: (message: string, variant: 'success' | 'error') => void
  t: (key: string) => string
}

function CalendarSection({
  isExpanded,
  onToggle,
  appointments,
  showCalendarForm,
  selectedSlot,
  selectedAppointment,
  lockDateTime,
  lockedSlotDuration,
  notifyCustomerOnEdit,
  notifyCustomerOnCancel,
  calendarFormRef,
  onSelectSlot,
  onSelectEvent,
  onCalendarFormSuccess,
  onCalendarFormCancel,
  onNotifyEditChange,
  onNotifyCancelChange,
  onDeleteAppointment,
  showToast,
  t,
}: CalendarSectionProps) {
  return (
    <div className="mt-4 sm:mt-6 md:mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-visible">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
      >
        <h2 className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">
          <span>Kalendarz</span>
          <InfoTooltip content={t('onboarding.admin.calendarTooltip')} />
        </h2>
        <ChevronIcon isExpanded={isExpanded} />
      </button>
      {isExpanded && (
        <div className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-4">
          <OnboardingCallout
            storageKey="onboarding.admin.calendar"
            title={t('onboarding.admin.calendarTitle')}
            description={t('onboarding.admin.calendarBody')}
            ctaLabel={t('onboarding.gotIt')}
          />
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {t('home.quickActions')}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {t('home.quickActionsDescription')}
            </p>
          </div>
          <div className="space-y-4 sm:space-y-6">
            <Calendar
              appointments={appointments}
              onSelectSlot={onSelectSlot}
              onSelectEvent={onSelectEvent}
            />
            {showCalendarForm && (
              <div ref={calendarFormRef} className="space-y-4">
                <BookingForm
                  initialDate={selectedSlot?.start}
                  initialTime={selectedSlot?.start?.toTimeString().slice(0, 5)}
                  appointment={selectedAppointment}
                  lockDateTime={lockDateTime}
                  lockedDuration={lockedSlotDuration ?? undefined}
                  requireSmsConfirmation={false}
                  notifyCustomerOnUpdate={notifyCustomerOnEdit}
                  onSuccess={onCalendarFormSuccess}
                  onCancel={onCalendarFormCancel}
                  onToast={showToast}
                />
                {selectedAppointment && (
                  <NotificationOptions
                    notifyOnEdit={notifyCustomerOnEdit}
                    notifyOnCancel={notifyCustomerOnCancel}
                    onEditChange={onNotifyEditChange}
                    onCancelChange={onNotifyCancelChange}
                    t={t}
                  />
                )}
                {selectedAppointment && (
                  <button
                    onClick={() => onDeleteAppointment(selectedAppointment._id)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
                  >
                    {t('appointment.deleteAppointment')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

interface NewAppointmentSectionProps {
  isExpanded: boolean
  onToggle: () => void
  showForm: boolean
  onShowForm: () => void
  onFormSuccess: () => void
  onFormCancel: () => void
  showToast: (message: string, variant: 'success' | 'error') => void
  t: (key: string) => string
}

function NewAppointmentSection({
  isExpanded,
  onToggle,
  showForm,
  onShowForm,
  onFormSuccess,
  onFormCancel,
  showToast,
  t,
}: NewAppointmentSectionProps) {
  return (
    <div className="mt-4 sm:mt-6 md:mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-visible">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
      >
        <h2 className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">
          <span>{t('admin.newAppointment')}</span>
          <InfoTooltip content={t('onboarding.admin.newAppointmentTooltip')} />
        </h2>
        <ChevronIcon isExpanded={isExpanded} />
      </button>
      {isExpanded && (
        <div className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-4">
          <OnboardingCallout
            storageKey="onboarding.admin.newAppointment"
            title={t('onboarding.admin.newAppointmentTitle')}
            description={t('onboarding.admin.newAppointmentBody')}
            ctaLabel={t('onboarding.gotIt')}
          />
          {!showForm ? (
            <button
              onClick={onShowForm}
              className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[44px] text-base"
            >
              {t('home.newAppointment')}
            </button>
          ) : (
            <BookingForm
              onSuccess={onFormSuccess}
              onCancel={onFormCancel}
              onToast={showToast}
              requireSmsConfirmation={false}
            />
          )}
        </div>
      )}
    </div>
  )
}

interface ScheduleSectionProps {
  isExpanded: boolean
  onToggle: () => void
  businessHours: ReturnType<typeof useBusinessHours>['businessHours']
  businessHoursError: string | null
  businessHoursSaving: boolean
  selectedWeekOfMonth: number | undefined
  selectedMonth: number
  selectedYear: number
  weekRanges: ReturnType<typeof getWeekRanges>
  onWeekOfMonthChange: (week: number | undefined) => void
  onMonthChange: (month: number) => void
  onYearChange: (year: number) => void
  onUpdateBusinessHour: ReturnType<typeof useBusinessHours>['updateBusinessHour']
  onSaveBusinessHours: () => void
  onCopyWeek?: (sourceWeek: number, targetWeek: number) => void
  scheduleDate: string
  onScheduleDateChange: (date: string) => void
  scheduleBusinessHours: ReturnType<typeof useSchedule>['businessHours']
  scheduleWarnings: string[]
  scheduleBreaks: ReturnType<typeof useSchedule>['scheduleBreaks']
  isBusinessClosed: boolean
  scheduleError: string | null
  isSaveDisabled: boolean
  breaksSaving: boolean
  onAddBreak: (duration?: number) => void
  onUpdateBreak: (index: number, field: 'startTime' | 'endTime', value: string) => void
  onRemoveBreak: (index: number) => void
  onSaveBreaks: () => void
  t: (key: string) => string
}

function ScheduleSection({
  isExpanded,
  onToggle,
  businessHours,
  businessHoursError,
  businessHoursSaving,
  selectedWeekOfMonth,
  selectedMonth,
  selectedYear,
  weekRanges,
  onWeekOfMonthChange,
  onMonthChange,
  onYearChange,
  onUpdateBusinessHour,
  onSaveBusinessHours,
  onCopyWeek,
  scheduleDate,
  onScheduleDateChange,
  scheduleBusinessHours,
  scheduleWarnings,
  scheduleBreaks,
  isBusinessClosed,
  scheduleError,
  isSaveDisabled,
  breaksSaving,
  onAddBreak,
  onUpdateBreak,
  onRemoveBreak,
  onSaveBreaks,
  t,
}: ScheduleSectionProps) {
  return (
    <div className="mt-4 sm:mt-6 md:mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-visible">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
      >
        <h2 className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">
          <span>Godziny otwarcia i przerwy</span>
          <InfoTooltip content={t('onboarding.admin.scheduleTooltip')} />
        </h2>
        <ChevronIcon isExpanded={isExpanded} />
      </button>
      {isExpanded && (
        <div className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-6 sm:space-y-8">
          <BusinessHoursSection
            title="Wybierz miesiąc"
            weekdayOrder={[...WEEKDAY_ORDER]}
            weekdayLabels={WEEKDAY_LABELS}
            businessHours={businessHours}
            error={businessHoursError}
            saving={businessHoursSaving}
            selectedWeekOfMonth={selectedWeekOfMonth}
            selectedMonth={selectedMonth}
            selectedYear={selectedYear}
            weekRanges={weekRanges}
            onWeekOfMonthChange={onWeekOfMonthChange}
            onMonthChange={onMonthChange}
            onYearChange={onYearChange}
            onUpdate={onUpdateBusinessHour}
            onSave={onSaveBusinessHours}
            onCopyWeek={onCopyWeek}
            formatDateRange={formatDateRange}
            getMonthName={getMonthName}
          />

          <BreaksSection
            title="Przerwy w ciągu dnia"
            scheduleDate={scheduleDate}
            onScheduleDateChange={onScheduleDateChange}
            scheduleBusinessHours={scheduleBusinessHours}
            scheduleWarnings={scheduleWarnings}
            scheduleBreaks={scheduleBreaks}
            isBusinessClosed={isBusinessClosed}
            scheduleError={scheduleError}
            isSaveDisabled={isSaveDisabled}
            saving={breaksSaving}
            onAddBreak={onAddBreak}
            onUpdateBreak={onUpdateBreak}
            onRemoveBreak={onRemoveBreak}
            onSave={onSaveBreaks}
          />
        </div>
      )}
    </div>
  )
}

interface BookingsSectionProps {
  isExpanded: boolean
  onToggle: () => void
  loading: boolean
  sortBy: 'day' | 'week'
  onSortByChange: (sortBy: 'day' | 'week') => void
  groupedAppointments: ReturnType<typeof useAppointments>['groupedAppointments']
  onEditAppointment: (appointment: Appointment) => void
  onDeleteAppointment: (id: string) => void
  t: (key: string) => string
}

function BookingsSection({
  isExpanded,
  onToggle,
  loading,
  sortBy,
  onSortByChange,
  groupedAppointments,
  onEditAppointment,
  onDeleteAppointment,
  t,
}: BookingsSectionProps) {
  return (
    <div className="mt-4 sm:mt-6 md:mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
      >
        <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">
          {t('bookings.title')}
        </h2>
        <ChevronIcon isExpanded={isExpanded} />
      </button>
      {isExpanded && (
        <div className="px-4 sm:px-6 pb-4 sm:pb-6">
          <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <label className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                Sortuj według:
              </label>
              <select
                value={sortBy}
                onChange={(e) => onSortByChange(e.target.value as 'day' | 'week')}
                className="flex-1 sm:flex-none px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[44px]"
              >
                <option value="day">Dzień</option>
                <option value="week">Tydzień</option>
              </select>
            </div>
          </div>
          {loading ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              {t('common.loading')}
            </div>
          ) : groupedAppointments.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              {t('bookings.noAppointments')}
            </div>
          ) : (
            <AppointmentsTable
              groupedAppointments={groupedAppointments}
              onEdit={onEditAppointment}
              onDelete={onDeleteAppointment}
              t={t}
            />
          )}
        </div>
      )}
    </div>
  )
}

// ============= Helper Components =============

function ChevronIcon({ isExpanded }: { isExpanded: boolean }) {
  return (
    <svg
      className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform ${
        isExpanded ? 'rotate-180' : ''
      }`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  )
}

interface NotificationOptionsProps {
  notifyOnEdit: boolean
  notifyOnCancel: boolean
  onEditChange: (value: boolean) => void
  onCancelChange: (value: boolean) => void
  t: (key: string) => string
}

function NotificationOptions({
  notifyOnEdit,
  notifyOnCancel,
  onEditChange,
  onCancelChange,
  t,
}: NotificationOptionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
      <label className="inline-flex items-center gap-2">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          checked={notifyOnEdit}
          onChange={(e) => onEditChange(e.target.checked)}
        />
        <span>{t('appointment.notifyEditSms')}</span>
      </label>
      <label className="inline-flex items-center gap-2">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          checked={notifyOnCancel}
          onChange={(e) => onCancelChange(e.target.checked)}
        />
        <span>{t('appointment.notifyCancelSms')}</span>
      </label>
    </div>
  )
}
