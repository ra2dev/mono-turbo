import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Card } from '../'

describe('Card', () => {
  test('renders its title as a heading', () => {
    render(<Card title="Shared library">body</Card>)
    expect(
      screen.getByRole('heading', { name: 'Shared library' })
    ).toBeVisible()
  })

  test('renders its children', () => {
    render(<Card title="t">card body</Card>)
    expect(screen.getByText('card body')).toBeInTheDocument()
  })

  test('omits the heading when no title is given', () => {
    render(<Card>body only</Card>)
    expect(screen.queryByRole('heading')).toBeNull()
  })

  test('merges a caller-supplied className', () => {
    render(<Card className="extra">body</Card>)
    expect(screen.getByText('body').parentElement).toHaveClass('extra')
  })
})
