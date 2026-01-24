import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import Login from '../Login';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../../DarkModeToggle/DarkModeToggle', () => ({
  default: () => <div data-testid="dark-mode-toggle" />,
}));

vi.mock('axios');

const mockedAxios = vi.mocked(axios, true);

describe('Login', () => {
  it('shows error on invalid credentials', async () => {
    const user = userEvent.setup();
    mockedAxios.post.mockRejectedValueOnce(new Error('Unauthorized'));

    render(<Login />);

    await user.type(screen.getByPlaceholderText('login.emailPlaceholder'), 'bad@example.com');
    await user.type(screen.getByPlaceholderText('login.passwordPlaceholder'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'login.submit' }));

    expect(screen.getByText('login.invalidCredentials')).toBeInTheDocument();
  });

  it('navigates on valid credentials', async () => {
    const user = userEvent.setup();
    navigateMock.mockClear();
    localStorage.clear();
    mockedAxios.post.mockResolvedValueOnce({ data: { token: 'test-token' } });

    render(<Login />);

    await user.type(screen.getByPlaceholderText('login.emailPlaceholder'), 'user@example.com');
    await user.type(screen.getByPlaceholderText('login.passwordPlaceholder'), 'password123');
    await user.click(screen.getByRole('button', { name: 'login.submit' }));

    expect(localStorage.getItem('adminToken')).toBe('test-token');
    expect(navigateMock).toHaveBeenCalledWith('/admin');
  });
});
