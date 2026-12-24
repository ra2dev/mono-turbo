import { Button, Card } from '@repo/ui'
import { useState } from 'react'
import { useMessages } from './messages'

export default function Home() {
  const [count, setCount] = useState(0)
  const messages = useMessages()

  return (
    <main>
      <h1>{messages.homeTitle}</h1>
      <Card title={messages.homeCard}>
        <p>{messages.homeBody}</p>
        <Button onClick={() => setCount((value) => value + 1)}>
          {messages.counter}: {count}
        </Button>
      </Card>
    </main>
  )
}
