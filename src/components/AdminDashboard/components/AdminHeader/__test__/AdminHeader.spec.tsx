import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AdminHeader from '../AdminHeader';

describe('AdminHeader', () => {
  it('renders title and triggers actions', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const onLogout = vi.fn();

    render(
      <AdminHeader
        title="Panel"
        onBack={onBack}
        onLogout={onLogout}
        backLabel="Wstecz"
        logoutLabel="Wyloguj"
      />
    );

    expect(screen.getByText('Panel')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Wstecz' }));
    await user.click(screen.getByRole('button', { name: 'Wyloguj' }));

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
