import { useEffect, useRef, useState } from 'react'
import { Outlet, Route, Routes } from 'react-router'
import { ConversationList } from './ConversationList'
import { ConversationView } from './ConversationView'
import styles from './chat.module.css'
import type { ChatAppProps, Message } from './contract'
import { mockReply } from './mock'

const REPLY_DELAY_MS = 300

export default function App({ data, basePath }: ChatAppProps) {
  const [sent, setSent] = useState<Record<string, Message[]>>({})
  const counter = useRef(0)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())

  useEffect(() => {
    const pending = timers.current
    return () => {
      for (const timer of pending) clearTimeout(timer)
    }
  }, [])

  function append(conversationId: string, role: Message['role'], text: string) {
    counter.current += 1
    const message = { id: `local-${counter.current}`, role, text }
    setSent((current) => ({
      ...current,
      [conversationId]: [...(current[conversationId] ?? []), message],
    }))
  }

  function send(conversationId: string, text: string) {
    append(conversationId, 'user', text)
    const timer = setTimeout(() => {
      timers.current.delete(timer)
      append(conversationId, 'assistant', mockReply(text))
    }, REPLY_DELAY_MS)
    timers.current.add(timer)
  }

  return (
    <Routes>
      <Route
        element={
          <div className={styles.chat}>
            <ConversationList
              basePath={basePath}
              conversations={data.conversations}
            />
            <div>
              <Outlet />
            </div>
          </div>
        }
      >
        <Route element={<p>Select a conversation.</p>} index />
        <Route
          element={
            <ConversationView
              conversation={data.conversation}
              onSend={send}
              sent={sent[data.conversation?.id ?? ''] ?? []}
            />
          }
          path=":conversationId"
        />
      </Route>
    </Routes>
  )
}
