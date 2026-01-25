/**
 * CollapsibleSection component
 * Reusable expandable/collapsible section with consistent styling
 */

import type { ReactNode } from 'react'
import InfoTooltip from '../../InfoTooltip/InfoTooltip'

interface CollapsibleSectionProps {
  title: string
  tooltip?: string
  isExpanded: boolean
  onToggle: () => void
  children: ReactNode
  overflow?: 'hidden' | 'visible'
}

export default function CollapsibleSection({
  title,
  tooltip,
  isExpanded,
  onToggle,
  children,
  overflow = 'hidden',
}: CollapsibleSectionProps) {
  const overflowClass = overflow === 'visible' ? 'overflow-visible' : 'overflow-hidden'

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-lg ${overflowClass}`}>
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-4 sm:p-6 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-h-[44px]"
      >
        <h2 className="flex items-center gap-2 text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-200">
          <span>{title}</span>
          {tooltip && <InfoTooltip content={tooltip} />}
        </h2>
        <ChevronIcon isExpanded={isExpanded} />
      </button>
      {isExpanded && <div className="px-4 sm:px-6 pb-4 sm:pb-6">{children}</div>}
    </div>
  )
}

function ChevronIcon({ isExpanded }: { isExpanded: boolean }) {
  return (
    <svg
      className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform ${
        isExpanded ? 'rotate-180' : ''
      }`}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  )
}
