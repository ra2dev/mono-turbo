import { readSentryConfig, type SentryConfig } from './sentry/options'

const nodeEnvs = ['development', 'production', 'test'] as const

export type ServerEnv = {
  nodeEnv: (typeof nodeEnvs)[number]
  /** Read by `react-router-serve`. Required in production. */
  port: number | undefined
  /** Read by `react-router-serve`: the interface to listen on. */
  host: string | undefined
  /** Where browsers report Content Security Policy violations. */
  cspReportUri: string | undefined
  /** Postgres connection string. */
  databaseUrl: string
  /** Signs the session cookie. */
  authSecret: string
  /** The URL visitors use. Over https, the session cookie is `Secure`. */
  authUrl: string
  /** Where errors and traces go. Undefined turns Sentry off. */
  sentry: SentryConfig | undefined
}

/**
 * Reads the server's configuration from environment variables and fails with
 * every problem at once. `react-router-serve` ignores a `PORT` it cannot
 * parse and listens on a random one, which is how a typo becomes an outage.
 */
export function parseEnv(
  source: Record<string, string | undefined>
): ServerEnv {
  const problems: string[] = []

  const nodeEnv = source.NODE_ENV ?? 'production'
  if (!nodeEnvs.some((name) => name === nodeEnv)) {
    problems.push(
      `NODE_ENV must be one of ${nodeEnvs.join(', ')}, got "${nodeEnv}"`
    )
  }

  let port: number | undefined
  if (source.PORT !== undefined) {
    port = Number(source.PORT)
    if (!/^\d+$/.test(source.PORT) || port < 1 || port > 65535) {
      problems.push(
        `PORT must be an integer from 1 to 65535, got "${source.PORT}"`
      )
    }
  } else if (nodeEnv === 'production') {
    problems.push('PORT is required in production')
  }

  if (source.HOST !== undefined && source.HOST.trim() === '') {
    problems.push('HOST must not be empty when it is set')
  }

  if (source.CSP_REPORT_URI !== undefined) {
    const protocol = URL.canParse(source.CSP_REPORT_URI)
      ? new URL(source.CSP_REPORT_URI).protocol
      : undefined
    if (protocol !== 'https:' && protocol !== 'http:') {
      problems.push(
        `CSP_REPORT_URI must be an http(s) URL, got "${source.CSP_REPORT_URI}"`
      )
    }
  }

  const databaseUrl = source.DATABASE_URL ?? ''
  // The value is left out of the message: it holds the database password.
  if (!/^postgres(ql)?:\/\//.test(databaseUrl)) {
    problems.push('DATABASE_URL must be a postgres:// connection string')
  }

  const authSecret = source.BETTER_AUTH_SECRET ?? ''
  if (authSecret.length < 32) {
    problems.push('BETTER_AUTH_SECRET must be at least 32 characters')
  }

  const authUrl = source.BETTER_AUTH_URL ?? ''
  if (!/^https?:\/\//.test(authUrl) || !URL.canParse(authUrl)) {
    problems.push('BETTER_AUTH_URL must be an http(s) URL')
  }

  const sentry = readSentryConfig(source)
  if (sentry) {
    const dsn = URL.canParse(sentry.dsn) ? new URL(sentry.dsn) : undefined
    if (!dsn?.username || !/^https?:$/.test(dsn.protocol)) {
      problems.push('SENTRY_DSN must be a Sentry DSN URL')
    }
    const rate = sentry.tracesSampleRate
    if (!(rate >= 0 && rate <= 1)) {
      problems.push('SENTRY_TRACES_SAMPLE_RATE must be a number from 0 to 1')
    }
  }

  if (problems.length > 0) {
    throw new Error(
      `Invalid server configuration:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`
    )
  }

  return {
    nodeEnv: nodeEnv as ServerEnv['nodeEnv'],
    port,
    host: source.HOST,
    cspReportUri: source.CSP_REPORT_URI,
    databaseUrl,
    authSecret,
    authUrl,
    sentry,
  }
}

// Evaluated when the server build loads, so a bad value stops the server
// before it listens.
export const env = parseEnv(process.env)
