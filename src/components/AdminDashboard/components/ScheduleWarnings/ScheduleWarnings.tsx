interface ScheduleWarningsProps {
  warnings: string[];
}

export default function ScheduleWarnings({ warnings }: ScheduleWarningsProps) {
  if (warnings.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-700">
      {warnings.map((warning, index) => (
        <p key={`${warning}-${index}`}>{warning}</p>
      ))}
    </div>
  );
}
