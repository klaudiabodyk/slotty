import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import BusinessHoursSection from '../BusinessHoursSection';

const weekRanges = [
  { week: 1, start: new Date(2026, 0, 1), end: new Date(2026, 0, 7) },
];

const weekdayLabels: Record<number, string> = {
  0: 'Niedziela',
  1: 'Poniedziałek',
  2: 'Wtorek',
  3: 'Środa',
  4: 'Czwartek',
  5: 'Piątek',
  6: 'Sobota',
};

const weekdayOrder = [1, 2, 3, 4, 5, 6, 0];

const formatDateRange = (start: Date, end: Date) =>
  `${start.getDate()}-${end.getDate()}`;

const getMonthName = (month: number) => `M${month + 1}`;

describe('BusinessHoursSection', () => {
  it('shows helper when no week is selected', () => {
    render(
      <BusinessHoursSection
        title="Godziny"
        weekdayOrder={weekdayOrder}
        weekdayLabels={weekdayLabels}
        businessHours={[]}
        error={null}
        saving={false}
        selectedWeekOfMonth={undefined}
        selectedMonth={0}
        selectedYear={2026}
        weekRanges={weekRanges}
        onWeekOfMonthChange={vi.fn()}
        onMonthChange={vi.fn()}
        onYearChange={vi.fn()}
        onUpdate={vi.fn()}
        onSave={vi.fn()}
        formatDateRange={formatDateRange}
        getMonthName={getMonthName}
      />
    );

    expect(
      screen.getByText('Wybierz zakres tygodnia, aby wyświetlić i edytować godziny otwarcia')
    ).toBeInTheDocument();
  });

  it('renders rows when week is selected and handles selectors', () => {
    const onWeekOfMonthChange = vi.fn();
    const onMonthChange = vi.fn();
    const onYearChange = vi.fn();

    render(
      <BusinessHoursSection
        title="Godziny"
        weekdayOrder={weekdayOrder}
        weekdayLabels={weekdayLabels}
        businessHours={[{ dayOfWeek: 1, startTime: '09:00', endTime: '18:00', weekOfMonth: 1 }]}
        error={null}
        saving={false}
        selectedWeekOfMonth={1}
        selectedMonth={0}
        selectedYear={2026}
        weekRanges={weekRanges}
        onWeekOfMonthChange={onWeekOfMonthChange}
        onMonthChange={onMonthChange}
        onYearChange={onYearChange}
        onUpdate={vi.fn()}
        onSave={vi.fn()}
        formatDateRange={formatDateRange}
        getMonthName={getMonthName}
      />
    );

    const selects = screen.getAllByRole('combobox');
    const monthSelect = selects[0] as HTMLSelectElement;
    const weekSelect = selects[1] as HTMLSelectElement;
    const firstOptionValue = monthSelect.options[0]?.value ?? '0-2026';
    const [monthValue, yearValue] = firstOptionValue.split('-').map(Number);

    fireEvent.change(monthSelect, { target: { value: firstOptionValue } });
    fireEvent.change(weekSelect, { target: { value: '1' } });

    expect(onMonthChange).toHaveBeenCalledWith(monthValue);
    expect(onYearChange).toHaveBeenCalledWith(yearValue);
    expect(onWeekOfMonthChange).toHaveBeenCalledWith(1);
    expect(screen.getByText('Poniedziałek')).toBeInTheDocument();
  });
});
