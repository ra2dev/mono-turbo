import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test, vi } from 'vitest'
import { Button } from '../'

describe('Button', () => {
  test('renders its children', () => {
    render(<Button>TEST BTN</Button>)
    expect(screen.getByRole('button', { name: 'TEST BTN' })).toBeInTheDocument()
  })

  test('defaults to type="button"', () => {
    render(<Button>Submit</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
  })

  test('honours htmlType', () => {
    render(<Button htmlType="submit">Go</Button>)
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit')
  })

  test('applies the CSS-module class for its variant', () => {
    render(<Button variant="secondary">Cancel</Button>)
    const button = screen.getByRole('button')
    // Scoped class names are hashed, so assert on count rather than value.
    expect(button.className.split(' ')).toHaveLength(2)
  })

  test('calls onClick', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Click</Button>)
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  test('does not fire onClick when disabled', async () => {
    const onClick = vi.fn()
    render(
      <Button disabled onClick={onClick}>
        Click
      </Button>
    )
    await userEvent.click(screen.getByRole('button'))
    expect(onClick).not.toHaveBeenCalled()
  })
})
