import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BreakItem from '../BreakItem';

describe('BreakItem', () => {
  it('updates and removes break', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const onRemove = vi.fn();

    render(
      <BreakItem
        breakTime={{ startTime: '10:00', endTime: '10:30' }}
        index={0}
        disabled={false}
        onUpdate={onUpdate}
        onRemove={onRemove}
      />
    );

    fireEvent.change(screen.getAllByDisplayValue('10:00')[0], { target: { value: '11:00' } });
    fireEvent.change(screen.getAllByDisplayValue('10:30')[0], { target: { value: '11:30' } });
    await user.click(screen.getByRole('button', { name: 'Usuń' }));

    expect(onUpdate).toHaveBeenCalledWith(0, 'startTime', '11:00');
    expect(onUpdate).toHaveBeenCalledWith(0, 'endTime', '11:30');
    expect(onRemove).toHaveBeenCalledWith(0);
  });
});
