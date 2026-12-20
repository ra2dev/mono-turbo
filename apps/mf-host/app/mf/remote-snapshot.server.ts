// Server only. What the host knows about a remote's current deploy: a version
// and the CSS files its exposes need. Both come from the one manifest read, so
// the stylesheet links, the loaded code and the version the browser is told to
// use cannot disagree with each other.
import { createHash } from 'node:crypto'
import { revalidate } from '@module-federation/vite/ssrEntryLoader'
import type { Remote } from './remotes'

export type RemoteSnapshot = {
  /** Changes whenever the remote publishes a different manifest. */
  version: string
  /** Absolute URLs of the CSS files the remote's exposes load. */
  css: string[]
}

type Manifest = {
  exposes?: { assets?: { css?: { sync?: string[]; async?: string[] } } }[]
}

// M5: a deploy goes live within 60 seconds. The override exists for tests.
const MAX_AGE_MS = Number(process.env.MF_MANIFEST_MAX_AGE_MS ?? 60_000)
// A remote that does not answer must not hold up every request to /chat.
const FETCH_TIMEOUT_MS = 2_000
const RETRY_AFTER_FAILURE_MS = 5_000

type Entry = {
  snapshot?: RemoteSnapshot
  checkedAt: number
  failedAt?: number
  pending?: Promise<void>
}

const entries = new Map<string, Entry>()

async function readSnapshot(remote: Remote): Promise<RemoteSnapshot> {
  const response = await fetch(remote.entry, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!response.ok) {
    throw new Error(`${remote.entry} answered ${response.status}`)
  }
  const text = await response.text()
  const manifest = JSON.parse(text) as Manifest
  const css = (manifest.exposes ?? []).flatMap((expose) => [
    ...(expose.assets?.css?.sync ?? []),
    ...(expose.assets?.css?.async ?? []),
  ])

  return {
    version: createHash('sha256').update(text).digest('hex').slice(0, 12),
    // Resolved against the manifest, the same base the browser uses for the
    // remote's chunks, so the browser reuses these <link>s.
    css: [...new Set(css)].map((file) => new URL(file, remote.entry).href),
  }
}

async function refresh(remote: Remote, entry: Entry) {
  try {
    const snapshot = await readSnapshot(remote)
    if (entry.snapshot && entry.snapshot.version !== snapshot.version) {
      // Drop the module runtime's cached build so the next load gets the new one.
      revalidate(remote.name)
    }
    entry.snapshot = snapshot
    entry.failedAt = undefined
  } catch (error) {
    entry.failedAt = Date.now()
    console.error(`[mf] cannot read the manifest of "${remote.name}"`, error)
  } finally {
    entry.checkedAt = Date.now()
    entry.pending = undefined
  }
}

/**
 * Throws when the remote has never been reachable. Once a build is known, a
 * failed re-check keeps serving that build and tries again shortly.
 */
export async function getRemoteSnapshot(
  remote: Remote
): Promise<RemoteSnapshot> {
  let entry = entries.get(remote.name)
  if (!entry) {
    entry = { checkedAt: 0 }
    entries.set(remote.name, entry)
  }

  const now = Date.now()
  const maxAge = entry.failedAt ? RETRY_AFTER_FAILURE_MS : MAX_AGE_MS
  if (now - entry.checkedAt >= maxAge) {
    entry.pending ??= refresh(remote, entry)
  }
  await entry.pending

  if (!entry.snapshot) throw new Error(`Remote "${remote.name}" is unavailable`)
  return entry.snapshot
}
