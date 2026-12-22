import { readPreferences } from '@repo/shell/preferences.server'
import { render, screen } from '@testing-library/react'
import { createRoutesStub, Outlet, RouterContextProvider } from 'react-router'
import { describe, expect, test } from 'vitest'
import Settings, { action, ErrorBoundary } from './routes/settings'

function renderWithRoot(preferences?: { theme: string; language: string }) {
  const Stub = createRoutesStub([
    {
      id: 'root',
      path: '/',
      Component: Outlet,
      loader: () => (preferences ? { preferences } : undefined),
      children: [{ path: 'anywhere', Component: Settings, ErrorBoundary }],
    },
  ])
  render(<Stub initialEntries={['/anywhere']} />)
}

function submit(fields: Record<string, string>) {
  return action({
    request: new Request('http://localhost/anywhere.data', {
      method: 'POST',
      body: new URLSearchParams(fields),
    }),
    url: new URL('http://localhost/anywhere'),
    params: {},
    pattern: '/anywhere',
    context: new RouterContextProvider(),
  })
}

function thrownBy(promise: Promise<unknown>) {
  return promise.then(
    () => {
      throw new Error('expected the promise to reject')
    },
    (error: unknown) => error
  )
}

describe('settings form', () => {
  test('shows the saved preferences', async () => {
    renderWithRoot({ theme: 'dark', language: 'de' })

    expect(await screen.findByRole('radio', { name: 'Dark' })).toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Language' })).toHaveValue('de')
  })

  test('falls back to the defaults without root data', async () => {
    renderWithRoot()

    expect(await screen.findByRole('radio', { name: 'System' })).toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Language' })).toHaveValue('en')
  })

  test('posts to its own URL, so it works without JavaScript', async () => {
    renderWithRoot()

    const form = (await screen.findByRole('button', { name: 'Save' })).closest(
      'form'
    )
    expect(form).toHaveAttribute('method', 'post')
  })
})

describe('settings action', () => {
  test('stores the choice in a cookie the root loader can read', async () => {
    const response = (await submit({
      theme: 'dark',
      language: 'pt',
    })) as Response

    expect(response.headers.get('Location')).toBe('/anywhere')
    const cookie = response.headers.get('Set-Cookie')?.split(';')[0]
    expect(cookie).toBeTruthy()
    expect(
      await readPreferences(
        new Request('http://localhost/', { headers: { Cookie: cookie ?? '' } })
      )
    ).toEqual({ theme: 'dark', language: 'pt' })
  })

  test('refuses a theme the form does not offer with a 400', async () => {
    expect(
      await thrownBy(submit({ theme: 'neon', language: 'en' }))
    ).toMatchObject({ init: { status: 400 } })
  })

  test('refuses a missing language with a 400', async () => {
    expect(await thrownBy(submit({ theme: 'dark' }))).toMatchObject({
      init: { status: 400 },
    })
  })
})
