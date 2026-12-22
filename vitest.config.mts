import { globSync } from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Found by glob so that a new workspace's specs can never be left out.
const workspaces = globSync('{apps,libs,modules}/*/package.json', {
  cwd: import.meta.dirname,
}).map((file) => path.dirname(file))

export default defineConfig({
  test: {
    projects: workspaces.map((root) => ({
      extends: './configs/vitest-config/vitest.config.ts',
      // `tsconfigPaths` in the shared config reads the tsconfig in this root.
      root,
      test: { name: root },
    })),
    coverage: {
      provider: 'v8',
      include: ['{apps,libs,modules}/*/{src,app}/**/*.{ts,tsx}'],
      exclude: ['**/*.spec.{ts,tsx}', '**/*.d.ts', 'libs/ui/src/index.ts'],
    },
  },
})
