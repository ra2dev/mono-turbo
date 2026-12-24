import * as Sentry from '@sentry/react-router'
import { StrictMode, startTransition } from 'react'
import { hydrateRoot } from 'react-dom/client'
import { HydratedRouter } from 'react-router/dom'
import { onError } from './shared/sentry/on-error'
import { type SentryConfig, sentryOptions } from './shared/sentry/options'

// The server renders its configuration into the page: see `root.tsx`.
const meta = document.querySelector<HTMLMetaElement>('meta[name="sentry"]')
if (meta) {
  Sentry.init({
    ...sentryOptions(JSON.parse(meta.content) as SentryConfig),
    integrations: [Sentry.reactRouterTracingIntegration()],
  })
}

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter onError={onError} />
    </StrictMode>
  )
})
