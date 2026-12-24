import { describe, expect, test } from 'vitest'
import { readSentryConfig, sentryOptions } from '../options'

const dsn = 'https://public@o1.ingest.sentry.io/1'

describe('readSentryConfig', () => {
  test('is off without a DSN', () => {
    expect(readSentryConfig({})).toBeUndefined()
  })

  test('samples one trace in ten in production by default', () => {
    expect(readSentryConfig({ SENTRY_DSN: dsn })).toEqual({
      dsn,
      environment: 'production',
      tracesSampleRate: 0.1,
    })
  })

  test('takes the environment and the sample rate', () => {
    expect(
      readSentryConfig({
        SENTRY_DSN: dsn,
        NODE_ENV: 'production',
        SENTRY_ENVIRONMENT: 'staging',
        SENTRY_TRACES_SAMPLE_RATE: '1',
      })
    ).toEqual({ dsn, environment: 'staging', tracesSampleRate: 1 })
  })
})

test('the SDK collects no bodies, cookies or user details', () => {
  const config = { dsn, environment: 'test', tracesSampleRate: 0 }

  expect(sentryOptions(config).dataCollection).toMatchObject({
    userInfo: false,
    cookies: false,
    httpBodies: [],
  })
})
