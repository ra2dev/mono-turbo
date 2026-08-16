import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vitest/config'

// The library does not use the shared `@repo/vitest-config`: that config
// aliases `@repo/ui` back to this source tree, which would be circular here.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.spec.{ts,tsx}'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.spec.{ts,tsx}', 'src/index.ts', 'src/global.d.ts'],
    },
  },
})
