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
    <div className="flex justify-between items-center mb-8">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{title}</h1>
      <div className="flex gap-4">
        <button
          onClick={onBack}
          className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg transition-colors"
        >
          {backLabel}
        </button>
        <button
          onClick={onLogout}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
        >
          {logoutLabel}
        </button>
      </div>
    </div>
  );
}
