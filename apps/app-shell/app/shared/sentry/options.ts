// Read by `instrument.server.mjs` in plain Node, the server and the browser, so
// this file imports nothing.

export type SentryConfig = {
  dsn: string
  environment: string
  tracesSampleRate: number
}

/** Undefined without a DSN: Sentry is then off. */
export function readSentryConfig(
  source: Record<string, string | undefined>
): SentryConfig | undefined {
  if (!source.SENTRY_DSN) return undefined
  return {
    dsn: source.SENTRY_DSN,
    environment: source.SENTRY_ENVIRONMENT ?? source.NODE_ENV ?? 'production',
    tracesSampleRate: Number(source.SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
  }
}

export function sentryOptions(config: SentryConfig) {
  return {
    ...config,
    // The SDK collects all of this unless told not to. Passwords, session
    // cookies and what visitors type stay on our side.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    },
  }
}
