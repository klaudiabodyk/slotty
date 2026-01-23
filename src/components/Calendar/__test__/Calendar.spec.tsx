import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { getServiceName } from '../../../data/services';
import Calendar from '../Calendar';

vi.mock('react-big-calendar', () => ({
  Calendar: (props: any) => {
    (globalThis as typeof globalThis & { __calendarProps?: any }).__calendarProps = props;
    return <div data-testid="big-calendar" />;
  },
  momentLocalizer: () => 'localizer',
}));

const appointments = [
  {
    _id: '1',
    status: 'available',
    service: 'nowa-aplikacja-rzes',
    duration: 30,
    date: new Date('2026-01-10T10:00:00').toISOString(),
    customerEmail: 'test@example.com',
  },
  {
    _id: '2',
    status: 'booked',
    service: 'nowa-aplikacja-rzes',
    duration: 150,
    date: new Date('2026-01-11T12:00:00').toISOString(),
    customerEmail: 'test2@example.com',
  },
];

describe('Calendar', () => {
  it('maps appointments to calendar events', () => {
    render(<Calendar appointments={appointments as any} />);

    expect(screen.getByTestId('big-calendar')).toBeInTheDocument();

    const props = (globalThis as typeof globalThis & { __calendarProps?: any }).__calendarProps;
    expect(props.events).toHaveLength(2);
    expect(props.events[0].title).toBe('calendar.availableSlot');
    expect(props.events[1].title).toBe(`${getServiceName('nowa-aplikacja-rzes')} - 150 min`);
  });
});
