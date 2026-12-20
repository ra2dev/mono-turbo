import type { Config } from '@react-router/dev/config'

// A static build: `build/client` is the whole deployment, served from any CDN
// with `index.html` as the fallback for every path.
export default { ssr: false } satisfies Config
