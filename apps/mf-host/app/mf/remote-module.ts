import type { ComponentType } from 'react'
import { loadRemoteModule } from './load-remote'

type RemoteModule<Props> = { default: ComponentType<Props> }
type Entry = { promise: Promise<unknown>; module?: unknown }

const cache = new Map<string, Entry>()

/**
 * One load per remote module *and version*. Keying on the version is what lets
 * a redeployed remote replace the old build: `React.lazy` would keep the first
 * module it resolved for the process lifetime.
 */
export function loadRemoteComponent<Props>(
  id: string,
  version: string
): Promise<RemoteModule<Props>> {
  const key = `${id}@${version}`
  let entry = cache.get(key)
  if (!entry) {
    for (const stale of cache.keys()) {
      if (stale.startsWith(`${id}@`)) cache.delete(stale)
    }
    const created: Entry = { promise: loadRemoteModule(id) }
    created.promise.then(
      (module) => {
        created.module = module
      },
      () => {
        // The server retries on the next request. In the browser a failed entry
        // must stay: dropping it makes React retry the load in a tight loop and
        // never reach the error boundary.
        if (import.meta.env.SSR) cache.delete(key)
      }
    )
    cache.set(key, created)
    entry = created
  }
  return entry.promise as Promise<RemoteModule<Props>>
}

/**
 * The module, if it has already loaded. A render that suspends on a promise
 * the server has already resolved still ends up in a Suspense fallback, and the
 * fallback, not the content, would be what a no-JavaScript client receives.
 */
export function peekRemoteComponent<Props>(
  id: string,
  version: string
): RemoteModule<Props> | undefined {
  return cache.get(`${id}@${version}`)?.module as
    | RemoteModule<Props>
    | undefined
}
