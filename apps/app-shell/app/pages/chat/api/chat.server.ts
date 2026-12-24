import { data } from 'react-router'
import type { Conversation } from '../model/types'

const seed: Conversation[] = [
  {
    id: 'welcome',
    title: 'Getting started',
    messages: [
      {
        id: 'welcome-1',
        role: 'assistant',
        text: 'Hi! I am a mocked assistant. Ask me anything; my answers are canned.',
      },
    ],
  },
  {
    id: 'lisbon',
    title: 'A weekend in Lisbon',
    messages: [
      { id: 'lisbon-1', role: 'user', text: 'What should I see in Lisbon?' },
      {
        id: 'lisbon-2',
        role: 'assistant',
        text: 'Start with Alfama, then take tram 28 up to the castle.',
      },
    ],
  },
  {
    id: 'pasta',
    title: 'Pasta for four',
    messages: [
      { id: 'pasta-1', role: 'user', text: 'How much pasta for four people?' },
      {
        id: 'pasta-2',
        role: 'assistant',
        text: 'About 320 grams of dried pasta, or 80 grams per person.',
      },
    ],
  },
]

export function mockReply(text: string): string {
  return `You said "${text}". This is a mocked reply.`
}

// Conversations live in memory, so they reset when the server restarts.
export function createChatStore(initial: Conversation[]) {
  const conversations = new Map(
    initial.map((conversation) => [
      conversation.id,
      structuredClone(conversation),
    ])
  )

  function get(id: string | undefined): Conversation {
    const conversation = conversations.get(id ?? '')
    if (!conversation) {
      throw data('Conversation not found', { status: 404 })
    }
    return conversation
  }

  return {
    list: () =>
      [...conversations.values()].map(({ id, title }) => ({ id, title })),
    get,
    send(id: string | undefined, text: string) {
      const conversation = get(id)
      const { messages } = conversation
      messages.push(
        { id: `${conversation.id}-${messages.length + 1}`, role: 'user', text },
        {
          id: `${conversation.id}-${messages.length + 2}`,
          role: 'assistant',
          text: mockReply(text),
        }
      )
    },
  }
}

export const chat = createChatStore(seed)
