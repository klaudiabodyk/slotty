import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import type { BreakTime, BusinessHour } from './types'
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
import { getServiceName } from '../../data/services'

const AdminDashboard = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([])
  const [businessHoursSaving, setBusinessHoursSaving] = useState(false)
  const [businessHoursError, setBusinessHoursError] = useState<string | null>(null)
  const [employeeId] = useState('default')
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0])
  const [scheduleStart, setScheduleStart] = useState('09:00')
  const [scheduleEnd, setScheduleEnd] = useState('18:00')
  const [scheduleBreaks, setScheduleBreaks] = useState<BreakTime[]>([])
  const [scheduleError, setScheduleError] = useState<string | null>(null)
  const [breaksSaving, setBreaksSaving] = useState(false)
  const [showNewAppointmentForm, setShowNewAppointmentForm] = useState(false)
  const [isNewAppointmentExpanded, setIsNewAppointmentExpanded] = useState(true)
  const [isScheduleExpanded, setIsScheduleExpanded] = useState(true)
  const [isBookingsExpanded, setIsBookingsExpanded] = useState(true)
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(true)
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [appointmentsLoading, setAppointmentsLoading] = useState(false)
  const [bookingsSortBy, setBookingsSortBy] = useState<'day' | 'week'>('day')
  const [selectedWeekOfMonth, setSelectedWeekOfMonth] = useState<number | undefined>(undefined)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [showCalendarForm, setShowCalendarForm] = useState(false)
  const [selectedSlot, setSelectedSlot] = useState<{ start: Date; end: Date } | null>(null)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [lockedSlotDuration, setLockedSlotDuration] = useState<number | null>(null)
  const [lockDateTime, setLockDateTime] = useState(false)
  const [notifyCustomerOnEdit, setNotifyCustomerOnEdit] = useState(true)
  const [notifyCustomerOnCancel, setNotifyCustomerOnCancel] = useState(true)
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' } | null>(null)
  const calendarFormRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('adminToken')
    if (!token) {
      navigate('/admin/login')
      return undefined
    }
    axios.defaults.headers.common.Authorization = `Bearer ${token}`
    return () => {
      delete axios.defaults.headers.common.Authorization
    }
  }, [navigate])

  useEffect(() => {
    fetchBusinessHours()
    fetchAppointments()
  }, [])

  useEffect(() => {
    fetchEmployeeSchedule(scheduleDate)
  }, [scheduleDate, employeeId])

  useEffect(() => {
    const business = getBusinessHoursForDate(scheduleDate)
    if (!business || business.isClosed) return
    setScheduleStart(business.startTime)
    setScheduleEnd(business.endTime)
  }, [scheduleDate, businessHours])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!showCalendarForm) return undefined
    const timer = window.setTimeout(() => {
      calendarFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 0)
    return () => window.clearTimeout(timer)
  }, [showCalendarForm])

  const showToast = (message: string, variant: 'success' | 'error') => {
    setToast({ message, variant })
  }

  const fetchBusinessHours = async () => {
    try {
      const response = await axios.get('/api/business-hours')
      const hours = response.data?.weeklyHours ?? []
      if (hours.length === 0) {
        const defaults: BusinessHour[] = [
          { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 2, startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 3, startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 4, startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 5, startTime: '09:00', endTime: '18:00' },
          { dayOfWeek: 6, startTime: '00:00', endTime: '00:00', isClosed: true },
          { dayOfWeek: 0, startTime: '00:00', endTime: '00:00', isClosed: true },
        ]
        setBusinessHours(defaults)
      } else {
        setBusinessHours(hours)
      }
    } catch (error) {
      console.error('Error fetching business hours:', error)
      setBusinessHoursError('Nie udało się pobrać godzin otwarcia.')
    } finally {
      setLoading(false)
    }
  }

  const fetchEmployeeSchedule = async (date: string) => {
    try {
      setScheduleError(null)
      const response = await axios.get(
        `/api/employees/${employeeId}/schedule?startDate=${date}&endDate=${date}`,
      )
      const entry = response.data?.[0]
      if (!entry) {
        const business = getBusinessHoursForDate(date)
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
    } catch (error) {
      console.error('Error fetching employee schedule:', error)
      setScheduleError('Nie udało się pobrać grafiku pracownika.')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('adminToken')
    navigate('/admin/login')
  }

  const parseDateKey = (dateKey: string) => new Date(`${dateKey}T00:00:00`)
  const toMinutes = (value: string) => {
    const [hh, mm] = value.split(':').map(Number)
    return hh * 60 + mm
  }
  const isRangeValid = (start: string, end: string) => toMinutes(end) > toMinutes(start)
  const getBusinessHoursForDate = (dateKey: string) => {
    const day = parseDateKey(dateKey).getDay()
    const date = parseDateKey(dateKey)
    const weekOfMonth = Math.ceil(date.getDate() / 7)

    // Najpierw szukamy godzin dla konkretnego tygodnia miesiąca
    const weekSpecific = businessHours.find(
      (item) => item.dayOfWeek === day && item.weekOfMonth === weekOfMonth,
    )
    if (weekSpecific) return weekSpecific

    // Jeśli nie ma, używamy domyślnych godzin (bez weekOfMonth)
    return businessHours.find((item) => item.dayOfWeek === day && !item.weekOfMonth) ?? null
  }
  const getDefaultBreakStart = (start: string, end: string, duration: number) => {
    const startMinutes = toMinutes(start)
    const endMinutes = toMinutes(end)
    const preferred = startMinutes + 120
    const fallback = 12 * 60
    const candidate = preferred + duration <= endMinutes ? preferred : fallback
    const candidateEnd = candidate + duration
    if (candidate < startMinutes || candidateEnd > endMinutes) {
      return null
    }
    return `${String(Math.floor(candidate / 60)).padStart(2, '0')}:${String(
      candidate % 60,
    ).padStart(2, '0')}`
  }

  const updateBusinessHour = (
    dayOfWeek: number,
    field: 'startTime' | 'endTime' | 'isClosed' | 'weekOfMonth',
    value: string | boolean | number | undefined,
  ) => {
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
  }

  const handleSaveBusinessHours = async () => {
    setBusinessHoursSaving(true)
    setBusinessHoursError(null)
    try {
      await axios.put('/api/business-hours', { weeklyHours: businessHours })
      showToast(t('toast.businessHoursSaved'), 'success')
    } catch (error) {
      console.error('Error saving business hours:', error)
      setBusinessHoursError('Nie udało się zapisać godzin otwarcia.')
      showToast(t('toast.businessHoursSaveFailed'), 'error')
    } finally {
      setBusinessHoursSaving(false)
    }
  }

  const handleAddBreak = (duration = 30) => {
    const business = getBusinessHoursForDate(scheduleDate)
    if (business?.isClosed) return
    const startBase = business?.startTime ?? scheduleStart
    const endBase = business?.endTime ?? scheduleEnd
    const defaultStart = getDefaultBreakStart(startBase, endBase, duration) ?? '12:00'
    const startMinutes = toMinutes(defaultStart)
    const endMinutes = startMinutes + duration
    const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(
      endMinutes % 60,
    ).padStart(2, '0')}`
    setScheduleBreaks((prev) => [...prev, { startTime: defaultStart, endTime }])
  }

  const handleUpdateBreak = (index: number, field: 'startTime' | 'endTime', value: string) => {
    const next = scheduleBreaks.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item,
    )
    setScheduleBreaks(next)
  }

  const handleRemoveBreak = (index: number) => {
    const next = scheduleBreaks.filter((_, idx) => idx !== index)
    setScheduleBreaks(next)
  }

  const saveSchedule = async () => {
    setScheduleError(null)
    const business = getBusinessHoursForDate(scheduleDate)
    const isClosed = business?.isClosed
    try {
      await axios.put(`/api/employees/${employeeId}/schedule`, {
        date: scheduleDate,
        status: isClosed ? 'off' : 'working',
        startTime: !isClosed ? (business?.startTime ?? scheduleStart) : undefined,
        endTime: !isClosed ? (business?.endTime ?? scheduleEnd) : undefined,
        breaks: !isClosed ? scheduleBreaks : [],
      })
      fetchEmployeeSchedule(scheduleDate)
      showToast(t('toast.scheduleSaved'), 'success')
      return true
    } catch (error: any) {
      if (error?.response?.status === 409 && error.response.data?.conflicts) {
        setScheduleError('Grafik koliduje z istniejącymi wizytami.')
        showToast(t('toast.scheduleSaveConflict'), 'error')
        return false
      }
      console.error('Error saving schedule:', error)
      setScheduleError('Nie udało się zapisać grafiku.')
      showToast(t('toast.scheduleSaveFailed'), 'error')
      return false
    }
  }

  const handleSaveBreaks = async () => {
    setBreaksSaving(true)
    await saveSchedule()
    setBreaksSaving(false)
  }

  const fetchAppointments = async () => {
    try {
      setAppointmentsLoading(true)
      const response = await axios.get('/api/appointments')
      setAppointments(response.data)
    } catch (error) {
      console.error('Error fetching appointments:', error)
    } finally {
      setAppointmentsLoading(false)
    }
  }

  const handleDeleteAppointment = async (id: string) => {
    if (window.confirm(t('appointment.confirmDelete'))) {
      try {
        await axios.delete(`/api/appointments/${id}`, {
          params: { notifyCustomer: notifyCustomerOnCancel },
        })
        fetchAppointments()
        setShowCalendarForm(false)
        setSelectedAppointment(null)
      } catch (error) {
        console.error('Error deleting appointment:', error)
        alert(t('appointment.failedToDelete'))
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

  const handleSelectEvent = (event: any) => {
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

  const scheduleBusinessHours = getBusinessHoursForDate(scheduleDate)
  const scheduleWarnings: string[] = []
  const isBusinessClosed = scheduleBusinessHours?.isClosed ?? false
  if (isBusinessClosed) {
    scheduleWarnings.push('Salon jest zamknięty w tym dniu.')
  } else if (scheduleBusinessHours) {
    scheduleBreaks.forEach((pause, index) => {
      if (!isRangeValid(pause.startTime, pause.endTime)) {
        scheduleWarnings.push(`Przerwa ${index + 1} ma nieprawidłowy zakres.`)
      }
      if (
        toMinutes(pause.startTime) < toMinutes(scheduleBusinessHours.startTime) ||
        toMinutes(pause.endTime) > toMinutes(scheduleBusinessHours.endTime)
      ) {
        scheduleWarnings.push(`Przerwa ${index + 1} wychodzi poza godziny otwarcia.`)
      }
    })
  }
  const isScheduleSaveDisabled = scheduleWarnings.length > 0

  const weekdayLabels: Record<number, string> = {
    0: 'Niedziela',
    1: 'Poniedziałek',
    2: 'Wtorek',
    3: 'Środa',
    4: 'Czwartek',
    5: 'Piątek',
    6: 'Sobota',
  }
  const weekdayOrder = [1, 2, 3, 4, 5, 6, 0]

  const getWeekRanges = (year: number, month: number) => {
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const weeks: Array<{ week: number; start: Date; end: Date }> = []
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    let currentWeek = 1
    let startDay = 1

    while (startDay <= daysInMonth) {
      const endDay = Math.min(startDay + 6, daysInMonth)
      const weekEnd = new Date(year, month, endDay)
      weekEnd.setHours(23, 59, 59, 999)

      // Dodaj tylko tygodnie, które są w przyszłości lub aktualne (koniec tygodnia jest dzisiaj lub później)
      if (weekEnd >= today) {
        weeks.push({
          week: currentWeek,
          start: new Date(year, month, startDay),
          end: new Date(year, month, endDay),
        })
      }

      startDay = endDay + 1
      currentWeek++
    }

    return weeks
  }

  const formatDateRange = (start: Date, end: Date) => {
    const monthNames = [
      'stycznia',
      'lutego',
      'marca',
      'kwietnia',
      'maja',
      'czerwca',
      'lipca',
      'sierpnia',
      'września',
      'października',
      'listopada',
      'grudnia',
    ]

    const startDay = start.getDate()
    const endDay = end.getDate()
    const startMonth = monthNames[start.getMonth()]
    const endMonth = monthNames[end.getMonth()]

    if (start.getMonth() === end.getMonth()) {
      if (startDay === endDay) {
        return `${startDay} ${startMonth}`
      }
      return `${startDay} ${startMonth} - ${endDay} ${endMonth}`
    } else {
      return `${startDay} ${startMonth} - ${endDay} ${endMonth}`
    }
  }

  const getMonthName = (month: number) => {
    const monthNames = [
      'Styczeń',
      'Luty',
      'Marzec',
      'Kwiecień',
      'Maj',
      'Czerwiec',
      'Lipiec',
      'Sierpień',
      'Wrzesień',
      'Październik',
      'Listopad',
      'Grudzień',
    ]
    return monthNames[month]
  }

  const weekRanges = getWeekRanges(selectedYear, selectedMonth)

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

  const getWeekKey = (date: Date) => {
    const d = new Date(date)
    d.setHours(0, 0, 0, 0)
    const day = d.getDay()
    const diff = d.getDate() - day + (day === 0 ? -6 : 1) // adjust to Monday
    const monday = new Date(d.setDate(diff))
    return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`
  }

  const getDayKey = (date: Date) => {
    const d = new Date(date)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }

  const groupAppointments = (appointments: Appointment[]) => {
    const booked = appointments.filter((apt) => apt.status === 'booked' || apt.status === 'pending')

    if (bookingsSortBy === 'day') {
      const grouped = new Map<string, Appointment[]>()
      booked.forEach((apt) => {
        const key = getDayKey(new Date(apt.date))
        if (!grouped.has(key)) {
          grouped.set(key, [])
        }
        grouped.get(key)!.push(apt)
      })
      return Array.from(grouped.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, apts]) => {
          const date = new Date(key)
          const weekdayNames = [
            'Niedziela',
            'Poniedziałek',
            'Wtorek',
            'Środa',
            'Czwartek',
            'Piątek',
            'Sobota',
          ]
          const monthNames = [
            'stycznia',
            'lutego',
            'marca',
            'kwietnia',
            'maja',
            'czerwca',
            'lipca',
            'sierpnia',
            'września',
            'października',
            'listopada',
            'grudnia',
          ]
          const weekday = weekdayNames[date.getDay()]
          const day = date.getDate()
          const month = monthNames[date.getMonth()]
          const year = date.getFullYear()
          return {
            key,
            label: `${weekday}, ${day} ${month} ${year}`,
            appointments: apts.sort(
              (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
            ),
          }
        })
    } else {
      const grouped = new Map<string, Appointment[]>()
      booked.forEach((apt) => {
        const key = getWeekKey(new Date(apt.date))
        if (!grouped.has(key)) {
          grouped.set(key, [])
        }
        grouped.get(key)!.push(apt)
      })
      return Array.from(grouped.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, apts]) => {
          const weekStart = new Date(key)
          const weekEnd = new Date(weekStart)
          weekEnd.setDate(weekEnd.getDate() + 6)
          const monthNames = [
            'stycznia',
            'lutego',
            'marca',
            'kwietnia',
            'maja',
            'czerwca',
            'lipca',
            'sierpnia',
            'września',
            'października',
            'listopada',
            'grudnia',
          ]
          const startDay = weekStart.getDate()
          const startMonth = monthNames[weekStart.getMonth()]
          const endDay = weekEnd.getDate()
          const endMonth = monthNames[weekEnd.getMonth()]
          const year = weekEnd.getFullYear()

          let label = ''
          if (weekStart.getMonth() === weekEnd.getMonth()) {
            label = `${startDay}-${endDay} ${startMonth} ${year}`
          } else {
            label = `${startDay} ${startMonth} - ${endDay} ${endMonth} ${year}`
          }

          return {
            key,
            label,
            appointments: apts.sort(
              (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
            ),
          }
        })
    }
  }

  const groupedAppointments = groupAppointments(appointments)

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-xl text-gray-600 dark:text-gray-400">{t('common.loading')}</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {toast && (
        <Toast message={toast.message} variant={toast.variant} onClose={() => setToast(null)} />
      )}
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

        {/* Sekcja 1: Kalendarz */}
        <div className="mt-4 sm:mt-6 md:mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-visible">
          <button
            onClick={() => setIsCalendarExpanded(!isCalendarExpanded)}
            className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
          >
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">
              <span>Kalendarz</span>
              <InfoTooltip content={t('onboarding.admin.calendarTooltip')} />
            </h2>
            <svg
              className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform ${
                isCalendarExpanded ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
          {isCalendarExpanded && (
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
                <div>
                  <Calendar
                    appointments={appointments}
                    onSelectSlot={handleSelectSlot}
                    onSelectEvent={handleSelectEvent}
                  />
                </div>
                {showCalendarForm ? (
                  <div ref={calendarFormRef} className="space-y-4">
                    <BookingForm
                      initialDate={selectedSlot?.start}
                      initialTime={selectedSlot?.start.toTimeString().slice(0, 5)}
                      appointment={selectedAppointment}
                      lockDateTime={lockDateTime}
                      lockedDuration={lockedSlotDuration ?? undefined}
                      requireSmsConfirmation={false}
                      notifyCustomerOnUpdate={notifyCustomerOnEdit}
                      onSuccess={handleCalendarFormSuccess}
                      onCancel={() => {
                        setShowCalendarForm(false)
                        setSelectedSlot(null)
                        setSelectedAppointment(null)
                        setLockedSlotDuration(null)
                        setLockDateTime(false)
                      }}
                      onToast={(message, variant) => showToast(message, variant)}
                    />
                    {selectedAppointment && (
                      <div className="flex flex-wrap items-center gap-3 rounded-md border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                        <label className="inline-flex items-center gap-2">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            checked={notifyCustomerOnEdit}
                            onChange={(event) => setNotifyCustomerOnEdit(event.target.checked)}
                          />
                          <span>{t('appointment.notifyEditSms')}</span>
                        </label>
                        <label className="inline-flex items-center gap-2">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            checked={notifyCustomerOnCancel}
                            onChange={(event) => setNotifyCustomerOnCancel(event.target.checked)}
                          />
                          <span>{t('appointment.notifyCancelSms')}</span>
                        </label>
                      </div>
                    )}
                    {selectedAppointment && (
                      <button
                        onClick={() => handleDeleteAppointment(selectedAppointment._id)}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
                      >
                        {t('appointment.deleteAppointment')}
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>

        {/* Sekcja 2: Nowa rezerwacja */}
        <div className="mt-4 sm:mt-6 md:mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-visible">
          <button
            onClick={() => setIsNewAppointmentExpanded(!isNewAppointmentExpanded)}
            className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
          >
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">
              <span>{t('admin.newAppointment')}</span>
              <InfoTooltip content={t('onboarding.admin.newAppointmentTooltip')} />
            </h2>
            <svg
              className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform ${
                isNewAppointmentExpanded ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
          {isNewAppointmentExpanded && (
            <div className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-4">
              <OnboardingCallout
                storageKey="onboarding.admin.newAppointment"
                title={t('onboarding.admin.newAppointmentTitle')}
                description={t('onboarding.admin.newAppointmentBody')}
                ctaLabel={t('onboarding.gotIt')}
              />
              {!showNewAppointmentForm ? (
                <button
                  onClick={() => setShowNewAppointmentForm(true)}
                  className="w-full px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[44px] text-base"
                >
                  {t('home.newAppointment')}
                </button>
              ) : (
                <BookingForm
                  onSuccess={() => {
                    setShowNewAppointmentForm(false)
                    fetchAppointments()
                  }}
                  onCancel={() => setShowNewAppointmentForm(false)}
                  onToast={(message, variant) => showToast(message, variant)}
                  requireSmsConfirmation={false}
                />
              )}
            </div>
          )}
        </div>

        {/* Sekcja 3: Godziny otwarcia i przerwy */}
        <div className="mt-4 sm:mt-6 md:mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-visible">
          <button
            onClick={() => setIsScheduleExpanded(!isScheduleExpanded)}
            className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
          >
            <h2 className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">
              <span>Godziny otwarcia i przerwy</span>
              <InfoTooltip content={t('onboarding.admin.scheduleTooltip')} />
            </h2>
            <svg
              className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform ${
                isScheduleExpanded ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
          {isScheduleExpanded && (
            <div className="px-4 sm:px-6 pb-4 sm:pb-6 space-y-6 sm:space-y-8">
              <BusinessHoursSection
                title="Wybierz miesiąc"
                weekdayOrder={weekdayOrder}
                weekdayLabels={weekdayLabels}
                businessHours={businessHours}
                error={businessHoursError}
                saving={businessHoursSaving}
                selectedWeekOfMonth={selectedWeekOfMonth}
                selectedMonth={selectedMonth}
                selectedYear={selectedYear}
                weekRanges={weekRanges}
                onWeekOfMonthChange={setSelectedWeekOfMonth}
                onMonthChange={setSelectedMonth}
                onYearChange={setSelectedYear}
                onUpdate={updateBusinessHour}
                onSave={handleSaveBusinessHours}
                formatDateRange={formatDateRange}
                getMonthName={getMonthName}
              />

              <BreaksSection
                title="Przerwy w ciągu dnia"
                scheduleDate={scheduleDate}
                onScheduleDateChange={setScheduleDate}
                scheduleBusinessHours={scheduleBusinessHours}
                scheduleWarnings={scheduleWarnings}
                scheduleBreaks={scheduleBreaks}
                isBusinessClosed={isBusinessClosed}
                scheduleError={scheduleError}
                isSaveDisabled={isScheduleSaveDisabled}
                saving={breaksSaving}
                onAddBreak={handleAddBreak}
                onUpdateBreak={handleUpdateBreak}
                onRemoveBreak={handleRemoveBreak}
                onSave={handleSaveBreaks}
              />
            </div>
          )}
        </div>

        {/* Sekcja 4: Wszystkie rezerwacje */}
        <div className="mt-4 sm:mt-6 md:mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
          <button
            onClick={() => setIsBookingsExpanded(!isBookingsExpanded)}
            className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
          >
            <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">
              {t('bookings.title')}
            </h2>
            <svg
              className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform ${
                isBookingsExpanded ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>
          {isBookingsExpanded && (
            <div className="px-4 sm:px-6 pb-4 sm:pb-6">
              <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <label className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    Sortuj według:
                  </label>
                  <select
                    value={bookingsSortBy}
                    onChange={(e) => setBookingsSortBy(e.target.value as 'day' | 'week')}
                    className="flex-1 sm:flex-none px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[44px]"
                  >
                    <option value="day">Dzień</option>
                    <option value="week">Tydzień</option>
                  </select>
                </div>
              </div>
              {appointmentsLoading ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  {t('common.loading')}
                </div>
              ) : groupedAppointments.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  {t('bookings.noAppointments')}
                </div>
              ) : (
                <div className="space-y-6">
                  {groupedAppointments.map((group) => (
                    <div key={group.key}>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
                        {group.label}
                      </h3>
                      <div className="overflow-x-auto table-responsive">
                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                          <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                              <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                {t('bookings.service')}
                              </th>
                              <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                {t('bookings.duration')}
                              </th>
                              <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                {t('bookings.date')}
                              </th>
                              <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                {t('bookings.time')}
                              </th>
                              <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                {t('bookings.email')}
                              </th>
                              <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                {t('common.actions')}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {group.appointments.map((apt) => (
                              <tr key={apt._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                <td
                                  data-label={t('bookings.service')}
                                  className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
                                >
                                  {getServiceName(apt.service)}
                                  {apt.status === 'pending' ? ` (${t('bookings.pending')})` : ''}
                                </td>
                                <td
                                  data-label={t('bookings.duration')}
                                  className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
                                >
                                  {apt.duration} {t('form.minutes')}
                                </td>
                                <td
                                  data-label={t('bookings.date')}
                                  className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
                                >
                                  {new Date(apt.date).toLocaleDateString()}
                                </td>
                                <td
                                  data-label={t('bookings.time')}
                                  className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
                                >
                                  {new Date(apt.date).toLocaleTimeString('pl-PL', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </td>
                                <td
                                  data-label={t('bookings.email')}
                                  className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 break-words"
                                >
                                  {apt.customerEmail}
                                </td>
                                <td
                                  data-label={t('common.actions')}
                                  className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm"
                                >
                                  <div className="flex items-center gap-2">
                                    <button
                                      onClick={() => handleEditAppointment(apt)}
                                      aria-label={t('common.edit')}
                                      className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-200 min-h-[44px] min-w-[44px] px-2 inline-flex items-center justify-center"
                                    >
                                      <span className="sr-only">{t('common.edit')}</span>
                                      <svg
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          d="M16.862 3.487a2.25 2.25 0 013.182 3.182L8.25 18.463 4 19.5l1.037-4.25L16.862 3.487z"
                                        />
                                      </svg>
                                    </button>
                                    <button
                                      onClick={() => handleDeleteAppointment(apt._id)}
                                      aria-label={t('common.delete')}
                                      className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 min-h-[44px] min-w-[44px] px-2 inline-flex items-center justify-center"
                                    >
                                      <span className="sr-only">{t('common.delete')}</span>
                                      <svg
                                        aria-hidden="true"
                                        className="h-4 w-4"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={2}
                                      >
                                        <path
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m4-3h6m-6 0a1 1 0 00-1 1v1h8V5a1 1 0 00-1-1m-6 0h6"
                                        />
                                      </svg>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
