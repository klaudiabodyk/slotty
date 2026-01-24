interface AdminHeaderProps {
  title: string;
  onBack: () => void;
  onLogout: () => void;
  backLabel: string;
  logoutLabel: string;
}

export default function AdminHeader({
  title,
  onBack,
  onLogout,
  backLabel,
  logoutLabel,
}: AdminHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">{title}</h1>
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 w-full sm:w-auto">
        <button
          onClick={onBack}
          className="w-full sm:w-auto px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg transition-colors min-h-[44px] text-base"
        >
          {backLabel}
        </button>
        <button
          onClick={onLogout}
          className="w-full sm:w-auto px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors min-h-[44px] text-base"
        >
          {logoutLabel}
        </button>
      </div>
    </div>
  );
}
