import { useState, FormEvent, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { appointmentSchema } from '../../schemas/appointment';
import { ZodError } from 'zod';
import type { Appointment } from '../../types';
import { SERVICES, getServiceByValue } from '../../data/services';
import FormHeader from './components/FormHeader/FormHeader';
import FormError from './components/FormError/FormError';
import ServiceField from './components/ServiceField/ServiceField';
import DurationField from './components/DurationField/DurationField';
import DateField from './components/DateField/DateField';
import TimeField from './components/TimeField/TimeField';
import EmailField from './components/EmailField/EmailField';
import FormActions from './components/FormActions/FormActions';

interface BookingFormProps {
  initialDate?: Date;
  initialTime?: string;
  appointment?: Appointment | null;
  lockDateTime?: boolean;
  lockedDuration?: number;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function BookingForm({
  initialDate,
  initialTime,
  appointment,
  lockDateTime,
  lockedDuration,
  onSuccess,
  onCancel,
}: BookingFormProps) {
  const { t } = useTranslation();
  const initialServiceId = getServiceByValue(appointment?.service)?.id ?? SERVICES[0].id;
  const [serviceId, setServiceId] = useState(initialServiceId);
  const [date, setDate] = useState(
    initialDate
      ? initialDate.toISOString().split('T')[0]
      : appointment
      ? new Date(appointment.date).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0]
  );
  const [time, setTime] = useState(
    initialTime || (appointment ? new Date(appointment.date).toTimeString().slice(0, 5) : '09:00')
  );
  const [customerEmail, setCustomerEmail] = useState(appointment?.customerEmail || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  const isDurationLocked = typeof lockedDuration === 'number';

  const availableServices = useMemo(() => {
    if (!isDurationLocked) return SERVICES;
    return SERVICES.filter((service) => service.duration === lockedDuration);
  }, [isDurationLocked, lockedDuration]);

  const selectedService = useMemo(
    () => SERVICES.find((service) => service.id === serviceId) ?? null,
    [serviceId]
  );

  const formatTimeLocal = (value: Date) => {
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `${pad(value.getHours())}:${pad(value.getMinutes())}`;
  };

  useEffect(() => {
    const fetchAvailability = async () => {
      if (!selectedService || lockDateTime || appointment) return;
      try {
        setAvailabilityError(null);
        const response = await axios.get('/api/availability', {
          params: {
            serviceId: selectedService.id,
            date,
          },
        });
        const times = (response.data ?? []).map((slot: { start: string }) =>
          formatTimeLocal(new Date(slot.start))
        );
        setAvailableTimes(times);
        if (times.length > 0 && !times.includes(time)) {
          setTime(times[0]);
        }
      } catch (err) {
        console.error('Error fetching availability:', err);
        setAvailabilityError(t('form.failedToSave'));
      }
    };
    fetchAvailability();
  }, [selectedService, date, lockDateTime, appointment, time, t]);

  useEffect(() => {
    if (lockDateTime || appointment) {
      setAvailableTimes([]);
      setAvailabilityError(null);
    }
  }, [lockDateTime, appointment]);

  useEffect(() => {
    if (availableServices.length === 0) return;
    if (!availableServices.find((service) => service.id === serviceId)) {
      setServiceId(availableServices[0].id);
    }
  }, [availableServices, serviceId]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);

    try {
      const dateTime = new Date(`${date}T${time}:00`);
      if (!selectedService) {
        setError(t('form.failedToSave'));
        return;
      }

      const appointmentData = {
        service: selectedService.id,
        duration: selectedService.duration,
        date: dateTime,
        customerEmail,
      };

      appointmentSchema.parse(appointmentData);

      if (appointment) {
        await axios.put(`/api/appointments/${appointment._id}`, appointmentData);
      } else {
        await axios.post('/api/appointments', appointmentData);
      }

      onSuccess?.();
    } catch (err: any) {
      if (err instanceof ZodError) {
        const errors: Record<string, string> = {};
        err.errors.forEach((errorEntry) => {
          if (errorEntry.path[0]) {
            errors[errorEntry.path[0].toString()] = errorEntry.message;
          }
        });
        setFieldErrors(errors);
      } else {
        setError(err.response?.data?.error || t('form.failedToSave'));
      }
    } finally {
      setLoading(false);
    }
  };

  const noServicesMessage =
    typeof lockedDuration === 'number'
      ? `Brak usług o czasie trwania ${lockedDuration} ${t('form.minutes')}.`
      : undefined;

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 space-y-4"
    >
      <FormHeader
        title={appointment ? t('form.editAppointment') : t('form.newAppointment')}
      />
      <FormError message={error} />

      <ServiceField
        label={t('form.service')}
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
        value={date}
        min={new Date().toISOString().split('T')[0]}
        disabled={!!lockDateTime}
        error={fieldErrors.date}
        onChange={setDate}
      />

      <TimeField
        label={t('form.time')}
        value={time}
        onChange={setTime}
        disabled={!!lockDateTime}
        availableTimes={availableTimes}
        availabilityError={availabilityError}
        useSelect={availableTimes.length > 0 && !lockDateTime && !appointment}
      />

      <EmailField
        label={t('form.customerEmail')}
        value={customerEmail}
        onChange={setCustomerEmail}
        placeholder="email@example.com"
        error={fieldErrors.customerEmail}
      />

      <FormActions
        isSubmitting={loading}
        isSubmitDisabled={loading || availableServices.length === 0}
        submitLabel={appointment ? t('common.update') : t('form.bookAppointment')}
        savingLabel={t('common.saving')}
        cancelLabel={t('common.cancel')}
        onCancel={onCancel}
      />
    </form>
  );
}
