import type { Preview } from '@storybook/react-vite'

// Without this the built docs render every component unstyled.
import '@repo/ui/styles.css'

const preview: Preview = {
  parameters: {
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
    layout: 'centered',
  },
}

export default preview
