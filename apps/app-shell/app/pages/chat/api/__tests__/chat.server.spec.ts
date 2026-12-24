import { describe, expect, test } from 'vitest'
import type { Conversation } from '../../model/types'
import { createChatStore, mockReply } from '../chat.server'

const seed: Conversation[] = [
  {
    id: 'one',
    title: 'First',
    messages: [{ id: 'one-1', role: 'user', text: 'Hi' }],
  },
  { id: 'two', title: 'Second', messages: [] },
]

function thrownBy(fn: () => unknown) {
  try {
    fn()
  } catch (error) {
    return error
  }
  throw new Error('expected the function to throw')
}

describe('chat store', () => {
  test('lists conversations without their messages', () => {
    expect(createChatStore(seed).list()).toEqual([
      { id: 'one', title: 'First' },
      { id: 'two', title: 'Second' },
    ])
  })

  test('throws a 404 for an unknown conversation', () => {
    expect(thrownBy(() => createChatStore(seed).get('nope'))).toMatchObject({
      data: 'Conversation not found',
      init: { status: 404 },
    })
  })

  test('throws a 404 when no id is given', () => {
    expect(thrownBy(() => createChatStore(seed).get(undefined))).toMatchObject({
      init: { status: 404 },
    })
  })

  test('appends the message and its mocked reply', () => {
    const store = createChatStore(seed)
    store.send('two', 'Hello')

    expect(store.get('two').messages).toEqual([
      { id: 'two-1', role: 'user', text: 'Hello' },
      { id: 'two-2', role: 'assistant', text: mockReply('Hello') },
    ])
  })

  test('does not change the data it was created from', () => {
    createChatStore(seed).send('two', 'Hello')

    expect(seed[1]?.messages).toEqual([])
  })

  test('refuses to send to an unknown conversation', () => {
    expect(
      thrownBy(() => createChatStore(seed).send('nope', 'Hello'))
    ).toMatchObject({ init: { status: 404 } })
  })
})
