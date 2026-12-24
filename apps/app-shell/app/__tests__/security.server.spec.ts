import { describe, expect, test } from 'vitest'
import {
  buildContentSecurityPolicy,
  setNoCacheHeaders,
  setSecurityHeaders,
} from '../security.server'

describe('buildContentSecurityPolicy', () => {
  const policy = buildContentSecurityPolicy({
    nonce: 'abc123',
    reportUri: undefined,
  })
  const directive = (name: string) =>
    policy.split('; ').find((part) => part.startsWith(`${name} `))

  test('allows scripts from this origin and the response nonce only', () => {
    expect(directive('script-src')).toBe("script-src 'self' 'nonce-abc123'")
  })

  test('never allows inline or eval code', () => {
    expect(policy).not.toContain('unsafe-inline')
    expect(policy).not.toContain('unsafe-eval')
  })

  test('denies plugins, framing and foreign bases', () => {
    expect(directive('object-src')).toBe("object-src 'none'")
    expect(directive('frame-ancestors')).toBe("frame-ancestors 'none'")
    expect(directive('base-uri')).toBe("base-uri 'self'")
  })

  test('lets the video editor preview a local file', () => {
    expect(directive('media-src')).toBe("media-src 'self' blob:")
  })

  test('lets the browser send to Sentry, and nowhere else', () => {
    expect(directive('connect-src')).toBe("connect-src 'self'")
    expect(
      buildContentSecurityPolicy({
        nonce: 'n',
        reportUri: undefined,
        sentryDsn: 'https://public@o1.ingest.sentry.io/1',
      })
    ).toContain("connect-src 'self' https://o1.ingest.sentry.io;")
  })

  test('reports violations only when told where', () => {
    expect(policy).not.toContain('report-uri')
    expect(
      buildContentSecurityPolicy({
        nonce: 'n',
        reportUri: 'https://reports.example.com/csp',
      })
    ).toContain('report-uri https://reports.example.com/csp')
  })

  test('uses a different policy for a different nonce', () => {
    expect(
      buildContentSecurityPolicy({ nonce: 'other', reportUri: undefined })
    ).not.toBe(policy)
  })
})

describe('setSecurityHeaders', () => {
  test('sets the headers that do not depend on the page', () => {
    const headers = new Headers()
    setSecurityHeaders(headers)

    expect(headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(headers.get('Referrer-Policy')).toBe(
      'strict-origin-when-cross-origin'
    )
    expect(headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin')
    expect(headers.get('Permissions-Policy')).toContain('camera=()')
    expect(headers.get('Strict-Transport-Security')).toContain('max-age=')
  })
})

describe('setNoCacheHeaders', () => {
  test('keeps shared caches from storing the page and varies on the cookie', () => {
    const headers = new Headers({ Vary: 'Accept-Encoding' })
    setNoCacheHeaders(headers)

    expect(headers.get('Cache-Control')).toBe('private, no-cache')
    expect(headers.get('Vary')).toBe('Accept-Encoding, Cookie')
  })
})
