import type { BusinessHour } from '../../types';
import BusinessHoursRow from '../BusinessHoursRow/BusinessHoursRow';

type BusinessHourField = 'startTime' | 'endTime' | 'isClosed';

interface BusinessHoursSectionProps {
  title: string;
  weekdayOrder: number[];
  weekdayLabels: Record<number, string>;
  businessHours: BusinessHour[];
  error: string | null;
  saving: boolean;
  onUpdate: (dayOfWeek: number, field: BusinessHourField, value: string | boolean) => void;
  onSave: () => void;
}

export default function BusinessHoursSection({
  title,
  weekdayOrder,
  weekdayLabels,
  businessHours,
  error,
  saving,
  onUpdate,
  onSave,
}: BusinessHoursSectionProps) {
  return (
    <div className="mb-8 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
      <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">{title}</h2>
      {error && (
        <div className="mb-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      <div className="space-y-3">
        {weekdayOrder.map((dayOfWeek) => {
          const entry =
            businessHours.find((item) => item.dayOfWeek === dayOfWeek) ?? {
              dayOfWeek,
              startTime: '09:00',
              endTime: '18:00',
              isClosed: false,
            };
          return (
            <BusinessHoursRow
              key={dayOfWeek}
              dayOfWeek={dayOfWeek}
              label={weekdayLabels[dayOfWeek]}
              entry={entry}
              onUpdate={onUpdate}
            />
          );
        })}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? 'Zapisywanie...' : 'Zapisz godziny'}
        </button>
      </div>
    </div>
  );
}
