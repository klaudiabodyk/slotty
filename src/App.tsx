import { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, useNavigate, Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import DarkModeToggle from './components/DarkModeToggle/DarkModeToggle'
import AdminDashboard from './components/AdminDashboard/AdminDashboard'
import Login from './components/Login/Login'
import BookingForm from './components/BookingForm/BookingForm'
import OnboardingCallout from './components/OnboardingCallout/OnboardingCallout'
import Toast from './components/Toast/Toast'
import type { Appointment } from './types'
import { getServiceName } from './data/services'

function ClientHome() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [showForm, setShowForm] = useState(false)
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' } | null>(null)

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-4 sm:py-6 md:py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              Slotty
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              powered by FrontRear
            </p>
          </div>
          <div className="flex gap-2 sm:gap-4 items-center w-full sm:w-auto">
            <DarkModeToggle />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6 md:p-8">
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Slotty
            </h2>
            <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              powered by FrontRear
            </div>
            <div className="text-sm md:text-base text-gray-800 dark:text-gray-200 mt-4">
              {t('onboarding.home.description')}
            </div>
          </div>

          <OnboardingCallout
            storageKey="onboarding.home"
            title={t('onboarding.home.title')}
            description={t('onboarding.home.body')}
            ctaLabel={t('onboarding.gotIt')}
          />
          {toast && (
            <Toast message={toast.message} variant={toast.variant} onClose={() => setToast(null)} />
          )}
          {showForm ? (
            <div className="max-w-2xl mx-auto">
              <BookingForm
                onSuccess={() => {
                  setShowForm(false)
                }}
                onCancel={() => setShowForm(false)}
                onToast={(message, variant) => setToast({ message, variant })}
                requireSmsConfirmation
              />
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {t('home.customerFlowTitle')}
                </h3>
                <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                  {t('home.customerFlowDescription')}
                </p>
                <button
                  onClick={() => setShowForm(true)}
                  title={t('onboarding.home.newAppointmentTooltip')}
                  className="mt-4 w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-lg transition-colors text-base min-h-[44px]"
                >
                  {t('home.newAppointment')}
                </button>
              </div>
              <button
                onClick={() => navigate('/admin-entry')}
                className="w-full text-sm text-indigo-600 hover:text-indigo-500 dark:text-indigo-300 dark:hover:text-indigo-200"
              >
                {t('home.adminLogin')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function AdminEntry() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-4 sm:py-6 md:py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
            {t('home.adminFlowTitle')}
          </h1>
          <div className="flex gap-2 sm:gap-4 items-center w-full sm:w-auto">
            <DarkModeToggle />
            <button
              onClick={() => navigate('/client')}
              className="flex-1 sm:flex-none px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors text-sm sm:text-base min-h-[44px]"
            >
              {t('home.back')}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 space-y-4">
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
            {t('home.adminFlowDescription')}
          </p>
          <button
            onClick={() => navigate('/admin/login')}
            title={t('onboarding.home.adminTooltip')}
            className="w-full px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors text-base min-h-[44px]"
          >
            {t('home.adminLogin')}
          </button>
        </div>
      </div>
    </div>
  )
}

function Bookings() {
  const { t } = useTranslation()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  const isAdmin = true

  useEffect(() => {
    fetchAppointments()
  }, [])

  const fetchAppointments = async () => {
    try {
      const response = await axios.get('/api/appointments')
      setAppointments(response.data)
    } catch (error) {
      console.error('Error fetching appointments:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (window.confirm(t('appointment.confirmDelete'))) {
      try {
        await axios.delete(`/api/appointments/${id}`)
        fetchAppointments()
      } catch (error) {
        console.error('Error deleting appointment:', error)
        alert(t('appointment.failedToDelete'))
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-xl text-gray-600 dark:text-gray-400">{t('common.loading')}</div>
      </div>
    )
  }

  const bookedAppointments = appointments.filter((apt) => apt.status === 'booked')

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-4 sm:py-6 md:py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
            {t('bookings.title')}
          </h1>
          <div className="flex gap-2 sm:gap-4 items-center w-full sm:w-auto">
            <DarkModeToggle />
            <button
              onClick={() => navigate('/client')}
              className="flex-1 sm:flex-none px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors text-sm sm:text-base min-h-[44px]"
            >
              {t('home.back')}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
          <div className="overflow-x-auto table-responsive">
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
                    <td
                      colSpan={isAdmin ? 6 : 5}
                      className="px-6 py-4 text-center text-gray-500 dark:text-gray-400"
                    >
                      {t('bookings.noAppointments')}
                    </td>
                  </tr>
                ) : (
                  bookedAppointments.map((apt) => (
                    <tr key={apt._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td
                        data-label={t('bookings.service')}
                        className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
                      >
                        {getServiceName(apt.service)}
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
                      {isAdmin && (
                        <td
                          data-label={t('common.actions')}
                          className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm"
                        >
                          <button
                            onClick={() => handleDelete(apt._id)}
                            className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 min-h-[44px] min-w-[44px] px-2"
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
  )
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/client" replace />} />
        <Route path="/client" element={<ClientHome />} />
        <Route path="/admin-entry" element={<AdminEntry />} />
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/login" element={<Login />} />
      </Routes>
    </Router>
  )
}

export default App
