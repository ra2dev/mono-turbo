import type { Preview } from '@storybook/react-vite'
import { visAnnotations } from 'storybook-addon-vis'

// Without this the built docs render every component unstyled.
import '@repo/ui/styles.css'

const preview: Preview = {
  ...visAnnotations,
  // Every story is compared with its baseline; opt out with `!snapshot`.
  tags: ['snapshot'],
  parameters: {
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    layout: 'centered',
  },
}

export default preview
