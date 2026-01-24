interface ToastProps {
  message: string;
  variant?: 'success' | 'error';
  onClose?: () => void;
}

export default function Toast({ message, variant = 'success', onClose }: ToastProps) {
  const baseStyles =
    'flex flex-col items-center justify-center gap-4 rounded-2xl px-8 py-6 text-lg sm:text-xl font-medium shadow-2xl border-2 max-w-md w-full mx-4 text-center';
  const variantStyles =
    variant === 'success'
      ? 'bg-emerald-50 text-emerald-900 border-emerald-300 dark:bg-emerald-900/90 dark:text-emerald-100 dark:border-emerald-500/80'
      : 'bg-red-50 text-red-900 border-red-300 dark:bg-red-900/90 dark:text-red-100 dark:border-red-500/80';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
      {/* Backdrop - półprzezroczyste tło */}
      <div className="absolute inset-0 bg-black/40 dark:bg-black/60" />
      <div className={`${baseStyles} ${variantStyles} pointer-events-auto animate-fade-in relative z-10`}>
        <div className="flex items-center justify-center gap-3 w-full">
          {variant === 'success' ? (
            <svg
              className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-600 dark:text-emerald-400 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          ) : (
            <svg
              className="w-8 h-8 sm:w-10 sm:h-10 text-red-600 dark:text-red-400 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          )}
          <span className="flex-1">{message}</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-2 px-6 py-2 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-lg font-semibold text-base hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors min-h-[44px] border border-gray-300 dark:border-gray-600"
          >
            OK
          </button>
        )}
      </div>
    </div>
  );
}
