import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { Input } from '../'

describe('Input', () => {
  test('associates the label with the input', () => {
    render(<Input label="Email" />)
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  test('accepts typed text', async () => {
    render(<Input label="Email" />)
    const input = screen.getByLabelText('Email')
    await userEvent.type(input, 'hi@example.com')
    expect(input).toHaveValue('hi@example.com')
  })

  test('exposes an error to assistive tech', () => {
    render(<Input error="Required" label="Email" />)
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Required')
  })

  test('sets no aria-invalid when valid', () => {
    render(<Input label="Email" />)
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid')
  })
})
