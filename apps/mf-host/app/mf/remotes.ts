// Remotes are registered at runtime on both the server and the browser. The
// manifest URL (not remoteEntry.js) is the entry so the runtime can read the
// remote's version. Phase 3 moves this to per-environment configuration.
export type Remote = { name: string; entry: string; type: 'module' }

export const chat: Remote = {
  name: 'chat',
  entry: 'http://localhost:4174/mf-manifest.json',
  type: 'module',
}

export const remotes: Remote[] = [chat]
