'use client'

import { Button, Input } from '@repo/ui'
import { useState } from 'react'

/**
 * Client island: the shared library's interactive components need state, so
 * they live below a `'use client'` boundary while the page stays a Server
 * Component.
 */
export function NameForm() {
  const [name, setName] = useState('')

  return (
    <>
      <Input
        label="Your name"
        onChange={(event) => setName(event.target.value)}
        value={name}
      />
      <p data-testid="greeting">{name ? `Hello ${name}` : 'Hello World'}</p>
      <Button onClick={() => setName('')}>Reset</Button>
    </>
  )
}
