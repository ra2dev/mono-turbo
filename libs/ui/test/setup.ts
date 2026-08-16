import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// Vitest runs with `globals: false`, so Testing Library does not auto-register
// its cleanup. Unmount explicitly, or renders leak between tests.
afterEach(() => {
  cleanup()
})
