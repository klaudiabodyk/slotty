import { useState, useMemo } from 'react';
import { Calendar as BigCalendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useTranslation } from 'react-i18next';
import type { Appointment } from '../../types';
import { getServiceName } from '../../data/services';

const localizer = momentLocalizer(moment);

type View = 'month' | 'week' | 'day' | 'agenda';
type CalendarEvent = {
  id?: string;
  title: string;
  start: Date;
  end: Date;
  resource?: Appointment;
};

interface CalendarProps {
  appointments: Appointment[];
  onSelectSlot?: (slotInfo: { start: Date; end: Date }) => void;
  onSelectEvent?: (event: CalendarEvent) => void;
}

export default function Calendar({ appointments, onSelectSlot, onSelectEvent }: CalendarProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<View>('month');
  const [date, setDate] = useState(new Date());

  const events = useMemo(() => {
    return appointments
      .filter((apt) => apt.status === 'booked' || apt.status === 'available' || apt.status === 'pending')
      .map((apt) => {
        const eventDate = new Date(apt.date);
        const endDate = new Date(eventDate);
        endDate.setMinutes(endDate.getMinutes() + apt.duration);

        return {
          id: apt._id,
          title:
            apt.status === 'available'
              ? t('calendar.availableSlot')
              : apt.status === 'pending'
              ? t('calendar.pendingConfirmation')
              : `${getServiceName(apt.service)} - ${apt.duration} min`,
          start: eventDate,
          end: endDate,
          resource: apt,
        };
      });
  }, [appointments, t]);

  const eventStyleGetter = (event: CalendarEvent) => {
    const apt = event.resource as Appointment;
    if (apt.status === 'available') {
      return {
        className: 'bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg border-0',
        style: {
          padding: '2px 8px',
        },
      };
    }
    if (apt.status === 'pending') {
      return {
        className: 'bg-amber-500 hover:bg-amber-600 text-white rounded-lg border-0',
        style: {
          padding: '2px 8px',
        },
      };
    }
    return {
      className: 'bg-purple-500 hover:bg-purple-600 text-white rounded-lg border-0',
      style: {
        padding: '2px 8px',
      },
    };
  };

  return (
    <div className="h-[600px] w-full bg-white dark:bg-gray-800 rounded-lg p-4">
      <BigCalendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        view={view}
        onView={(view) => setView(view as View)}
        date={date}
        onNavigate={setDate}
        onSelectSlot={onSelectSlot}
        onSelectEvent={onSelectEvent}
        selectable
        eventPropGetter={eventStyleGetter}
        className="bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
        style={{ height: '100%' }}
      />
    </div>
  );
}
