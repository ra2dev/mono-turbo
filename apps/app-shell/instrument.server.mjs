// Loaded with `--import`, so that Sentry can instrument modules such as `pg`
// before the app imports them.
import { readSentryConfig, sentryOptions } from './app/shared/sentry/options.ts'

// The SDK imports React, which picks its build from this. `react-router-serve`
// sets the same default, but only after this file has run.
process.env.NODE_ENV ??= 'production'

const config = readSentryConfig(process.env)
if (config) {
  const Sentry = await import('@sentry/react-router')
  Sentry.init(sentryOptions(config))
}
