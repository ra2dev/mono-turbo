import { render, screen } from '@testing-library/react'
import { createRoutesStub, RouterContextProvider } from 'react-router'
import { describe, expect, test } from 'vitest'
import { chat } from './chat.server'
import Conversation, {
  action,
  ErrorBoundary,
  loader,
} from './routes/conversation'
import ChatIndex from './routes/index'
import ChatLayout, { loader as layoutLoader } from './routes/layout'

// Mirrors how the app mounts the module: under a prefix it does not know.
function renderAt(path: string) {
  const Stub = createRoutesStub([
    {
      path: '/anywhere',
      Component: ChatLayout,
      loader: layoutLoader,
      children: [
        { index: true, Component: ChatIndex },
        {
          path: ':conversationId',
          Component: Conversation,
          ErrorBoundary,
          loader,
          action,
        },
      ],
    },
  ])
  render(<Stub initialEntries={[path]} />)
}

function formRequest(fields: Record<string, string>) {
  return new Request('http://localhost/anywhere/welcome.data', {
    method: 'POST',
    body: new URLSearchParams(fields),
  })
}

const actionArgs = (request: Request) => ({
  request,
  url: new URL('http://localhost/anywhere/welcome'),
  params: { conversationId: 'welcome' },
  pattern: '/anywhere/:conversationId',
  context: new RouterContextProvider(),
})

describe('chat routes', () => {
  test('list the conversations and invite a choice', async () => {
    renderAt('/anywhere')

    expect(
      await screen.findByRole('link', { name: 'Pasta for four' })
    ).toBeVisible()
    expect(screen.getByText('Select a conversation.')).toBeVisible()
  })

  test('link to a conversation relative to where they are mounted', async () => {
    renderAt('/anywhere')

    expect(
      await screen.findByRole('link', { name: 'Pasta for four' })
    ).toHaveAttribute('href', '/anywhere/pasta')
  })

  test('show the conversation named in the URL', async () => {
    renderAt('/anywhere/lisbon')

    expect(
      await screen.findByRole('heading', { name: 'A weekend in Lisbon' })
    ).toBeVisible()
    expect(screen.getByText(/tram 28/)).toBeVisible()
  })

  test('render an unknown conversation through the error boundary', async () => {
    renderAt('/anywhere/nope')

    expect(await screen.findByText('Conversation not found.')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Pasta for four' })).toBeVisible()
  })
})

describe('conversation action', () => {
  test('stores the message and redirects to the conversation', async () => {
    const response = await action(
      actionArgs(formRequest({ message: ' Hello action ' }))
    )

    expect(response).toBeInstanceOf(Response)
    expect((response as Response).headers.get('Location')).toBe(
      '/anywhere/welcome'
    )
    expect(
      chat.get('welcome').messages.some(({ text }) => text === 'Hello action')
    ).toBe(true)
  })

  test('refuses a blank message with a 400', async () => {
    const result = await action(actionArgs(formRequest({ message: '   ' })))

    expect(result).toMatchObject({
      data: { error: 'Write a message first.' },
      init: { status: 400 },
    })
  })

  test('refuses a request without a message field', async () => {
    const result = await action(actionArgs(formRequest({})))

    expect(result).toMatchObject({ init: { status: 400 } })
  })
})
