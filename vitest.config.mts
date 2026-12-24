import { globSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react-swc'
import tsconfigPaths from 'vite-tsconfig-paths'
import { defineConfig } from 'vitest/config'

// Found by glob so that a new workspace's specs can never be left out.
const workspaces = globSync('{apps,libs}/*/package.json', {
  cwd: import.meta.dirname,
}).map((file) => path.dirname(file))

export default defineConfig({
  // `tsconfigPaths` reads the tsconfig in each project's own root, so tests and
  // `check-types` agree on which files they load.
  plugins: [react(), tsconfigPaths()],
  test: {
    environment: 'jsdom',
    include: ['{src,app}/**/*.spec.{ts,tsx}'],
    // Absolute, because a relative path would resolve against each project's root.
    setupFiles: [path.join(import.meta.dirname, 'vitest.setup.ts')],
    restoreMocks: true,
    // The server refuses to load without these. Nothing connects to them.
    env: {
      DATABASE_URL: 'postgres://test:test@localhost:1/test',
      BETTER_AUTH_SECRET: 'test-secret-that-is-only-used-by-specs',
      BETTER_AUTH_URL: 'http://localhost:3000',
    },
    projects: workspaces.map((root) => ({
      extends: true,
      root,
      test: { name: root },
    })),
    coverage: {
      provider: 'v8',
      include: ['{apps,libs}/*/{src,app}/**/*.{ts,tsx}'],
      exclude: [
        '**/*.spec.{ts,tsx}',
        '**/*.stories.tsx',
        '**/*.d.ts',
        'libs/ui/src/index.ts',
        // Run only by the build and by the browser; the e2e suites cover them.
        '**/routes.ts',
        'apps/app-vite/src/app/main.tsx',
        'apps/app-shell/app/entry.client.tsx',
      ],
      thresholds: { statements: 85, branches: 85, functions: 85, lines: 85 },
    },
  },
})
