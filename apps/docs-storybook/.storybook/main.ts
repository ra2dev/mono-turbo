import type { StorybookConfig } from '@storybook/react-vite'
import tsconfigPaths from 'vite-tsconfig-paths'

// `@repo/ui` resolves through the `paths` in this package's tsconfig (inherited
// from `@repo/typescript-config/base.json`), so stories render the library
// source rather than a stale `dist`.
const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.tsx', '../stories/**/*.mdx'],
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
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
