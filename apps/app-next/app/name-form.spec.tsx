import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, test } from 'vitest'
import { NameForm } from './name-form'

describe('NameForm', () => {
  test('renders the default greeting', () => {
    render(<NameForm />)
    expect(screen.getByTestId('greeting')).toHaveTextContent('Hello World')
  })

  test('greets the typed name via the shared Input', async () => {
    render(<NameForm />)
    await userEvent.type(screen.getByLabelText('Your name'), 'Ada')
    expect(screen.getByTestId('greeting')).toHaveTextContent('Hello Ada')
  })

  test('the shared Button resets the field', async () => {
    render(<NameForm />)
    const input = screen.getByLabelText('Your name')
    await userEvent.type(input, 'Ada')
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(input).toHaveValue('')
  })
})
