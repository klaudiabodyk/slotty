/**
 * Tests for useToast hook
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useToast } from '../useToast'

describe('useToast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts with null toast', () => {
    const { result } = renderHook(() => useToast())
    expect(result.current.toast).toBeNull()
  })

  it('shows toast with message and variant', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.showToast('Test message', 'success')
    })

    expect(result.current.toast).toEqual({
      message: 'Test message',
      variant: 'success',
    })
  })

  it('shows error toast', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.showToast('Error occurred', 'error')
    })

    expect(result.current.toast).toEqual({
      message: 'Error occurred',
      variant: 'error',
    })
  })

  it('hides toast manually', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.showToast('Test message', 'success')
    })

    expect(result.current.toast).not.toBeNull()

    act(() => {
      result.current.hideToast()
    })

    expect(result.current.toast).toBeNull()
  })

  it('auto-dismisses toast after default duration', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.showToast('Test message', 'success')
    })

    expect(result.current.toast).not.toBeNull()

    act(() => {
      vi.advanceTimersByTime(3000)
    })

    expect(result.current.toast).toBeNull()
  })

  it('respects custom duration', () => {
    const { result } = renderHook(() => useToast({ duration: 5000 }))

    act(() => {
      result.current.showToast('Test message', 'success')
    })

    act(() => {
      vi.advanceTimersByTime(3000)
    })

    expect(result.current.toast).not.toBeNull()

    act(() => {
      vi.advanceTimersByTime(2000)
    })

    expect(result.current.toast).toBeNull()
  })

  it('delegates to onToast callback when provided', () => {
    const onToast = vi.fn()
    const { result } = renderHook(() => useToast({ onToast }))

    act(() => {
      result.current.showToast('Test message', 'success')
    })

    expect(onToast).toHaveBeenCalledWith('Test message', 'success')
    expect(result.current.toast).toBeNull() // Local state not updated
  })

  it('replaces existing toast with new one', () => {
    const { result } = renderHook(() => useToast())

    act(() => {
      result.current.showToast('First message', 'success')
    })

    act(() => {
      result.current.showToast('Second message', 'error')
    })

    expect(result.current.toast).toEqual({
      message: 'Second message',
      variant: 'error',
    })
  })
})
