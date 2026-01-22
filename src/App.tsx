import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import Calendar from './components/Calendar/Calendar';
import BookingForm from './components/BookingForm/BookingForm';
import DarkModeToggle from './components/DarkModeToggle/DarkModeToggle';
import LanguageSwitcher from './components/LanguageSwitcher/LanguageSwitcher';
import AdminDashboard from './components/AdminDashboard/AdminDashboard';
import type { Appointment } from './types';
import { getServiceName } from './data/services';

function Home() {
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ start: Date; end: Date } | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [lockedSlotDuration, setLockedSlotDuration] = useState<number | null>(null);
  const [lockDateTime, setLockDateTime] = useState(false);
  const isAdmin = true;

  const navigate = useNavigate();

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get('/api/appointments');
      setAppointments(response.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSlot = (slotInfo: { start: Date; end: Date }) => {
    if (!isAdmin) return;
    setSelectedSlot(slotInfo);
    setSelectedAppointment(null);
    setLockedSlotDuration(null);
    setLockDateTime(false);
    setShowForm(true);
  };

  const handleSelectEvent = (event: any) => {
    const apt = event.resource as Appointment;
    if (apt.status === 'available') {
      const start = new Date(apt.date);
      const end = new Date(start);
      end.setMinutes(end.getMinutes() + apt.duration);
      setSelectedSlot({ start, end });
      setSelectedAppointment(null);
      setLockedSlotDuration(apt.duration);
      setLockDateTime(true);
      setShowForm(true);
      return;
    }
    if (apt.status === 'booked' && isAdmin) {
      setSelectedAppointment(apt);
      setSelectedSlot(null);
      setLockedSlotDuration(null);
      setLockDateTime(false);
      setShowForm(true);
    }
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setSelectedSlot(null);
    setSelectedAppointment(null);
    setLockedSlotDuration(null);
    setLockDateTime(false);
    fetchAppointments();
  };

  const handleDelete = async (id: string) => {
    if (window.confirm(t('appointment.confirmDelete'))) {
      try {
        await axios.delete(`/api/appointments/${id}`);
        fetchAppointments();
        setShowForm(false);
        setSelectedAppointment(null);
      } catch (error) {
        console.error('Error deleting appointment:', error);
        alert(t('appointment.failedToDelete'));
      }
    }
  };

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
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
            {t('app.title')}
          </h1>
          <div className="flex gap-4 items-center">
            <LanguageSwitcher />
            <DarkModeToggle />
            <button
              onClick={() => navigate('/admin')}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
            >
              Admin
            </button>
            <button
              onClick={() => navigate('/bookings')}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            >
              {t('home.allBookings')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Calendar
              appointments={appointments}
              onSelectSlot={handleSelectSlot}
              onSelectEvent={handleSelectEvent}
            />
          </div>

          <div className="lg:col-span-1">
            {showForm ? (
              <div className="space-y-4">
                <BookingForm
                  initialDate={selectedSlot?.start}
                  initialTime={selectedSlot?.start.toTimeString().slice(0, 5)}
                  appointment={selectedAppointment}
                  lockDateTime={lockDateTime}
                  lockedDuration={lockedSlotDuration ?? undefined}
                  onSuccess={handleFormSuccess}
                  onCancel={() => {
                    setShowForm(false);
                    setSelectedSlot(null);
                    setSelectedAppointment(null);
                    setLockedSlotDuration(null);
                    setLockDateTime(false);
                  }}
                />
                {selectedAppointment && isAdmin && (
                  <button
                    onClick={() => handleDelete(selectedAppointment._id)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
                  >
                    {t('appointment.deleteAppointment')}
                  </button>
                )}
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                  {t('home.quickActions')}
                </h2>
                {isAdmin && (
                  <button
                    onClick={() => setShowForm(true)}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-3 px-4 rounded-md transition-colors mb-4"
                  >
                    {t('home.newAppointment')}
                  </button>
                )}
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {isAdmin
                    ? t('home.quickActionsDescription')
                    : t('home.quickActionsDescriptionAvailability')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Bookings() {
  const { t } = useTranslation();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const isAdmin = true;

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get('/api/appointments');
      setAppointments(response.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm(t('appointment.confirmDelete'))) {
      try {
        await axios.delete(`/api/appointments/${id}`);
        fetchAppointments();
      } catch (error) {
        console.error('Error deleting appointment:', error);
        alert(t('appointment.failedToDelete'));
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-xl text-gray-600 dark:text-gray-400">{t('common.loading')}</div>
      </div>
    );
  }

  const bookedAppointments = appointments.filter((apt) => apt.status === 'booked');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white">
            {t('bookings.title')}
          </h1>
          <div className="flex gap-4 items-center">
            <LanguageSwitcher />
            <DarkModeToggle />
            <button
              onClick={() => navigate('/')}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            >
              {t('home.backToCalendar')}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('bookings.service')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('bookings.duration')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('bookings.date')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('bookings.time')}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    {t('bookings.email')}
                  </th>
                  {isAdmin && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      {t('common.actions')}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {bookedAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 6 : 5} className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                      {t('bookings.noAppointments')}
                    </td>
                  </tr>
                ) : (
                  bookedAppointments.map((apt) => (
                    <tr key={apt._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {getServiceName(apt.service)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {apt.duration} {t('form.minutes')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {new Date(apt.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {new Date(apt.date).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                        {apt.customerEmail}
                      </td>
                      {isAdmin && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button
                            onClick={() => handleDelete(apt._id)}
                            className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                          >
                            {t('common.delete')}
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
