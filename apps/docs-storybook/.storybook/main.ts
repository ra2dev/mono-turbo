import type { StorybookConfig } from '@storybook/react-vite'

// No `viteFinal`: `@repo/ui` resolves through the workspace, and the old alias
// here targeted a bare `ui` specifier that no story ever imported.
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
}

export default config
