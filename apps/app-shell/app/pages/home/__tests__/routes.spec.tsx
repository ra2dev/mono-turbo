import { fireEvent, render, screen } from '@testing-library/react'
import { createRoutesStub } from 'react-router'
import { expect, test } from 'vitest'
import Home from '../ui/home.route'

test('Home counts clicks', () => {
  const Stub = createRoutesStub([{ path: '/', Component: Home }])
  render(<Stub />)

  fireEvent.click(screen.getByRole('button', { name: 'Counter: 0' }))

  expect(screen.getByRole('button', { name: 'Counter: 1' })).toBeVisible()
})
