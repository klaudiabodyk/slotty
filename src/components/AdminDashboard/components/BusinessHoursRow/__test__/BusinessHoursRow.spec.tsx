import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import BusinessHoursRow from '../BusinessHoursRow';

const baseEntry = {
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '18:00',
  isClosed: false,
};

describe('BusinessHoursRow', () => {
  it('calls onUpdate for checkbox and time changes', () => {
    const onUpdate = vi.fn();

    render(
      <BusinessHoursRow dayOfWeek={1} label="Poniedziałek" entry={baseEntry} onUpdate={onUpdate} />
    );

    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.change(screen.getAllByDisplayValue('09:00')[0], {
      target: { value: '10:00' },
    });
    fireEvent.change(screen.getAllByDisplayValue('18:00')[0], {
      target: { value: '17:00' },
    });

    expect(onUpdate).toHaveBeenCalledWith(1, 'isClosed', true);
    expect(onUpdate).toHaveBeenCalledWith(1, 'startTime', '10:00');
    expect(onUpdate).toHaveBeenCalledWith(1, 'endTime', '17:00');
  });
});
