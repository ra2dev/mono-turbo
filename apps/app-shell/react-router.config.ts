import type { Config } from '@react-router/dev/config'

// Server rendering: every request gets rendered HTML, then the browser takes
// over and navigates on its own. `build/server` is run by `pnpm start`.
export default { ssr: true } satisfies Config
