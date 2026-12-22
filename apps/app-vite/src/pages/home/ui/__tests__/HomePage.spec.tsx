import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { HomePage } from '../HomePage'

describe('HomePage', () => {
  test('renders the greeting', () => {
    render(<HomePage />)
    expect(screen.getByTestId('greeting')).toHaveTextContent('Hello World')
  })

  test('renders the shared Card from @repo/ui', () => {
    render(<HomePage />)
    expect(
      screen.getByRole('heading', { name: 'Shared library' })
    ).toBeVisible()
  })

  test('renders the shared video editor', () => {
    render(<HomePage />)
    expect(screen.getByLabelText('Video file')).toBeVisible()
  })

  test('greets the typed name', async () => {
    render(<HomePage />)
    await userEvent.type(screen.getByLabelText('Your name'), 'Ada')
    expect(screen.getByTestId('greeting')).toHaveTextContent('Hello Ada')
  })

  test('the shared Button resets the greeting', async () => {
    render(<HomePage />)
    await userEvent.type(screen.getByLabelText('Your name'), 'Ada')
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(screen.getByTestId('greeting')).toHaveTextContent('Hello World')
  })
})
