/**
 * Toast management hook
 * Provides consistent toast notification handling across the application
 */

import { useState, useEffect, useCallback } from 'react'

export type ToastVariant = 'success' | 'error'

export interface ToastState {
  message: string
  variant: ToastVariant
}

export interface UseToastOptions {
  duration?: number
  onToast?: (message: string, variant: ToastVariant) => void
}

export interface UseToastReturn {
  toast: ToastState | null
  showToast: (message: string, variant: ToastVariant) => void
  hideToast: () => void
}

const DEFAULT_DURATION = 3000

/**
 * Hook for managing toast notifications
 * Can delegate to parent toast handler or manage its own state
 */
export function useToast(options: UseToastOptions = {}): UseToastReturn {
  const { duration = DEFAULT_DURATION, onToast } = options
  const [toast, setToast] = useState<ToastState | null>(null)

  // Auto-dismiss toast after duration
  useEffect(() => {
    if (!toast) return undefined

    const timer = window.setTimeout(() => setToast(null), duration)
    return () => window.clearTimeout(timer)
  }, [toast, duration])

  const showToast = useCallback(
    (message: string, variant: ToastVariant) => {
      // Delegate to parent handler if provided
      if (onToast) {
        onToast(message, variant)
        return
      }
      setToast({ message, variant })
    },
    [onToast],
  )

  const hideToast = useCallback(() => {
    setToast(null)
  }, [])

  return { toast, showToast, hideToast }
}

export default useToast
