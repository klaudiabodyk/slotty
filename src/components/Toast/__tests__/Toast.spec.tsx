/**
 * Tests for Toast component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import Toast from '../Toast'

describe('Toast', () => {
  it('renders message', () => {
    render(<Toast message="Test message" />)
    expect(screen.getByText('Test message')).toBeInTheDocument()
  })

  it('applies success variant styles by default', () => {
    const { container } = render(<Toast message="Success" />)
    const toast = container.querySelector('.bg-emerald-50')
    expect(toast).toBeInTheDocument()
  })

  it('applies error variant styles', () => {
    const { container } = render(<Toast message="Error" variant="error" />)
    const toast = container.querySelector('.bg-red-50')
    expect(toast).toBeInTheDocument()
  })

  it('renders success icon for success variant', () => {
    render(<Toast message="Success" variant="success" />)
    const svg = document.querySelector('svg')
    expect(svg?.classList.contains('text-emerald-600')).toBe(true)
  })

  it('renders error icon for error variant', () => {
    render(<Toast message="Error" variant="error" />)
    const svg = document.querySelector('svg')
    expect(svg?.classList.contains('text-red-600')).toBe(true)
  })

  it('renders close button when onClose is provided', () => {
    const onClose = vi.fn()
    render(<Toast message="Test" onClose={onClose} />)
    expect(screen.getByText('OK')).toBeInTheDocument()
  })

  it('does not render close button when onClose is not provided', () => {
    render(<Toast message="Test" />)
    expect(screen.queryByText('OK')).not.toBeInTheDocument()
  })

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn()
    render(<Toast message="Test" onClose={onClose} />)

    fireEvent.click(screen.getByText('OK'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('has backdrop overlay', () => {
    const { container } = render(<Toast message="Test" />)
    const backdrop = container.querySelector('.bg-black\\/40')
    expect(backdrop).toBeInTheDocument()
  })

  it('applies animation class', () => {
    render(<Toast message="Test" />)
    const toast = screen.getByText('Test').closest('.animate-fade-in')
    expect(toast).toBeInTheDocument()
  })
})
