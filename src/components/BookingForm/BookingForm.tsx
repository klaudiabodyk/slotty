import { useState, useEffect, useMemo, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import { appointmentSchema } from '../../schemas/appointment'
import { ZodError } from 'zod'
import type { Appointment } from '../../types'
import { SERVICES, getServiceByValue } from '../../data/services'
import FormHeader from './components/FormHeader/FormHeader'
import FormError from './components/FormError/FormError'
import ServiceField from './components/ServiceField/ServiceField'
import DurationField from './components/DurationField/DurationField'
import DateField from './components/DateField/DateField'
import TimeField from './components/TimeField/TimeField'
import EmailField from './components/EmailField/EmailField'
import PhoneField from './components/PhoneField/PhoneField'
import NameField from './components/NameField/NameField'
import NotesField from './components/NotesField/NotesField'
import FormActions from './components/FormActions/FormActions'
import OnboardingCallout from '../OnboardingCallout/OnboardingCallout'
import Toast from '../Toast/Toast'

interface BookingFormProps {
  initialDate?: Date
  initialTime?: string
  appointment?: Appointment | null
  lockDateTime?: boolean
  lockedDuration?: number
  requireSmsConfirmation?: boolean
  notifyCustomerOnUpdate?: boolean
  onSuccess?: () => void
  onCancel?: () => void
  onToast?: (message: string, variant: 'success' | 'error') => void
}

export default function BookingForm({
  initialDate,
  initialTime,
  appointment,
  lockDateTime,
  lockedDuration,
  requireSmsConfirmation = false,
  notifyCustomerOnUpdate = false,
  onSuccess,
  onCancel,
  onToast,
}: BookingFormProps) {
  const { t } = useTranslation()
  const initialServiceId = getServiceByValue(appointment?.service)?.id ?? SERVICES[0].id
  const initialPhoneNumber = useMemo(() => {
    const raw = appointment?.phoneNumber ?? ''
    const sanitized = raw.replace(/\s+/g, '')
    if (sanitized.startsWith('+48')) return sanitized.slice(3)
    if (sanitized.startsWith('0048')) return sanitized.slice(4)
    return sanitized
  }, [appointment?.phoneNumber])
  const [serviceId, setServiceId] = useState(initialServiceId)
  const [date, setDate] = useState(
    initialDate
      ? initialDate.toISOString().split('T')[0]
      : appointment
        ? new Date(appointment.date).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0],
  )
  const [time, setTime] = useState(
    initialTime || (appointment ? new Date(appointment.date).toTimeString().slice(0, 5) : '09:00'),
  )
  const [firstName, setFirstName] = useState(appointment?.firstName || '')
  const [lastName, setLastName] = useState(appointment?.lastName || '')
  const [customerEmail, setCustomerEmail] = useState(appointment?.customerEmail || '')
  const [phoneNumber, setPhoneNumber] = useState(initialPhoneNumber)
  const [notes, setNotes] = useState(appointment?.notes || '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [availableTimes, setAvailableTimes] = useState<string[]>([])
  const [availabilityError, setAvailabilityError] = useState<string | null>(null)
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' } | null>(null)
  const [isDateTouched, setIsDateTouched] = useState(false)
  const [smsConfirmation, setSmsConfirmation] = useState<{
    appointmentId: string
    expiresAt?: string
  } | null>(null)
  const [smsCode, setSmsCode] = useState('')
  const [smsError, setSmsError] = useState<string | null>(null)
  const [smsConfirming, setSmsConfirming] = useState(false)

  const isDurationLocked = typeof lockedDuration === 'number'
  const shouldRequestSmsConfirmation = Boolean(requireSmsConfirmation) && !appointment
  const isAwaitingSmsConfirmation = Boolean(smsConfirmation)
  const isTimeSelectionDisabled =
    Boolean(lockDateTime) || (!appointment && availableTimes.length === 0)

  const availableServices = useMemo(() => {
    if (!isDurationLocked) return SERVICES
    return SERVICES.filter((service) => service.duration === lockedDuration)
  }, [isDurationLocked, lockedDuration])

  const selectedService = useMemo(
    () => SERVICES.find((service) => service.id === serviceId) ?? null,
    [serviceId],
  )

  const formatDateKey = (value: Date) => value.toISOString().split('T')[0]

  const formatTimeLocal = (value: Date) => {
    const pad = (num: number) => num.toString().padStart(2, '0')
    return `${pad(value.getHours())}:${pad(value.getMinutes())}`
  }

  useEffect(() => {
    if (isDateTouched || initialDate || appointment || lockDateTime || !selectedService) return
    const startDate = formatDateKey(new Date())
    const endDate = new Date()
    endDate.setDate(endDate.getDate() + 30)
    const endDateKey = formatDateKey(endDate)
    let isCancelled = false

    const fetchFirstAvailableDate = async () => {
      try {
        const response = await axios.get('/api/availability', {
          params: {
            serviceId: selectedService.id,
            startDate,
            endDate: endDateKey,
          },
        })
        const slots = response.data ?? []
        if (slots.length === 0 || isCancelled) return
        const firstSlotDate = formatDateKey(new Date(slots[0].start))
        setDate(firstSlotDate)
      } catch (err) {
        console.error('Error fetching availability range:', err)
      }
    }

    fetchFirstAvailableDate()
    return () => {
      isCancelled = true
    }
  }, [isDateTouched, initialDate, appointment, lockDateTime, selectedService?.id])

  useEffect(() => {
    const fetchAvailability = async () => {
      if (!selectedService || lockDateTime || appointment) return
      try {
        setAvailabilityError(null)
        const response = await axios.get('/api/availability', {
          params: {
            serviceId: selectedService.id,
            date,
          },
        })
        const times = (response.data ?? []).map((slot: { start: string }) =>
          formatTimeLocal(new Date(slot.start)),
        )
        setAvailableTimes(times)
        if (times.length === 0) {
          setAvailabilityError(t('form.noAvailableTimes'))
          return
        }
        if (!times.includes(time)) {
          setTime(times[0])
        }
      } catch (err) {
        console.error('Error fetching availability:', err)
        setAvailabilityError(t('form.failedToSave'))
      }
    }
    fetchAvailability()
  }, [selectedService, date, lockDateTime, appointment, time, t])

  useEffect(() => {
    if (lockDateTime || appointment) {
      setAvailableTimes([])
      setAvailabilityError(null)
    }
  }, [lockDateTime, appointment])

  useEffect(() => {
    if (availableServices.length === 0) return
    if (!availableServices.find((service) => service.id === serviceId)) {
      setServiceId(availableServices[0].id)
    }
  }, [availableServices, serviceId])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = (message: string, variant: 'success' | 'error') => {
    if (onToast) {
      onToast(message, variant)
      return
    }
    setToast({ message, variant })
  }

  const translateZodMessage = (message: string) => {
    if (message === 'Phone number is required') {
      return t('form.phoneNumberRequired')
    }
    if (message === 'Invalid email address') {
      return t('form.invalidEmail')
    }
    if (message === 'First name is required') {
      return t('form.firstNameRequired')
    }
    if (message === 'Last name is required') {
      return t('form.lastNameRequired')
    }
    if (message === 'Invalid service.') {
      return t('form.invalidService')
    }
    if (message === 'Duration must be a positive number (minutes)') {
      return t('form.invalidDuration')
    }
    if (message === 'Duration does not match selected service') {
      return t('form.durationMismatch')
    }
    return message
  }

  const handleConfirmSms = async () => {
    if (!smsConfirmation) return
    const trimmedCode = smsCode.trim()
    if (!trimmedCode) {
      setSmsError(t('form.smsCodeRequired'))
      return
    }
    setSmsConfirming(true)
    setSmsError(null)
    try {
      await axios.post(`/api/appointments/${smsConfirmation.appointmentId}/confirm-sms`, {
        code: trimmedCode,
      })
      setSmsConfirmation(null)
      setSmsCode('')
      showToast(t('toast.smsConfirmed'), 'success')
      onSuccess?.()
    } catch (err: any) {
      const responseStatus = err?.response?.status
      const responseError = err?.response?.data?.error
      let message = t('form.smsCodeFailed')
      if (responseStatus === 400 && responseError === 'Invalid confirmation code') {
        message = t('form.smsCodeInvalid')
      } else if (responseStatus === 410 || responseError === 'Confirmation code expired') {
        message = t('form.smsCodeExpired')
      }
      setSmsError(message)
      showToast(message, 'error')
    } finally {
      setSmsConfirming(false)
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    // Prevent form submission when awaiting SMS confirmation
    if (isAwaitingSmsConfirmation) {
      return
    }

    setError(null)
    setFieldErrors({})
    setLoading(true)

    try {
      const dateTime = new Date(`${date}T${time}:00`)
      if (!selectedService) {
        setError(t('form.failedToSave'))
        return
      }

      const normalizedPhoneNumber = `+48${phoneNumber.replace(/\D/g, '')}`
      const appointmentData = {
        service: selectedService.id,
        duration: selectedService.duration,
        date: dateTime,
        firstName,
        lastName,
        customerEmail,
        phoneNumber: normalizedPhoneNumber,
        ...(notes.trim() && { notes: notes.trim() }),
        ...(shouldRequestSmsConfirmation && { requireSmsConfirmation: true }),
      }
      const requestData = {
        ...appointmentData,
        ...(appointment && notifyCustomerOnUpdate && { notifyCustomer: true }),
      }

      appointmentSchema.parse(appointmentData)

      if (appointment) {
        await axios.put(`/api/appointments/${appointment._id}`, requestData)
      } else {
        const response = await axios.post('/api/appointments', appointmentData)
        if (response.data?.confirmationRequired) {
          setSmsConfirmation({
            appointmentId: response.data.appointmentId,
            expiresAt: response.data.expiresAt,
          })
          setSmsCode('')
          setSmsError(null)
          showToast(t('toast.smsCodeSent'), 'success')
          return
        }
      }

      showToast(t('toast.appointmentSaved'), 'success')
      onSuccess?.()
    } catch (err: any) {
      if (err instanceof ZodError) {
        const issues = err.issues ?? (err as any).errors
        if (Array.isArray(issues)) {
          const errors: Record<string, string> = {}
          issues.forEach((errorEntry) => {
            if (errorEntry.path?.[0]) {
              errors[errorEntry.path[0].toString()] = translateZodMessage(errorEntry.message)
            }
          })
          setFieldErrors(errors)
          return
        }
      }
      {
        const responseStatus = err?.response?.status
        const responseError = err?.response?.data?.error
        let message = responseError || t('form.failedToSave')

        if (responseStatus === 409) {
          if (responseError === 'Requested time is outside availability') {
            message = t('form.outsideAvailability')
          } else if (responseError === 'Time slot overlaps with existing appointment') {
            message = t('form.overlappingAppointment')
          } else if (responseError === 'Slot already booked') {
            message = t('form.slotAlreadyBooked')
          } else {
            message = t('form.timeConflict')
          }
          console.warn('Appointment conflict:', responseError)
        } else if (responseStatus === 429 && responseError === 'Daily phone limit reached') {
          message = t('form.dailyPhoneLimit')
        }

        setError(message)
        showToast(message, 'error')
      }
    } finally {
      setLoading(false)
    }
  }

  const noServicesMessage =
    typeof lockedDuration === 'number'
      ? `Brak usług o czasie trwania ${lockedDuration} ${t('form.minutes')}.`
      : undefined

  return (
    <>
      {toast && (
        <Toast message={toast.message} variant={toast.variant} onClose={() => setToast(null)} />
      )}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6 space-y-4"
      >
        <FormHeader title={appointment ? t('form.editAppointment') : t('form.newAppointment')} />
        <OnboardingCallout
          storageKey="onboarding.bookingForm"
          title={t('onboarding.form.title')}
          description={t('onboarding.form.body')}
          ctaLabel={t('onboarding.gotIt')}
        />
        <FormError message={error} />
        {smsConfirmation && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">
            <h3 className="text-sm font-semibold">{t('form.smsConfirmationTitle')}</h3>
            <p className="mt-1 text-sm">{t('form.smsConfirmationMessage')}</p>
            <div className="mt-3 space-y-2">
              <label className="block text-sm font-medium text-amber-900">
                {t('form.smsCodeLabel')}
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={smsCode}
                onChange={(event) => setSmsCode(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    event.stopPropagation()
                    if (!smsConfirming && smsCode.trim()) {
                      handleConfirmSms()
                    }
                  }
                }}
                placeholder={t('form.smsCodePlaceholder')}
                className="w-full px-3 py-2 border border-amber-200 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[44px] text-base"
              />
            </div>
            {smsError && <p className="mt-2 text-sm text-red-600">{smsError}</p>}
            <button
              type="button"
              onClick={handleConfirmSms}
              disabled={smsConfirming || !smsCode.trim()}
              className="mt-3 w-full bg-amber-600 hover:bg-amber-700 text-white font-medium py-2 px-4 rounded-md transition-colors disabled:opacity-60 disabled:cursor-not-allowed min-h-[44px] text-base"
            >
              {smsConfirming ? t('form.smsConfirming') : t('form.smsConfirmButton')}
            </button>
          </div>
        )}

        <ServiceField
          label={t('form.service')}
          tooltip={t('onboarding.form.serviceTooltip')}
          serviceId={serviceId}
          services={availableServices}
          onChange={setServiceId}
          error={fieldErrors.service}
          minutesLabel={t('form.minutes')}
          isDurationLocked={isDurationLocked}
          noServicesMessage={noServicesMessage}
        />

        <DurationField
          label={t('form.duration')}
          value={selectedService ? `${selectedService.duration} ${t('form.minutes')}` : ''}
          error={fieldErrors.duration}
        />

        <DateField
          label={t('form.date')}
          tooltip={t('onboarding.form.dateTooltip')}
          value={date}
          min={new Date().toISOString().split('T')[0]}
          disabled={!!lockDateTime}
          error={fieldErrors.date}
          onChange={(value) => {
            setIsDateTouched(true)
            setDate(value)
          }}
        />

        <TimeField
          label={t('form.time')}
          tooltip={t('onboarding.form.timeTooltip')}
          value={time}
          onChange={setTime}
          disabled={isTimeSelectionDisabled}
          availableTimes={availableTimes}
          availabilityError={availabilityError}
          useSelect={availableTimes.length > 0 && !lockDateTime && !appointment}
        />

        <NameField
          label={t('form.firstName')}
          value={firstName}
          onChange={setFirstName}
          placeholder={t('form.firstNamePlaceholder')}
          error={fieldErrors.firstName}
        />

        <NameField
          label={t('form.lastName')}
          value={lastName}
          onChange={setLastName}
          placeholder={t('form.lastNamePlaceholder')}
          error={fieldErrors.lastName}
        />

        <EmailField
          label={t('form.customerEmail')}
          value={customerEmail}
          onChange={setCustomerEmail}
          placeholder="email@example.com"
          error={fieldErrors.customerEmail}
        />

        <PhoneField
          label={t('form.phoneNumber')}
          value={phoneNumber}
          onChange={setPhoneNumber}
          placeholder={t('form.phoneNumberPlaceholder')}
          error={fieldErrors.phoneNumber}
        />

        <NotesField
          label={t('form.notes')}
          tooltip={t('onboarding.form.notesTooltip')}
          value={notes}
          onChange={setNotes}
          placeholder={t('form.notesPlaceholder')}
          error={fieldErrors.notes}
        />

        <FormActions
          isSubmitting={loading}
          isSubmitDisabled={loading || availableServices.length === 0 || isAwaitingSmsConfirmation}
          submitLabel={appointment ? t('common.update') : t('form.bookAppointment')}
          savingLabel={t('common.saving')}
          cancelLabel={t('common.cancel')}
          onCancel={onCancel}
        />
      </form>
    </>
  )
}
