import { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { BreakTime, BusinessHour } from './types';
import AdminHeader from './components/AdminHeader/AdminHeader';
import BusinessHoursSection from './components/BusinessHoursSection/BusinessHoursSection';
import BreaksSection from './components/BreaksSection/BreaksSection';

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  const [businessHoursSaving, setBusinessHoursSaving] = useState(false);
  const [businessHoursError, setBusinessHoursError] = useState<string | null>(null);
  const [employeeId] = useState('default');
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0]);
  const [scheduleStart, setScheduleStart] = useState('09:00');
  const [scheduleEnd, setScheduleEnd] = useState('18:00');
  const [scheduleBreaks, setScheduleBreaks] = useState<BreakTime[]>([]);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [breaksSaving, setBreaksSaving] = useState(false);

  useEffect(() => {
    fetchBusinessHours();
  }, []);

  useEffect(() => {
    fetchEmployeeSchedule(scheduleDate);
  }, [scheduleDate, employeeId]);

  useEffect(() => {
    const business = getBusinessHoursForDate(scheduleDate);
    if (!business || business.isClosed) return;
    setScheduleStart(business.startTime);
    setScheduleEnd(business.endTime);
  }, [scheduleDate, businessHours]);

  const fetchBusinessHours = async () => {
    try {
      const response = await axios.get('/api/business-hours');
      const hours = response.data?.weeklyHours ?? [];
      const defaults: BusinessHour[] = [
        { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 2, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 3, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 4, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 5, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 6, startTime: '00:00', endTime: '00:00', isClosed: true },
        { dayOfWeek: 0, startTime: '00:00', endTime: '00:00', isClosed: true },
      ];
      const byDay = new Map<number, BusinessHour>();
      defaults.forEach((entry) => byDay.set(entry.dayOfWeek, entry));
      hours.forEach((entry: BusinessHour) => {
        if (typeof entry?.dayOfWeek === 'number') {
          byDay.set(entry.dayOfWeek, entry);
        }
      });
      setBusinessHours(Array.from(byDay.values()));
    } catch (error) {
      console.error('Error fetching business hours:', error);
      setBusinessHoursError('Nie udało się pobrać godzin otwarcia.');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployeeSchedule = async (date: string) => {
    try {
      setScheduleError(null);
      const response = await axios.get(
        `/api/employees/${employeeId}/schedule?startDate=${date}&endDate=${date}`
      );
      const entry = response.data?.[0];
      if (!entry) {
        const business = getBusinessHoursForDate(date);
        if (business && !business.isClosed) {
          setScheduleStart(business.startTime);
          setScheduleEnd(business.endTime);
        }
        setScheduleBreaks([]);
        return;
      }
      setScheduleStart(entry.startTime ?? '09:00');
      setScheduleEnd(entry.endTime ?? '18:00');
      setScheduleBreaks(entry.breaks ?? []);
    } catch (error) {
      console.error('Error fetching employee schedule:', error);
      setScheduleError('Nie udało się pobrać grafiku pracownika.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/admin/login');
  };

  const parseDateKey = (dateKey: string) => new Date(`${dateKey}T00:00:00`);
  const toMinutes = (value: string) => {
    const [hh, mm] = value.split(':').map(Number);
    return hh * 60 + mm;
  };
  const isRangeValid = (start: string, end: string) => toMinutes(end) > toMinutes(start);
  const getBusinessHoursForDate = (dateKey: string) => {
    const day = parseDateKey(dateKey).getDay();
    return businessHours.find((item) => item.dayOfWeek === day) ?? null;
  };
  const getDefaultBreakStart = (start: string, end: string, duration: number) => {
    const startMinutes = toMinutes(start);
    const endMinutes = toMinutes(end);
    const preferred = startMinutes + 120;
    const fallback = 12 * 60;
    const candidate = preferred + duration <= endMinutes ? preferred : fallback;
    const candidateEnd = candidate + duration;
    if (candidate < startMinutes || candidateEnd > endMinutes) {
      return null;
    }
    return `${String(Math.floor(candidate / 60)).padStart(2, '0')}:${String(
      candidate % 60
    ).padStart(2, '0')}`;
  };

  const updateBusinessHour = (
    dayOfWeek: number,
    field: 'startTime' | 'endTime' | 'isClosed',
    value: string | boolean
  ) => {
    setBusinessHours((prev) =>
      prev.map((entry) => (entry.dayOfWeek === dayOfWeek ? { ...entry, [field]: value } : entry))
    );
  };

  const handleSaveBusinessHours = async () => {
    setBusinessHoursSaving(true);
    setBusinessHoursError(null);
    try {
      await axios.put('/api/business-hours', { weeklyHours: businessHours });
    } catch (error) {
      console.error('Error saving business hours:', error);
      setBusinessHoursError('Nie udało się zapisać godzin otwarcia.');
    } finally {
      setBusinessHoursSaving(false);
    }
  };

  const handleAddBreak = (duration = 30) => {
    const business = getBusinessHoursForDate(scheduleDate);
    if (business?.isClosed) return;
    const startBase = business?.startTime ?? scheduleStart;
    const endBase = business?.endTime ?? scheduleEnd;
    const defaultStart = getDefaultBreakStart(startBase, endBase, duration) ?? '12:00';
    const startMinutes = toMinutes(defaultStart);
    const endMinutes = startMinutes + duration;
    const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(
      endMinutes % 60
    ).padStart(2, '0')}`;
    setScheduleBreaks((prev) => [...prev, { startTime: defaultStart, endTime }]);
  };

  const handleUpdateBreak = (index: number, field: 'startTime' | 'endTime', value: string) => {
    const next = scheduleBreaks.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item
    );
    setScheduleBreaks(next);
  };

  const handleRemoveBreak = (index: number) => {
    const next = scheduleBreaks.filter((_, idx) => idx !== index);
    setScheduleBreaks(next);
  };

  const saveSchedule = async () => {
    setScheduleError(null);
    const business = getBusinessHoursForDate(scheduleDate);
    const isClosed = business?.isClosed;
    try {
      await axios.put(`/api/employees/${employeeId}/schedule`, {
        date: scheduleDate,
        status: isClosed ? 'off' : 'working',
        startTime: !isClosed ? business?.startTime ?? scheduleStart : undefined,
        endTime: !isClosed ? business?.endTime ?? scheduleEnd : undefined,
        breaks: !isClosed ? scheduleBreaks : [],
      });
      fetchEmployeeSchedule(scheduleDate);
      return true;
    } catch (error: any) {
      if (error?.response?.status === 409 && error.response.data?.conflicts) {
        setScheduleError('Grafik koliduje z istniejącymi wizytami.');
        return false;
      }
      console.error('Error saving schedule:', error);
      setScheduleError('Nie udało się zapisać grafiku.');
      return false;
    }
  };

  const handleSaveBreaks = async () => {
    setBreaksSaving(true);
    await saveSchedule();
    setBreaksSaving(false);
  };

  const scheduleBusinessHours = getBusinessHoursForDate(scheduleDate);
  const scheduleWarnings: string[] = [];
  const isBusinessClosed = scheduleBusinessHours?.isClosed ?? false;
  if (isBusinessClosed) {
    scheduleWarnings.push('Salon jest zamknięty w tym dniu.');
  } else if (scheduleBusinessHours) {
    scheduleBreaks.forEach((pause, index) => {
      if (!isRangeValid(pause.startTime, pause.endTime)) {
        scheduleWarnings.push(`Przerwa ${index + 1} ma nieprawidłowy zakres.`);
      }
      if (
        toMinutes(pause.startTime) < toMinutes(scheduleBusinessHours.startTime) ||
        toMinutes(pause.endTime) > toMinutes(scheduleBusinessHours.endTime)
      ) {
        scheduleWarnings.push(`Przerwa ${index + 1} wychodzi poza godziny otwarcia.`);
      }
    });
  }
  const isScheduleSaveDisabled = scheduleWarnings.length > 0;

  const weekdayLabels: Record<number, string> = {
    0: 'Niedziela',
    1: 'Poniedziałek',
    2: 'Wtorek',
    3: 'Środa',
    4: 'Czwartek',
    5: 'Piątek',
    6: 'Sobota',
  };
  const weekdayOrder = [1, 2, 3, 4, 5, 6, 0];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-xl text-gray-600 dark:text-gray-400">{t('common.loading')}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <AdminHeader
          title={t('admin.title')}
          onBack={() => navigate('/')}
          onLogout={handleLogout}
          backLabel={t('home.backToCalendar')}
          logoutLabel={t('admin.logout')}
        />

        <BusinessHoursSection
          title="Godziny otwarcia biznesu"
          weekdayOrder={weekdayOrder}
          weekdayLabels={weekdayLabels}
          businessHours={businessHours}
          error={businessHoursError}
          saving={businessHoursSaving}
          onUpdate={updateBusinessHour}
          onSave={handleSaveBusinessHours}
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
    </div>
  );
};

export default AdminDashboard;
