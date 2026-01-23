interface ToastProps {
  message: string;
  variant?: 'success' | 'error';
  onClose?: () => void;
}

export default function Toast({ message, variant = 'success', onClose }: ToastProps) {
  const baseStyles =
    'flex items-start gap-3 rounded-lg px-4 py-3 text-sm shadow-lg border';
  const variantStyles =
    variant === 'success'
      ? 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-100 dark:border-emerald-500/40'
      : 'bg-red-50 text-red-900 border-red-200 dark:bg-red-900/20 dark:text-red-100 dark:border-red-500/40';

  return (
    <div className="fixed right-6 top-6 z-50">
      <div className={`${baseStyles} ${variantStyles}`}>
        <span className="flex-1">{message}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold opacity-70 transition-opacity hover:opacity-100"
          >
            x
          </button>
        )}
      </div>
    </div>
  );
}
