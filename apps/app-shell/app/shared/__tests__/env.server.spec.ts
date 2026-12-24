import { describe, expect, test } from 'vitest'
import { parseEnv as parse } from '../env.server'

const required = {
  DATABASE_URL: 'postgres://app:pw@db:5432/app',
  BETTER_AUTH_SECRET: 's'.repeat(32),
  BETTER_AUTH_URL: 'https://app.example.com',
}
const parseEnv = (source: Record<string, string | undefined>) =>
  parse({ ...required, ...source })

describe('parseEnv', () => {
  test('reads a complete production configuration', () => {
    expect(
      parseEnv({
        NODE_ENV: 'production',
        PORT: '3000',
        HOST: '0.0.0.0',
        CSP_REPORT_URI: 'https://reports.example.com/csp',
      })
    ).toEqual({
      nodeEnv: 'production',
      port: 3000,
      host: '0.0.0.0',
      cspReportUri: 'https://reports.example.com/csp',
      databaseUrl: required.DATABASE_URL,
      authSecret: required.BETTER_AUTH_SECRET,
      authUrl: required.BETTER_AUTH_URL,
    })
  })

  test('treats an unset NODE_ENV as production, as the server does', () => {
    expect(parseEnv({ PORT: '3000' }).nodeEnv).toBe('production')
  })

  test('does not need a port in development', () => {
    expect(parseEnv({ NODE_ENV: 'development' }).port).toBeUndefined()
  })

  test('requires a port in production', () => {
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrowError(
      'PORT is required in production'
    )
  })

  test.each(['abc', '0', '65536', '-1', '30.5', '3000 ', ''])(
    'rejects the port "%s"',
    (port) => {
      expect(() => parseEnv({ PORT: port })).toThrowError(/PORT must be/)
    }
  )

  test('rejects an unknown NODE_ENV', () => {
    expect(() => parseEnv({ NODE_ENV: 'staging', PORT: '3000' })).toThrowError(
      'NODE_ENV must be one of development, production, test, got "staging"'
    )
  })

  test('rejects an empty HOST', () => {
    expect(() => parseEnv({ PORT: '3000', HOST: ' ' })).toThrowError(
      /HOST must not be empty/
    )
  })

  test.each(['not a url', 'ftp://reports.example.com', '/csp'])(
    'rejects the report URI "%s"',
    (uri) => {
      expect(() =>
        parseEnv({ PORT: '3000', CSP_REPORT_URI: uri })
      ).toThrowError(/CSP_REPORT_URI must be an http\(s\) URL/)
    }
  )

  test.each([
    ['DATABASE_URL', undefined],
    ['DATABASE_URL', 'mysql://db/app'],
    ['BETTER_AUTH_SECRET', undefined],
    ['BETTER_AUTH_SECRET', 'short'],
    ['BETTER_AUTH_URL', undefined],
    ['BETTER_AUTH_URL', 'app.example.com'],
  ])('rejects %s set to %s', (name, value) => {
    expect(() => parseEnv({ PORT: '3000', [name]: value })).toThrowError(name)
  })

  test.each([
    ['SENTRY_DSN', { SENTRY_DSN: 'nope' }],
    ['SENTRY_DSN', { SENTRY_DSN: 'https://no-key.example.com/1' }],
    [
      'SENTRY_TRACES_SAMPLE_RATE',
      {
        SENTRY_DSN: 'https://public@o1.ingest.sentry.io/1',
        SENTRY_TRACES_SAMPLE_RATE: '2',
      },
    ],
  ])('rejects a bad %s', (name, source) => {
    expect(() => parseEnv({ PORT: '3000', ...source })).toThrowError(name)
  })

  test('reports every problem at once', () => {
    expect(() => parseEnv({ NODE_ENV: 'staging', PORT: 'abc' })).toThrowError(
      /NODE_ENV[\s\S]*PORT/
    )
  })
})
