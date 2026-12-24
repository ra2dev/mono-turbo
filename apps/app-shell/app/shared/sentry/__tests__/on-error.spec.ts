import * as Sentry from '@sentry/react-router'
import { UNSAFE_ErrorResponseImpl as ErrorResponseImpl } from 'react-router'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { onError } from '../on-error'

vi.mock('@sentry/react-router', () => ({ sentryOnError: vi.fn() }))

const info = {
  location: { pathname: '/', search: '', hash: '', state: null, key: '' },
  params: {},
  pattern: '/',
} as unknown as Parameters<typeof onError>[1]

describe('onError', () => {
  beforeEach(() => {
    vi.mocked(Sentry.sentryOnError).mockClear()
    vi.spyOn(console, 'error').mockReturnValue()
  })

  test('reports and logs an unexpected error', () => {
    const error = new Error('boom')
    onError(error, info)

    expect(Sentry.sentryOnError).toHaveBeenCalledExactlyOnceWith(error, info)
    expect(console.error).toHaveBeenCalledExactlyOnceWith(error)
  })

  test.each([
    ['a 4xx response', new ErrorResponseImpl(404, 'Not Found', null)],
    ['an error the server reported', new Error('Unexpected Server Error')],
  ])('leaves out %s', (_name, error) => {
    onError(error, info)

    expect(Sentry.sentryOnError).not.toHaveBeenCalled()
  })
})
