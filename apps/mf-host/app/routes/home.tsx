import { Button, Card } from '@repo/ui'
import { useState } from 'react'

export default function Home() {
  const [count, setCount] = useState(0)

  return (
    <main>
      <h1>Host home</h1>
      <Card title="Host-owned page">
        <p>
          This page belongs to the host and renders while any remote is down.
        </p>
        <Button onClick={() => setCount((value) => value + 1)}>
          Host counter: {count}
        </Button>
      </Card>
    </main>
  )
}
