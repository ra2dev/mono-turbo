import { render, screen } from '@testing-library/react'
import { createRoutesStub, Outlet } from 'react-router'
import { describe, expect, test, vi } from 'vitest'
import Translate, { ErrorBoundary, loader } from '../ui/translate.route'

// Mirrors how the app mounts the page: under a prefix it does not know, and
// below a root route that carries the preferences.
function renderAt(path: string, language = 'en') {
  const Stub = createRoutesStub([
    {
      id: 'root',
      path: '/',
      Component: Outlet,
      loader: () => ({ preferences: { theme: 'system', language } }),
      children: [
        { path: 'anywhere', Component: Translate, ErrorBoundary, loader },
      ],
    },
  ])
  render(<Stub initialEntries={[path]} />)
}

describe('translate route', () => {
  test('renders the result of a URL with text and languages', async () => {
    renderAt('/anywhere?text=hello&from=en&to=de')

    expect(
      await screen.findByRole('region', { name: 'Result' })
    ).toHaveTextContent('Hallo')
    expect(screen.getByLabelText('Text')).toHaveValue('hello')
    expect(screen.getByLabelText('To')).toHaveValue('de')
  })

  test('renders no result without text', async () => {
    renderAt('/anywhere?to=de')

    expect(await screen.findByLabelText('Text')).toHaveValue('')
    expect(screen.queryByRole('region', { name: 'Result' })).toBeNull()
  })

  test('renders no result until a target is in the URL', async () => {
    renderAt('/anywhere?text=hello')

    expect(await screen.findByLabelText('Text')).toHaveValue('hello')
    expect(screen.queryByRole('region', { name: 'Result' })).toBeNull()
  })

  test('offers the preferred language as the target', async () => {
    renderAt('/anywhere', 'pt')

    expect(await screen.findByLabelText('To')).toHaveValue('pt')
  })

  test('lets the URL win over the preferred language', async () => {
    renderAt('/anywhere?text=hello&to=fr', 'pt')

    expect(await screen.findByLabelText('To')).toHaveValue('fr')
  })

  test('is a plain GET form, so it works without JavaScript', async () => {
    renderAt('/anywhere')

    const form = (
      await screen.findByRole('button', { name: 'Translate' })
    ).closest('form')
    expect(form).toHaveAttribute('method', 'get')
  })

  test('explains an unsupported language through the error boundary', async () => {
    renderAt('/anywhere?text=hello&to=xx')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That language is not supported.'
    )
  })

  test('leaves an unexpected error to the boundary above', async () => {
    // React logs every error that a boundary catches.
    vi.spyOn(console, 'error').mockReturnValue()
    const Stub = createRoutesStub([
      {
        path: '/',
        ErrorBoundary: () => <p>Handled above</p>,
        children: [
          {
            path: 'anywhere',
            Component: Translate,
            ErrorBoundary,
            loader: () => {
              throw new Error('boom')
            },
          },
        ],
      },
    ])
    render(<Stub initialEntries={['/anywhere']} />)

    expect(await screen.findByText('Handled above')).toBeVisible()
  })
})
