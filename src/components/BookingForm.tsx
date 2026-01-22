import { useState, FormEvent, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { appointmentSchema } from '../schemas/appointment';
import { ZodError } from 'zod';
import type { Appointment } from '../types';
import { SERVICES, getServiceByValue } from '../data/services';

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
  const [customerEmail, setCustomerEmail] = useState(
    appointment?.customerEmail || ''
  );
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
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

      // Frontend validation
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
        err.errors.forEach((e) => {
          if (e.path[0]) {
            errors[e.path[0].toString()] = e.message;
          }
        });
        setFieldErrors(errors);
      } else {
        setError(
          err.response?.data?.error || t('form.failedToSave')
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 space-y-4"
    >
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
        {appointment ? t('form.editAppointment') : t('form.newAppointment')}
      </h2>

      {error && (
        <div className="bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-200 px-4 py-3 rounded text-sm">
          {error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {t('form.service')}
        </label>
        <select
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
          className={`w-full px-3 py-2 border rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
            fieldErrors.service ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
          }`}
        >
          {availableServices.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name} ({service.duration} {t('form.minutes')})
            </option>
          ))}
        </select>
        {fieldErrors.service && <p className="text-red-500 text-xs mt-1">{fieldErrors.service}</p>}
        {isDurationLocked && availableServices.length === 0 && (
          <p className="text-red-500 text-xs mt-1">
            Brak usług o czasie trwania {lockedDuration} {t('form.minutes')}.
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {t('form.duration')}
        </label>
        <input
          type="text"
          readOnly
          value={
            selectedService
              ? `${selectedService.duration} ${t('form.minutes')}`
              : ''
          }
          className={`w-full px-3 py-2 border rounded-md bg-gray-100 dark:bg-gray-700/60 text-gray-900 dark:text-gray-100 ${
            fieldErrors.duration ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
          }`}
        />
        {fieldErrors.duration && <p className="text-red-500 text-xs mt-1">{fieldErrors.duration}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {t('form.date')}
        </label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          min={new Date().toISOString().split('T')[0]}
          disabled={lockDateTime}
          className={`w-full px-3 py-2 border rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
            fieldErrors.date ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
          }`}
        />
        {fieldErrors.date && <p className="text-red-500 text-xs mt-1">{fieldErrors.date}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {t('form.time')}
        </label>
        {availableTimes.length > 0 && !lockDateTime && !appointment ? (
          <select
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {availableTimes.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        ) : (
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            disabled={lockDateTime}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        )}
        {availabilityError && (
          <p className="text-xs text-red-500 mt-1">{availabilityError}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {t('form.customerEmail')}
        </label>
        <input
          type="email"
          value={customerEmail}
          onChange={(e) => setCustomerEmail(e.target.value)}
          placeholder="email@example.com"
          className={`w-full px-3 py-2 border rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-purple-500 ${
            fieldErrors.customerEmail ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'
          }`}
        />
        {fieldErrors.customerEmail && <p className="text-red-500 text-xs mt-1">{fieldErrors.customerEmail}</p>}
      </div>

      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          disabled={loading || availableServices.length === 0}
          className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? t('common.saving') : appointment ? t('common.update') : t('form.bookAppointment')}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500 text-gray-800 dark:text-gray-200 font-medium py-2 px-4 rounded-md transition-colors"
          >
            {t('common.cancel')}
          </button>
        )}
      </div>
    </form>
  );
}
