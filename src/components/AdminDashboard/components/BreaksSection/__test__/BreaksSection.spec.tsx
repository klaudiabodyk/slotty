import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BreaksSection from '../BreaksSection';

describe('BreaksSection', () => {
  it('renders errors, warnings and handles actions', async () => {
    const user = userEvent.setup();
    const onAddBreak = vi.fn();
    const onUpdateBreak = vi.fn();
    const onRemoveBreak = vi.fn();
    const onSave = vi.fn();

    render(
      <BreaksSection
        title="Przerwy"
        scheduleDate="2026-01-10"
        onScheduleDateChange={vi.fn()}
        scheduleBusinessHours={{ dayOfWeek: 6, startTime: '09:00', endTime: '18:00' }}
        scheduleWarnings={['Uwaga']}
        scheduleBreaks={[{ startTime: '10:00', endTime: '10:30' }]}
        isBusinessClosed={false}
        scheduleError="Błąd"
        isSaveDisabled={false}
        saving={false}
        onAddBreak={onAddBreak}
        onUpdateBreak={onUpdateBreak}
        onRemoveBreak={onRemoveBreak}
        onSave={onSave}
      />
    );

    expect(screen.getByText('Błąd')).toBeInTheDocument();
    expect(screen.getByText('Uwaga')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+15 min' }));
    await user.click(screen.getByRole('button', { name: 'Zapisz przerwy' }));

    expect(onAddBreak).toHaveBeenCalledWith(15);
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});
