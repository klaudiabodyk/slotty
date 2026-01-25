/**
 * AppointmentsTable Component
 * Displays grouped appointments in tables
 */

import type { Appointment } from '../../../../types'
import type { GroupedAppointments } from '../../../../hooks'
import { getServiceName } from '../../../../data/services'

interface AppointmentsTableProps {
  groupedAppointments: GroupedAppointments[]
  onEdit: (appointment: Appointment) => void
  onDelete: (id: string) => void
  t: (key: string) => string
}

export default function AppointmentsTable({
  groupedAppointments,
  onEdit,
  onDelete,
  t,
}: AppointmentsTableProps) {
  return (
    <div className="space-y-6">
      {groupedAppointments.map((group) => (
        <div key={group.key}>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 pb-2 border-b border-gray-200 dark:border-gray-700">
            {group.label}
          </h3>
          <div className="overflow-x-auto table-responsive">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <TableHeader t={t} />
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {group.appointments.map((apt) => (
                  <AppointmentRow
                    key={apt._id}
                    appointment={apt}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    t={t}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  )
}

function TableHeader({ t }: { t: (key: string) => string }) {
  const columns = [
    t('bookings.service'),
    t('bookings.duration'),
    t('bookings.date'),
    t('bookings.time'),
    t('bookings.email'),
    t('common.actions'),
  ]

  return (
    <thead className="bg-gray-50 dark:bg-gray-700">
      <tr>
        {columns.map((label) => (
          <th
            key={label}
            className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider"
          >
            {label}
          </th>
        ))}
      </tr>
    </thead>
  )
}

interface AppointmentRowProps {
  appointment: Appointment
  onEdit: (appointment: Appointment) => void
  onDelete: (id: string) => void
  t: (key: string) => string
}

function AppointmentRow({ appointment: apt, onEdit, onDelete, t }: AppointmentRowProps) {
  const appointmentDate = new Date(apt.date)

  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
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
        {appointmentDate.toLocaleDateString()}
      </td>
      <td
        data-label={t('bookings.time')}
        className="px-4 sm:px-6 py-3 sm:py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100"
      >
        {appointmentDate.toLocaleTimeString('pl-PL', {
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
        <ActionButtons onEdit={() => onEdit(apt)} onDelete={() => onDelete(apt._id)} t={t} />
      </td>
    </tr>
  )
}

interface ActionButtonsProps {
  onEdit: () => void
  onDelete: () => void
  t: (key: string) => string
}

function ActionButtons({ onEdit, onDelete, t }: ActionButtonsProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={onEdit}
        aria-label={t('common.edit')}
        className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-200 min-h-[44px] min-w-[44px] px-2 inline-flex items-center justify-center"
      >
        <span className="sr-only">{t('common.edit')}</span>
        <EditIcon />
      </button>
      <button
        onClick={onDelete}
        aria-label={t('common.delete')}
        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 min-h-[44px] min-w-[44px] px-2 inline-flex items-center justify-center"
      >
        <span className="sr-only">{t('common.delete')}</span>
        <DeleteIcon />
      </button>
    </div>
  )
}

function EditIcon() {
  return (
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
  )
}

function DeleteIcon() {
  return (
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
  )
}
