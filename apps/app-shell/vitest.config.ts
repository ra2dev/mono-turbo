import base from '@repo/vitest-config'
import { mergeConfig } from 'vitest/config'

export default mergeConfig(base, {
  test: { include: ['app/**/*.spec.{ts,tsx}'] },
})
