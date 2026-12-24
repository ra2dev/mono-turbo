import type { Config } from '@react-router/dev/config'
import { sentryOnBuildEnd } from '@sentry/react-router/vite'

// Server rendering: every request gets rendered HTML, then the browser takes
// over and navigates on its own. `build/server` is run by `pnpm start`.
export default {
  ssr: true,
  buildEnd: async (args) => {
    if (process.env.SENTRY_AUTH_TOKEN) await sentryOnBuildEnd(args)
  },
} satisfies Config
