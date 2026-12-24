import { render, waitFor, within } from '@testing-library/react'
import { createRoutesStub } from 'react-router'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { RootLoaderData } from '../entities/preferences'
import Root, { Layout } from '../root'

// jsdom does not implement scrolling, which `ScrollRestoration` does on load.
beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockReturnValue()
})

// The layout renders `<html>`, so it takes the place of the whole document.
async function renderDocument(
  path: string,
  preferences: RootLoaderData['preferences'],
  user: { name: string } | null = { name: 'Ada' }
) {
  const Stub = createRoutesStub([
    {
      id: 'root',
      path: '/',
      Component: () => (
        <Layout>
          <Root />
        </Layout>
      ),
      loader: () => ({ preferences, user }),
      children: [{ path: 'chat', Component: () => <p>Chat page</p> }],
    },
  ])
  render(<Stub initialEntries={[path]} />, { container: document })
  await waitFor(() => expect(document.body).toHaveTextContent('Chat page'))
  return within(document.body)
}

describe('Layout', () => {
  test('puts the preferences on the html element', async () => {
    await renderDocument('/chat', { theme: 'dark', language: 'de' })

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark')
    expect(document.documentElement).toHaveAttribute('lang', 'de')
  })

  test('links to home in the preferred language and to each page', async () => {
    const page = await renderDocument('/chat', {
      theme: 'dark',
      language: 'de',
    })

    expect(page.getByRole('link', { name: 'Startseite' })).toHaveAttribute(
      'href',
      '/'
    )
    expect(page.getByRole('link', { name: 'Translate' })).toHaveAttribute(
      'href',
      '/translate'
    )
  })

  test('marks only the current page and renders it', async () => {
    const page = await renderDocument('/chat', {
      theme: 'system',
      language: 'en',
    })

    expect(page.getByText('Chat page')).toBeInTheDocument()
    expect(page.getByRole('link', { current: 'page' })).toHaveTextContent(
      'Chat'
    )
  })

  test('offers no navigation to a visitor who is not signed in', async () => {
    const page = await renderDocument(
      '/chat',
      { theme: 'system', language: 'en' },
      null
    )

    expect(page.queryByRole('navigation')).toBeNull()
    expect(page.queryByRole('button', { name: 'Sign out' })).toBeNull()
  })
})
