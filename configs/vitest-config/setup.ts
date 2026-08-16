import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// Testing Library only auto-registers its cleanup when Vitest runs with
// `globals: true`. We keep globals off and unmount explicitly instead —
// without this, every render leaks into the next test and `getBy*` queries
// fail with "Found multiple elements".
afterEach(() => {
  cleanup()
})
