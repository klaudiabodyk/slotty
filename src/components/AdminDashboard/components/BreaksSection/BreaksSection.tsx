import type { BreakTime, BusinessHour } from '../../types';
import BreakItem from '../BreakItem/BreakItem';
import BreaksActions from '../BreaksActions/BreaksActions';
import ScheduleWarnings from '../ScheduleWarnings/ScheduleWarnings';

interface BreaksSectionProps {
  title: string;
  scheduleDate: string;
  onScheduleDateChange: (value: string) => void;
  scheduleBusinessHours: BusinessHour | null;
  scheduleWarnings: string[];
  scheduleBreaks: BreakTime[];
  isBusinessClosed: boolean;
  scheduleError: string | null;
  isSaveDisabled: boolean;
  saving: boolean;
  onAddBreak: (duration: number) => void;
  onUpdateBreak: (index: number, field: 'startTime' | 'endTime', value: string) => void;
  onRemoveBreak: (index: number) => void;
  onSave: () => void;
}

export default function BreaksSection({
  title,
  scheduleDate,
  onScheduleDateChange,
  scheduleBusinessHours,
  scheduleWarnings,
  scheduleBreaks,
  isBusinessClosed,
  scheduleError,
  isSaveDisabled,
  saving,
  onAddBreak,
  onUpdateBreak,
  onRemoveBreak,
  onSave,
}: BreaksSectionProps) {
  return (
    <div className="mb-8 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
      <h2 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">{title}</h2>
      {scheduleError && (
        <div className="mb-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {scheduleError}
        </div>
      )}
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col">
          <label className="text-xs text-gray-600 dark:text-gray-400">Data</label>
          <input
            type="date"
            value={scheduleDate}
            onChange={(event) => onScheduleDateChange(event.target.value)}
            className="px-2 py-1 border rounded dark:bg-gray-700 dark:border-gray-600 dark:text-white text-sm"
          />
        </div>
        {scheduleBusinessHours && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {scheduleBusinessHours.isClosed
              ? 'Salon zamknięty w tym dniu.'
              : `Godziny otwarcia: ${scheduleBusinessHours.startTime}–${scheduleBusinessHours.endTime}`}
          </p>
        )}
      </div>
      <ScheduleWarnings warnings={scheduleWarnings} />
      <div className="mt-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Przerwy</h3>
        <BreaksActions disabled={isBusinessClosed} onAddBreak={onAddBreak} />
      </div>
      {scheduleBreaks.length === 0 && (
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Brak przerw w tym dniu.</p>
      )}
      <div className="mt-2 space-y-2">
        {scheduleBreaks.map((pause, index) => (
          <BreakItem
            key={`${pause.startTime}-${index}`}
            breakTime={pause}
            index={index}
            disabled={isBusinessClosed}
            onUpdate={onUpdateBreak}
            onRemove={onRemoveBreak}
          />
        ))}
      </div>
      <div className="mt-4 flex justify-end">
        <button
          onClick={onSave}
          disabled={isSaveDisabled || saving}
          className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 disabled:opacity-60"
        >
          {saving ? 'Zapisywanie…' : 'Zapisz przerwy'}
        </button>
      </div>
    </div>
  );
}
