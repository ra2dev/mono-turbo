import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import App from './App'

describe('App', () => {
  test('renders the shared Card from @repo/ui', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { name: 'Shared library' })
    ).toBeVisible()
  })

  test('renders the shared Button from @repo/ui', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument()
  })

  test('Reset clears the shared Input', async () => {
    render(<App />)
    const input = screen.getByLabelText('Your name')
    await userEvent.type(input, 'Ada')
    expect(input).toHaveValue('Ada')

    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(input).toHaveValue('')
  })
})
