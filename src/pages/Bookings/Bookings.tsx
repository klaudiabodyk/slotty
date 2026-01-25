/**
 * Bookings Page
 * Displays all booked appointments in a table
 */

import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { PageLayout, Button } from '../../components/ui'
import { useAppointments } from '../../hooks'
import { getServiceName } from '../../data/services'

export default function Bookings() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { bookedAppointments, loading, deleteAppointment } = useAppointments()

  const handleDelete = async (id: string) => {
    if (window.confirm(t('appointment.confirmDelete'))) {
      await deleteAppointment(id)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-xl text-gray-600 dark:text-gray-400">{t('common.loading')}</div>
      </div>
    )
  }

  return (
    <PageLayout
      title={t('bookings.title')}
      headerActions={<Button onClick={() => navigate('/client')}>{t('home.back')}</Button>}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
        <BookingsTable appointments={bookedAppointments} onDelete={handleDelete} t={t} />
      </div>
    </PageLayout>
  )
}

interface BookingsTableProps {
  appointments: ReturnType<typeof useAppointments>['bookedAppointments']
  onDelete: (id: string) => void
  t: (key: string) => string
}

function BookingsTable({ appointments, onDelete, t }: BookingsTableProps) {
  const columns = [
    { key: 'service', label: t('bookings.service') },
    { key: 'duration', label: t('bookings.duration') },
    { key: 'date', label: t('bookings.date') },
    { key: 'time', label: t('bookings.time') },
    { key: 'email', label: t('bookings.email') },
    { key: 'actions', label: t('common.actions') },
  ]

  return (
    <div className="overflow-x-auto table-responsive">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-700">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
          {appointments.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-6 py-4 text-center text-gray-500 dark:text-gray-400"
              >
                {t('bookings.noAppointments')}
              </td>
            </tr>
          ) : (
            appointments.map((apt) => (
              <BookingRow key={apt._id} appointment={apt} onDelete={onDelete} t={t} />
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

interface BookingRowProps {
  appointment: ReturnType<typeof useAppointments>['bookedAppointments'][0]
  onDelete: (id: string) => void
  t: (key: string) => string
}

function BookingRow({ appointment: apt, onDelete, t }: BookingRowProps) {
  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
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
      <td
        data-label={t('common.actions')}
        className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm"
      >
        <button
          onClick={() => onDelete(apt._id)}
          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 min-h-[44px] min-w-[44px] px-2"
        >
          {t('common.delete')}
        </button>
      </td>
    </tr>
  )
}
