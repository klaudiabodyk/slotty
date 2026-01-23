import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

describe('Login', () => {
  it('shows error on invalid credentials', async () => {
    const user = userEvent.setup();

    render(<Login />);

    await user.type(screen.getByPlaceholderText('login.emailPlaceholder'), 'bad@example.com');
    await user.type(screen.getByPlaceholderText('login.passwordPlaceholder'), 'wrong');
    await user.click(screen.getByRole('button', { name: 'login.submit' }));

    expect(screen.getByText('login.invalidCredentials')).toBeInTheDocument();
  });

  it('navigates on valid credentials', async () => {
    const user = userEvent.setup();
    navigateMock.mockClear();

    render(<Login />);

    await user.type(screen.getByPlaceholderText('login.emailPlaceholder'), 'admin@salon.pl');
    await user.type(screen.getByPlaceholderText('login.passwordPlaceholder'), 'admin');
    await user.click(screen.getByRole('button', { name: 'login.submit' }));

    expect(navigateMock).toHaveBeenCalledWith('/admin');
  });
});
