import { lazy, Suspense, useSyncExternalStore } from 'react'
import type { MetaFunction } from 'react-router'
import styles from './editor.module.css'

export const meta: MetaFunction = () => [{ title: 'Video editor' }]

// A separate chunk, fetched only on this page and only after hydration.
const Editor = lazy(async () => {
  const { VideoEditor } = await import('@repo/feature-video-editor')
  return { default: VideoEditor }
})

// False on the server and while hydrating, true afterwards, so the first
// client render matches the server's HTML.
const subscribe = () => () => {}
const useHydrated = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )

function Placeholder() {
  return (
    <div className={styles.placeholder} role="status">
      Loading the editor…
      <noscript>
        <p>The video editor needs JavaScript.</p>
      </noscript>
    </div>
  )
}

export default function EditorPage() {
  const hydrated = useHydrated()

  return (
    <main>
      <h1>Video editor</h1>
      {hydrated ? (
        <Suspense fallback={<Placeholder />}>
          <Editor />
        </Suspense>
      ) : (
        <Placeholder />
      )}
    </main>
  )
}
