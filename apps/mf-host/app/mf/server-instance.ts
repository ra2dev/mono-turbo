// Server only. Imported lazily from load-remote.ts behind `import.meta.env.SSR`.
//
// The plugin's `ssrEntryLoader` swaps the browser remote entry for the remote's
// SSR entry (`remoteEntry.ssr.js`) and rewrites its shared imports to the files
// the host itself imports, so host and remote share one copy of each package.
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import {
  createInstance,
  type ModuleFederation,
  type ModuleFederationRuntimePlugin,
} from '@module-federation/runtime'
import ssrEntryLoader from '@module-federation/vite/ssrEntryLoader'
import { remotes } from './remotes'
import { shared } from './shared'

// `import.meta.resolve` follows the ESM conditions the host's own imports use,
// so a shared package resolves to the same file on both sides. `require.resolve`
// would pick the CommonJS build and give the remote a second instance.
const direct = [
  'react',
  'react-dom',
  'react/jsx-runtime',
  'react-router',
  '@module-federation/runtime',
]
// Not direct dependencies of the host, so only reachable through the runtime.
const viaRuntime = ['@module-federation/runtime-core', '@module-federation/sdk']

function resolveShared(): Record<string, string> {
  const runtimeRequire = createRequire(
    import.meta.resolve('@module-federation/runtime')
  )
  return {
    ...Object.fromEntries(
      direct.map((specifier) => [
        specifier,
        fileURLToPath(import.meta.resolve(specifier)),
      ])
    ),
    ...Object.fromEntries(
      viaRuntime.map((specifier) => [
        specifier,
        runtimeRequire.resolve(specifier),
      ])
    ),
  }
}

export function createServerInstance(): ModuleFederation {
  return createInstance({
    name: 'host',
    remotes,
    shared,
    plugins: [
      ssrEntryLoader({
        resolvedShared: resolveShared(),
      }) as ModuleFederationRuntimePlugin,
    ],
  })
}
