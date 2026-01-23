import { useEffect, useState } from 'react';

interface OnboardingCalloutProps {
  storageKey: string;
  title: string;
  description: string;
  ctaLabel: string;
}

export default function OnboardingCallout({
  storageKey,
  title,
  description,
  ctaLabel,
}: OnboardingCalloutProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const dismissed = window.localStorage.getItem(storageKey) === '1';
    setIsVisible(!dismissed);
  }, [storageKey]);

  const handleDismiss = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(storageKey, '1');
    }
    setIsVisible(false);
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div className="rounded-lg border border-purple-200 bg-purple-50 p-4 text-purple-900 shadow-sm dark:border-purple-500/40 dark:bg-purple-900/20 dark:text-purple-100">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold">{title}</p>
          <p className="text-sm text-purple-800 dark:text-purple-200">{description}</p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          className="shrink-0 rounded-md bg-purple-600 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-400"
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  );
}
