import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BreaksActions from '../BreaksActions';

describe('BreaksActions', () => {
  it('calls onAddBreak with duration', async () => {
    const user = userEvent.setup();
    const onAddBreak = vi.fn();

    render(<BreaksActions disabled={false} onAddBreak={onAddBreak} />);

    await user.click(screen.getByRole('button', { name: '+15 min' }));
    await user.click(screen.getByRole('button', { name: '+30 min' }));

    expect(onAddBreak).toHaveBeenCalledWith(15);
    expect(onAddBreak).toHaveBeenCalledWith(30);
  });
});
