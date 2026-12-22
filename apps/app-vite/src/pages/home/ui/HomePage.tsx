import { VideoEditor } from '@repo/feature-video-editor'
import { Button, Card, Input } from '@repo/ui'
import { useState } from 'react'

export function HomePage() {
  const [name, setName] = useState('')

  return (
    <main>
      <h1>Vite app</h1>
      <Card title="Shared library">
        <p>Rendered with components from @repo/ui.</p>
        <Input
          label="Your name"
          onChange={(event) => setName(event.target.value)}
          value={name}
        />
        <p data-testid="greeting">{name ? `Hello ${name}` : 'Hello World'}</p>
        <Button onClick={() => setName('')}>Reset</Button>
      </Card>
      <Card title="Shared feature">
        <VideoEditor />
      </Card>
    </main>
  )
}
