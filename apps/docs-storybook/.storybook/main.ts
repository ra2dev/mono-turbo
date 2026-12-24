import { globSync } from 'node:fs'
import path from 'node:path'
import type { StorybookConfig } from '@storybook/react-vite'
import { defineStorybookVis } from 'storybook-addon-vis/node'
import tsconfigPaths from 'vite-tsconfig-paths'
import { snapshots } from './snapshots.ts'

const repoRoot = '../../..'

// Found by glob so that a new workspace's stories can never be left out.
const workspaces = [
  ...new Set(
    globSync('{apps,libs}/*/{src,app}/**/*.{stories.tsx,mdx}', {
      cwd: path.join(import.meta.dirname, repoRoot),
    }).map((file) => file.split(path.sep).slice(0, 2).join('/'))
  ),
]

// `@repo/ui` resolves through the `paths` in this package's tsconfig (inherited
// from `@repo/typescript-config/base.json`), so stories render the library
// source rather than a stale `dist`.
const config: StorybookConfig = {
  stories: workspaces.map((workspace) => ({
    directory: `${repoRoot}/${workspace}`,
    files: '{src,app}/**/*.@(stories.tsx|mdx)',
    titlePrefix: workspace,
  })),
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
    defineStorybookVis({ visProjects: [snapshots] }),
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal: (config) => {
    config.plugins = [...(config.plugins ?? []), tsconfigPaths()]
    return config
  },
}

export default config
