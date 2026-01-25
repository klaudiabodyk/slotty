/**
 * Tests for AppointmentsTable component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import AppointmentsTable from '../AppointmentsTable'
import type { GroupedAppointments } from '../../../../../hooks'

vi.mock('../../../../../data/services', () => ({
  getServiceName: (id: string) => `Service: ${id}`,
}))

describe('AppointmentsTable', () => {
  const t = (key: string) => key

  const mockAppointments: GroupedAppointments[] = [
    {
      key: '2026-01-26',
      label: 'Poniedziałek, 26 stycznia 2026',
      appointments: [
        {
          _id: '1',
          service: 'test-service',
          duration: 60,
          customerEmail: 'test@example.com',
          phoneNumber: '+48123456789',
          firstName: 'John',
          lastName: 'Doe',
          date: '2026-01-26T10:00:00',
          status: 'booked',
        },
        {
          _id: '2',
          service: 'test-service-2',
          duration: 30,
          customerEmail: 'test2@example.com',
          phoneNumber: '+48987654321',
          firstName: 'Jane',
          lastName: 'Smith',
          date: '2026-01-26T11:00:00',
          status: 'pending',
        },
      ],
    },
    {
      key: '2026-01-27',
      label: 'Wtorek, 27 stycznia 2026',
      appointments: [
        {
          _id: '3',
          service: 'test-service',
          duration: 60,
          customerEmail: 'test3@example.com',
          phoneNumber: '+48111222333',
          firstName: 'Bob',
          lastName: 'Wilson',
          date: '2026-01-27T10:00:00',
          status: 'booked',
        },
      ],
    },
  ]

  it('renders grouped appointments', () => {
    render(
      <AppointmentsTable
        groupedAppointments={mockAppointments}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        t={t}
      />,
    )

    expect(screen.getByText('Poniedziałek, 26 stycznia 2026')).toBeInTheDocument()
    expect(screen.getByText('Wtorek, 27 stycznia 2026')).toBeInTheDocument()
  })

  it('renders appointment service names', () => {
    render(
      <AppointmentsTable
        groupedAppointments={mockAppointments}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        t={t}
      />,
    )

    // Multiple appointments can have the same service, use getAllByText
    expect(screen.getAllByText('Service: test-service').length).toBeGreaterThan(0)
  })

  it('shows pending indicator for pending appointments', () => {
    render(
      <AppointmentsTable
        groupedAppointments={mockAppointments}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        t={t}
      />,
    )

    expect(screen.getByText(/bookings\.pending/)).toBeInTheDocument()
  })

  it('renders appointment duration', () => {
    render(
      <AppointmentsTable
        groupedAppointments={mockAppointments}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        t={t}
      />,
    )

    // Multiple appointments can have the same duration, use getAllByText
    expect(screen.getAllByText('60 form.minutes').length).toBeGreaterThan(0)
    expect(screen.getByText('30 form.minutes')).toBeInTheDocument()
  })

  it('renders appointment emails', () => {
    render(
      <AppointmentsTable
        groupedAppointments={mockAppointments}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        t={t}
      />,
    )

    expect(screen.getByText('test@example.com')).toBeInTheDocument()
    expect(screen.getByText('test2@example.com')).toBeInTheDocument()
  })

  it('calls onEdit when edit button is clicked', () => {
    const onEdit = vi.fn()
    render(
      <AppointmentsTable
        groupedAppointments={mockAppointments}
        onEdit={onEdit}
        onDelete={vi.fn()}
        t={t}
      />,
    )

    const editButtons = screen.getAllByLabelText('common.edit')
    fireEvent.click(editButtons[0])

    expect(onEdit).toHaveBeenCalledWith(mockAppointments[0].appointments[0])
  })

  it('calls onDelete when delete button is clicked', () => {
    const onDelete = vi.fn()
    render(
      <AppointmentsTable
        groupedAppointments={mockAppointments}
        onEdit={vi.fn()}
        onDelete={onDelete}
        t={t}
      />,
    )

    const deleteButtons = screen.getAllByLabelText('common.delete')
    fireEvent.click(deleteButtons[0])

    expect(onDelete).toHaveBeenCalledWith('1')
  })

  it('renders table headers', () => {
    render(
      <AppointmentsTable
        groupedAppointments={mockAppointments}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        t={t}
      />,
    )

    expect(screen.getAllByText('bookings.service')).toHaveLength(2) // One per table
    expect(screen.getAllByText('bookings.duration')).toHaveLength(2)
    expect(screen.getAllByText('bookings.date')).toHaveLength(2)
    expect(screen.getAllByText('bookings.time')).toHaveLength(2)
    expect(screen.getAllByText('bookings.email')).toHaveLength(2)
    expect(screen.getAllByText('common.actions')).toHaveLength(2)
  })

  it('renders empty state for empty groups', () => {
    render(<AppointmentsTable groupedAppointments={[]} onEdit={vi.fn()} onDelete={vi.fn()} t={t} />)

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
