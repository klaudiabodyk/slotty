/**
 * Tests for Card component
 */

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import Card from '../Card/Card'

describe('Card', () => {
  it('renders children', () => {
    render(<Card>Card content</Card>)
    expect(screen.getByText('Card content')).toBeInTheDocument()
  })

  it('applies default styling', () => {
    const { container } = render(<Card>Content</Card>)
    const card = container.firstChild as Element
    expect(card.className).toContain('bg-white')
    expect(card.className).toContain('rounded-lg')
    expect(card.className).toContain('shadow-lg')
  })

  it('accepts additional className', () => {
    const { container } = render(<Card className="custom-class">Content</Card>)
    const card = container.firstChild as Element
    expect(card.className).toContain('custom-class')
  })

  it('renders complex children', () => {
    render(
      <Card>
        <h1>Title</h1>
        <p>Description</p>
      </Card>,
    )
    expect(screen.getByText('Title')).toBeInTheDocument()
    expect(screen.getByText('Description')).toBeInTheDocument()
  })
})
