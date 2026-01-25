/**
 * Card component
 * Consistent card styling for content containers
 */

import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

export default function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 sm:p-6 md:p-8 ${className}`}
    >
      {children}
    </div>
  )
}
