import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import AdminDashboard from '../AdminDashboard';

const mockedAxios = vi.mocked(axios, true);

vi.mock('../../Calendar/Calendar', () => ({
  default: () => <div data-testid="calendar" />,
}));

vi.mock('../../BookingForm/BookingForm', () => ({
  default: () => <div data-testid="booking-form" />,
}));

vi.mock('../../DarkModeToggle/DarkModeToggle', () => ({
  default: () => <div data-testid="dark-mode-toggle" />,
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

describe('AdminDashboard', () => {
  beforeEach(() => {
    mockedAxios.get.mockImplementation((url: string) => {
      if (typeof url === 'string' && url.includes('/api/business-hours')) {
        return Promise.resolve({ data: { weeklyHours: [] } });
      }
      if (typeof url === 'string' && url.includes('/api/appointments')) {
        return Promise.resolve({ data: [] });
      }
      if (typeof url === 'string' && url.includes('/api/employees/')) {
        return Promise.resolve({ data: [] });
      }
      return Promise.resolve({ data: [] });
    });
  });

  it('renders sections after loading', async () => {
    render(<AdminDashboard />);

    expect(screen.getByText('common.loading')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('admin.title')).toBeInTheDocument();
    });

    expect(screen.getByText('Kalendarz')).toBeInTheDocument();
    expect(screen.getByText('Godziny otwarcia i przerwy')).toBeInTheDocument();
  });
});
