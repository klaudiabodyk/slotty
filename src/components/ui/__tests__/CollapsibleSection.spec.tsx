/**
 * Tests for CollapsibleSection component
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CollapsibleSection from '../CollapsibleSection/CollapsibleSection'

vi.mock('../../InfoTooltip/InfoTooltip', () => ({
  default: ({ content }: { content: string }) => <span data-testid="tooltip">{content}</span>,
}))

describe('CollapsibleSection', () => {
  const defaultProps = {
    title: 'Test Section',
    isExpanded: false,
    onToggle: vi.fn(),
    children: <div>Section content</div>,
  }

  it('renders title', () => {
    render(<CollapsibleSection {...defaultProps} />)
    expect(screen.getByText('Test Section')).toBeInTheDocument()
  })

  it('renders tooltip when provided', () => {
    render(<CollapsibleSection {...defaultProps} tooltip="Help text" />)
    expect(screen.getByTestId('tooltip')).toHaveTextContent('Help text')
  })

  it('does not render tooltip when not provided', () => {
    render(<CollapsibleSection {...defaultProps} />)
    expect(screen.queryByTestId('tooltip')).not.toBeInTheDocument()
  })

  it('hides content when collapsed', () => {
    render(<CollapsibleSection {...defaultProps} isExpanded={false} />)
    expect(screen.queryByText('Section content')).not.toBeInTheDocument()
  })

  it('shows content when expanded', () => {
    render(<CollapsibleSection {...defaultProps} isExpanded={true} />)
    expect(screen.getByText('Section content')).toBeInTheDocument()
  })

  it('calls onToggle when header is clicked', () => {
    const onToggle = vi.fn()
    render(<CollapsibleSection {...defaultProps} onToggle={onToggle} />)

    fireEvent.click(screen.getByText('Test Section'))
    expect(onToggle).toHaveBeenCalledTimes(1)
  })

  it('applies overflow hidden by default', () => {
    const { container } = render(<CollapsibleSection {...defaultProps} />)
    const section = container.firstChild
    expect(section).toHaveClass('overflow-hidden')
  })

  it('applies overflow visible when specified', () => {
    const { container } = render(<CollapsibleSection {...defaultProps} overflow="visible" />)
    const section = container.firstChild
    expect(section).toHaveClass('overflow-visible')
  })

  it('rotates chevron icon when expanded', () => {
    const { rerender } = render(<CollapsibleSection {...defaultProps} isExpanded={false} />)

    const svg = document.querySelector('svg')
    expect(svg?.classList.contains('rotate-180')).toBe(false)

    rerender(<CollapsibleSection {...defaultProps} isExpanded={true} />)
    const expandedSvg = document.querySelector('svg')
    expect(expandedSvg?.classList.contains('rotate-180')).toBe(true)
  })

  it('renders complex children', () => {
    render(
      <CollapsibleSection {...defaultProps} isExpanded={true}>
        <div>
          <h3>Nested title</h3>
          <p>Nested paragraph</p>
        </div>
      </CollapsibleSection>,
    )
    expect(screen.getByText('Nested title')).toBeInTheDocument()
    expect(screen.getByText('Nested paragraph')).toBeInTheDocument()
  })
})
