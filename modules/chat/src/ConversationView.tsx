import { Button, Input } from '@repo/ui'
import { type FormEvent, useState } from 'react'
import styles from './chat.module.css'
import type { Conversation, Message } from './contract'

export function ConversationView({
  conversation,
  sent,
  onSend,
}: {
  conversation: Conversation | null
  /** Messages exchanged in this browser session, after the server-loaded ones. */
  sent: Message[]
  onSend: (conversationId: string, text: string) => void
}) {
  const [draft, setDraft] = useState('')

  if (!conversation) return <p>Conversation not found.</p>

  function submit(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || !conversation) return
    onSend(conversation.id, text)
    setDraft('')
  }

  return (
    <section aria-label={conversation.title}>
      <h2 className={styles.title}>{conversation.title}</h2>
      <ul aria-live="polite" className={styles.messages}>
        {[...conversation.messages, ...sent].map((message) => (
          <li
            className={`${styles.message} ${styles[message.role]}`}
            key={message.id}
          >
            {message.text}
          </li>
        ))}
      </ul>
      <form className={styles.composer} onSubmit={submit}>
        <Input
          label="Message"
          onChange={(event) => setDraft(event.target.value)}
          value={draft}
        />
        <Button htmlType="submit">Send</Button>
      </form>
    </section>
  )
}
