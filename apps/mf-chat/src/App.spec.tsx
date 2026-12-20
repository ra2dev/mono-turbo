import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, test } from 'vitest'
import App from './App'
import type { ChatLoaderData } from './contract'
import loader from './loader'

// Mirrors how the host mounts the remote: a splat route at /chat.
async function renderAt(path: string) {
  const data: ChatLoaderData = await loader({
    request: new Request(`http://host${path}`),
    params: { '*': path.replace('/chat', '').replace(/^\//, '') },
  })
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<App basePath="/chat" data={data} />} path="chat/*" />
      </Routes>
    </MemoryRouter>
  )
}

describe('chat App', () => {
  test('lists the conversations and invites a choice', async () => {
    await renderAt('/chat')
    expect(screen.getByRole('link', { name: 'Pasta for four' })).toBeVisible()
    expect(screen.getByText('Select a conversation.')).toBeVisible()
  })

  test('shows the conversation named in the URL', async () => {
    await renderAt('/chat/lisbon')
    expect(
      screen.getByRole('heading', { name: 'A weekend in Lisbon' })
    ).toBeVisible()
    expect(screen.getByText(/tram 28/)).toBeVisible()
  })

  test('reports an unknown conversation', async () => {
    await renderAt('/chat/nope')
    expect(screen.getByText('Conversation not found.')).toBeVisible()
  })

  test('sends a message and shows the mocked reply', async () => {
    await renderAt('/chat/welcome')
    await userEvent.type(screen.getByLabelText('Message'), 'Hello there')
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(screen.getByText('Hello there')).toBeVisible()
    expect(
      await screen.findByText('You said "Hello there". This is a mocked reply.')
    ).toBeVisible()
  })

  test('ignores a blank message', async () => {
    await renderAt('/chat/welcome')
    await userEvent.type(screen.getByLabelText('Message'), '   ')
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(screen.getAllByRole('listitem').length).toBe(3 + 1)
  })
})
