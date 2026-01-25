/**
 * PageLayout component
 * Provides consistent page structure with header and content area
 */

import type { ReactNode } from 'react'
import DarkModeToggle from '../../DarkModeToggle/DarkModeToggle'

interface PageLayoutProps {
  title: string
  subtitle?: string
  children: ReactNode
  headerActions?: ReactNode
}

export default function PageLayout({ title, subtitle, children, headerActions }: PageLayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-4 sm:py-6 md:py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white">
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
            )}
          </div>
          <div className="flex gap-2 sm:gap-4 items-center w-full sm:w-auto">
            <DarkModeToggle />
            {headerActions}
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}
