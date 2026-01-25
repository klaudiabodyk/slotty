import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import axios from 'axios'
import AdminDashboard from '../AdminDashboard'

const mockedAxios = vi.mocked(axios, true)

vi.mock('../../Calendar/Calendar', () => ({
  default: () => <div data-testid="calendar" />,
}))

vi.mock('../../BookingForm/BookingForm', () => ({
  default: () => <div data-testid="booking-form" />,
}))

vi.mock('../../DarkModeToggle/DarkModeToggle', () => ({
  default: () => <div data-testid="dark-mode-toggle" />,
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  }
})

describe('AdminDashboard', () => {
  beforeEach(() => {
    mockedAxios.get.mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/api/business-hours')) {
        return Promise.resolve({ data: { weeklyHours: [] } })
      }
      if (typeof url === 'string' && url.includes('/api/appointments')) {
        return Promise.resolve({ data: [] })
      }
      if (typeof url === 'string' && url.includes('/api/employees/')) {
        return Promise.resolve({ data: [] })
      }
      return Promise.resolve({ data: [] })
    })
  })

  it('renders sections after loading', async () => {
    render(<AdminDashboard />)

    expect(screen.getByText('common.loading')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('admin.title')).toBeInTheDocument()
    })

    expect(screen.getByText('Kalendarz')).toBeInTheDocument()
    expect(screen.getByText('Godziny otwarcia i przerwy')).toBeInTheDocument()
  })

  it('shows warning and disables saving when business is closed', async () => {
    window.localStorage.setItem('adminToken', 'token')
    mockedAxios.get.mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/api/business-hours')) {
        return Promise.resolve({
          data: {
            weeklyHours: [{ dayOfWeek: 6, startTime: '00:00', endTime: '00:00', isClosed: true }],
          },
        })
      }
      if (typeof url === 'string' && url.includes('/api/employees/')) {
        return Promise.resolve({ data: [] })
      }
      if (typeof url === 'string' && url.includes('/api/appointments')) {
        return Promise.resolve({ data: [] })
      }
      return Promise.resolve({ data: [] })
    })

    render(<AdminDashboard />)

    await screen.findByText('Przerwy w ciągu dnia')

    const initialDate = new Date().toISOString().split('T')[0]
    const dateInput = screen.getByDisplayValue(initialDate)
    fireEvent.change(dateInput, { target: { value: '2026-01-10' } })

    await screen.findByText('Salon jest zamknięty w tym dniu.')

    const saveButton = screen.getByRole('button', { name: 'Zapisz przerwy' })
    expect(saveButton).toBeDisabled()
  })

  it('shows warning when break is outside business hours', async () => {
    window.localStorage.setItem('adminToken', 'token')
    mockedAxios.get.mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/api/business-hours')) {
        return Promise.resolve({
          data: {
            weeklyHours: [{ dayOfWeek: 6, startTime: '09:00', endTime: '18:00', isClosed: false }],
          },
        })
      }
      if (typeof url === 'string' && url.includes('/api/employees/')) {
        if (url.includes('startDate=2026-01-10')) {
          return Promise.resolve({
            data: [
              {
                startTime: '09:00',
                endTime: '18:00',
                breaks: [{ startTime: '08:00', endTime: '10:00' }],
              },
            ],
          })
        }
        return Promise.resolve({ data: [] })
      }
      if (typeof url === 'string' && url.includes('/api/appointments')) {
        return Promise.resolve({ data: [] })
      }
      return Promise.resolve({ data: [] })
    })

    render(<AdminDashboard />)

    await screen.findByText('Przerwy w ciągu dnia')

    const initialDate = new Date().toISOString().split('T')[0]
    const dateInput = screen.getByDisplayValue(initialDate)
    fireEvent.change(dateInput, { target: { value: '2026-01-10' } })

    await screen.findByText('Przerwa 1 wychodzi poza godziny otwarcia.')

    const saveButton = screen.getByRole('button', { name: 'Zapisz przerwy' })
    expect(saveButton).toBeDisabled()
  })
})
