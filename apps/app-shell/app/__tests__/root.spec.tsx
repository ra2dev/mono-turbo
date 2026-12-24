import { render, screen } from '@testing-library/react'
import { createRoutesStub, RouterContextProvider } from 'react-router'
import { describe, expect, test } from 'vitest'
import { serializePreferences } from '../entities/preferences/index.server'
import Root, { ErrorBoundary, loader } from '../root'

function renderAt(path: string, language = 'en') {
  const Stub = createRoutesStub([
    {
      id: 'root',
      path: '/',
      Component: Root,
      ErrorBoundary,
      loader: () => ({ preferences: { theme: 'system', language } }),
      children: [
        {
          path: 'broken',
          Component: () => null,
          loader: () => {
            throw new Error('secret detail')
          },
        },
      ],
    },
  ])
  render(<Stub initialEntries={[path]} />)
}

describe('root ErrorBoundary', () => {
  test('says that a URL no route matches was not found', async () => {
    renderAt('/nope')

    expect(
      await screen.findByRole('heading', { name: 'Page not found' })
    ).toBeVisible()
  })

  test('hides the details of an unexpected error', async () => {
    renderAt('/broken')

    expect(
      await screen.findByRole('heading', { name: 'Something went wrong' })
    ).toBeVisible()
    expect(screen.queryByText(/secret detail/)).toBeNull()
  })

  test('uses the preferred language', async () => {
    renderAt('/broken', 'de')

    expect(
      await screen.findByRole('heading', { name: 'Etwas ist schiefgelaufen' })
    ).toBeVisible()
  })
})

test('the root loader returns the preferences in the cookie', async () => {
  const preferences = { theme: 'dark', language: 'pt' } as const
  const cookie = (await serializePreferences(preferences)).split(';')[0] ?? ''

  expect(
    await loader({
      request: new Request('http://localhost/', {
        headers: { Cookie: cookie },
      }),
      url: new URL('http://localhost/'),
      params: {},
      pattern: '/',
      context: new RouterContextProvider(),
    })
  ).toEqual({ preferences, user: null })
})
