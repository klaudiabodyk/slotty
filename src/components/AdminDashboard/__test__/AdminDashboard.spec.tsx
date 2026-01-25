import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import AdminDashboard from '../AdminDashboard'
import { __resetBusinessHoursCache } from '../../../hooks/useBusinessHours'

// Mock the services/api module
vi.mock('../../../services/api', () => ({
  setAuthToken: vi.fn(),
  businessHoursApi: {
    get: vi.fn(),
    update: vi.fn(),
  },
  appointmentsApi: {
    getAll: vi.fn(),
    delete: vi.fn(),
  },
  employeeScheduleApi: {
    get: vi.fn(),
    save: vi.fn(),
  },
}))

// Import after mocking
import { businessHoursApi, appointmentsApi, employeeScheduleApi } from '../../../services/api'

const mockedBusinessHoursApi = vi.mocked(businessHoursApi, true)
const mockedAppointmentsApi = vi.mocked(appointmentsApi, true)
const mockedEmployeeScheduleApi = vi.mocked(employeeScheduleApi, true)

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
    vi.clearAllMocks()
    __resetBusinessHoursCache()
    window.localStorage.setItem('adminToken', 'token')

    mockedBusinessHoursApi.get.mockResolvedValue({ weeklyHours: [] })
    mockedAppointmentsApi.getAll.mockResolvedValue([])
    mockedEmployeeScheduleApi.get.mockResolvedValue([])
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

  it('displays calendar section with correct components', async () => {
    render(<AdminDashboard />)

    await waitFor(() => {
      expect(screen.getByText('admin.title')).toBeInTheDocument()
    })

    expect(screen.getByTestId('calendar')).toBeInTheDocument()
    expect(screen.getByTestId('dark-mode-toggle')).toBeInTheDocument()
  })

  it('displays bookings section', async () => {
    render(<AdminDashboard />)

    await waitFor(() => {
      expect(screen.getByText('bookings.title')).toBeInTheDocument()
    })
  })

  it('fetches business hours on mount', async () => {
    render(<AdminDashboard />)

    await waitFor(() => {
      expect(mockedBusinessHoursApi.get).toHaveBeenCalled()
    })
  })

  it('fetches appointments on mount', async () => {
    render(<AdminDashboard />)

    await waitFor(() => {
      expect(mockedAppointmentsApi.getAll).toHaveBeenCalled()
    })
  })

  it('displays default business hours when API returns empty', async () => {
    mockedBusinessHoursApi.get.mockResolvedValue({ weeklyHours: [] })

    render(<AdminDashboard />)

    await waitFor(() => {
      expect(screen.getByText('admin.title')).toBeInTheDocument()
    })

    // The section should be rendered and functional
    expect(screen.getByText('Godziny otwarcia i przerwy')).toBeInTheDocument()
  })
})
