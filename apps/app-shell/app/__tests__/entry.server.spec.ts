// @vitest-environment node
import * as Sentry from '@sentry/react-router'
import {
  UNSAFE_ErrorResponseImpl as ErrorResponseImpl,
  RouterContextProvider,
} from 'react-router'
import {
  beforeEach,
  describe,
  expect,
  type MockInstance,
  test,
  vi,
} from 'vitest'
import { handleDataRequest, handleError } from '../entry.server'

vi.mock('@sentry/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@sentry/react-router')>()),
  captureException: vi.fn(),
}))

describe('handleDataRequest', () => {
  test('protects route data and keeps shared caches from storing it', () => {
    const { headers } = handleDataRequest(new Response('{}'))

    expect(headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(headers.get('Cache-Control')).toBe('private, no-cache')
    expect(headers.get('Vary')).toBe('Cookie')
  })
})

describe('handleError', () => {
  let log: MockInstance<typeof console.error>

  beforeEach(() => {
    log = vi.spyOn(console, 'error').mockReturnValue()
    vi.mocked(Sentry.captureException).mockClear()
  })

  function handle(error: unknown, signal?: AbortSignal) {
    handleError(error, {
      request: new Request('http://localhost/', { signal }),
      url: new URL('http://localhost/'),
      params: {},
      pattern: '/',
      context: new RouterContextProvider(),
    })
  }

  test('logs and reports an unexpected error', () => {
    const error = new Error('boom')
    handle(error)

    expect(log).toHaveBeenCalledExactlyOnceWith(error)
    expect(Sentry.captureException).toHaveBeenCalledExactlyOnceWith(error)
  })

  test('logs a 5xx response but not a 4xx one', () => {
    const unavailable = new ErrorResponseImpl(503, 'Unavailable', null)
    handle(new ErrorResponseImpl(404, 'Not Found', null))
    handle(unavailable)

    expect(log).toHaveBeenCalledExactlyOnceWith(unavailable)
  })

  test('does not log a cancelled request', () => {
    handle(new Error('boom'), AbortSignal.abort())

    expect(log).not.toHaveBeenCalled()
    expect(Sentry.captureException).not.toHaveBeenCalled()
  })
})
