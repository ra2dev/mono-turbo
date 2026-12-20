import type { Conversation } from './contract'

export const conversations: Conversation[] = [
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
