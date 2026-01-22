import { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [businessHours, setBusinessHours] = useState<
    { dayOfWeek: number; startTime: string; endTime: string; isClosed?: boolean }[]
  >([]);
  const [businessHoursSaving, setBusinessHoursSaving] = useState(false);
  const [businessHoursError, setBusinessHoursError] = useState<string | null>(null);
  const [employeeId] = useState('default');
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0]);
  const [scheduleStart, setScheduleStart] = useState('09:00');
  const [scheduleEnd, setScheduleEnd] = useState('18:00');
  const [scheduleBreaks, setScheduleBreaks] = useState<{ startTime: string; endTime: string }[]>(
    []
  );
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
    if (!business) return;
    if (business.isClosed) {
      return;
    }
    setScheduleStart(business.startTime);
    setScheduleEnd(business.endTime);
  }, [scheduleDate, businessHours]);

  const fetchBusinessHours = async () => {
    try {
      const response = await axios.get('/api/business-hours');
      const hours = response.data?.weeklyHours ?? [];
      const defaults = [
        { dayOfWeek: 1, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 2, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 3, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 4, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 5, startTime: '09:00', endTime: '18:00' },
        { dayOfWeek: 6, startTime: '00:00', endTime: '00:00', isClosed: true },
        { dayOfWeek: 0, startTime: '00:00', endTime: '00:00', isClosed: true },
      ];
      const byDay = new Map<number, { dayOfWeek: number; startTime: string; endTime: string; isClosed?: boolean }>();
      defaults.forEach((entry) => byDay.set(entry.dayOfWeek, entry));
      hours.forEach((entry: any) => {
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
      prev.map((entry) =>
        entry.dayOfWeek === dayOfWeek ? { ...entry, [field]: value } : entry
      )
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
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {t('admin.title')}
          </h1>
          <div className="flex gap-4">
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg transition-colors"
            >
              {t('home.backToCalendar')}
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              {t('admin.logout')}
            </button>
          </div>
        </div>

        {/* Business Hours Section */}
        <div className="mb-8 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Godziny otwarcia biznesu
          </h2>
          {businessHoursError && (
            <div className="mb-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
              {businessHoursError}
            </div>
          )}
          <div className="space-y-3">
            {weekdayOrder.map((dayOfWeek) => {
              const entry =
                businessHours.find((item) => item.dayOfWeek === dayOfWeek) ?? {
                  dayOfWeek,
                  startTime: '09:00',
                  endTime: '18:00',
                  isClosed: false,
                };
              return (
                <div
                  key={dayOfWeek}
                  className="flex flex-wrap items-center gap-3 rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:bg-gray-700/50 dark:text-gray-200"
                >
                  <div className="w-32 font-medium">{weekdayLabels[dayOfWeek]}</div>
                  <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={!!entry.isClosed}
                      onChange={(e) =>
                        updateBusinessHour(dayOfWeek, 'isClosed', e.target.checked)
                      }
                    />
                    Zamknięte
                  </label>
                  <input
                    type="time"
                    value={entry.startTime}
                    disabled={!!entry.isClosed}
                    onChange={(e) =>
                      updateBusinessHour(dayOfWeek, 'startTime', e.target.value)
                    }
                    className="px-2 py-1 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
                  />
                  <span>–</span>
                  <input
                    type="time"
                    value={entry.endTime}
                    disabled={!!entry.isClosed}
                    onChange={(e) => updateBusinessHour(dayOfWeek, 'endTime', e.target.value)}
                    className="px-2 py-1 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={handleSaveBusinessHours}
              disabled={businessHoursSaving}
              className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {businessHoursSaving ? 'Zapisywanie...' : 'Zapisz godziny'}
            </button>
          </div>
        </div>

        {/* Breaks Section */}
        <div className="mb-8 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
          <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">
            Przerwy w ciągu dnia
          </h2>
          {scheduleError && (
            <div className="mb-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
              {scheduleError}
            </div>
          )}
              <div className="flex flex-wrap items-end gap-4">
            <div className="flex flex-col">
              <label className="text-xs text-gray-600 dark:text-gray-400">Data</label>
              <input
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="px-2 py-1 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
              />
            </div>
            {scheduleBusinessHours && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {scheduleBusinessHours.isClosed
                  ? 'Salon zamknięty w tym dniu.'
                  : `Godziny otwarcia: ${scheduleBusinessHours.startTime}–${scheduleBusinessHours.endTime}`}
                </p>
              )}
          </div>
              {scheduleWarnings.length > 0 && (
            <div className="mt-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                  {scheduleWarnings.map((warning, idx) => (
                    <p key={`${warning}-${idx}`}>{warning}</p>
                  ))}
                </div>
              )}
          <div className="mt-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Przerwy</h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAddBreak(15)}
                disabled={isBusinessClosed}
                className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded text-xs disabled:opacity-60"
                  >
                    +15 min
                  </button>
                  <button
                    onClick={() => handleAddBreak(30)}
                disabled={isBusinessClosed}
                className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded text-xs disabled:opacity-60"
                  >
                    +30 min
                  </button>
                  <button
                    onClick={() => handleAddBreak(60)}
                disabled={isBusinessClosed}
                className="px-3 py-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded text-xs disabled:opacity-60"
                  >
                    +60 min
                  </button>
                </div>
              </div>
            {scheduleBreaks.length === 0 && (
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Brak przerw w tym dniu.
              </p>
            )}
            <div className="mt-2 space-y-2">
              {scheduleBreaks.map((pause, idx) => (
                <div key={`${pause.startTime}-${idx}`} className="flex items-center gap-2">
                  <input
                    type="time"
                    value={pause.startTime}
                  disabled={isBusinessClosed}
                    onChange={(e) => handleUpdateBreak(idx, 'startTime', e.target.value)}
                    className="px-2 py-1 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
                  />
                  <span>–</span>
                  <input
                    type="time"
                    value={pause.endTime}
                  disabled={isBusinessClosed}
                    onChange={(e) => handleUpdateBreak(idx, 'endTime', e.target.value)}
                    className="px-2 py-1 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
                  />
                  <button
                    onClick={() => handleRemoveBreak(idx)}
                  disabled={isBusinessClosed}
                  className="text-red-600 hover:text-red-900 text-xs disabled:opacity-60"
                  >
                    Usuń
                  </button>
                </div>
              ))}
            </div>
          <div className="mt-4 flex justify-end">
                <button
              onClick={handleSaveBreaks}
              disabled={isScheduleSaveDisabled || breaksSaving}
                  className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 disabled:opacity-60"
                >
              {breaksSaving ? 'Zapisywanie…' : 'Zapisz przerwy'}
                  </button>
                </div>
        </div>

        
      </div>
    </div>
  );
};

export default AdminDashboard;
