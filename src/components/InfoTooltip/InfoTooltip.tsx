interface InfoTooltipProps {
  content: string;
}

export default function InfoTooltip({ content }: InfoTooltipProps) {
  return (
    <span className="relative inline-flex items-center group">
      <svg
        className="w-4 h-4 text-gray-400 dark:text-gray-500"
        viewBox="0 0 20 20"
        fill="currentColor"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-4a1 1 0 100 2 1 1 0 000-2zm-1 4a1 1 0 012 0v4a1 1 0 11-2 0v-4z"
          clipRule="evenodd"
        />
      </svg>
      <span className="sr-only">{content}</span>
      <span className="pointer-events-none absolute left-1/2 top-0 z-50 w-56 -translate-x-1/2 -translate-y-full rounded-md bg-gray-900 px-3 py-2 text-xs text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100">
        {content}
      </span>
    </span>
  );
}
