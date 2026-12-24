/** `nonce` allows this response's own inline scripts, and no others. */
export function buildContentSecurityPolicy({
  nonce,
  reportUri,
  sentryDsn,
}: {
  nonce: string
  reportUri: string | undefined
  sentryDsn?: string | undefined
}) {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self'",
    "img-src 'self' data:",
    // blob: is the video editor previewing a file from the visitor's disk.
    "media-src 'self' blob:",
    // The browser sends its errors and traces straight to Sentry.
    ["connect-src 'self'", sentryDsn && new URL(sentryDsn).origin]
      .filter(Boolean)
      .join(' '),
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ]
  if (reportUri) directives.push(`report-uri ${reportUri}`)
  return directives.join('; ')
}

/** Set on every document and data response. Static files get theirs from the server in front. */
export function setSecurityHeaders(headers: Headers) {
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  )
  // Only honoured over HTTPS, so it is the proxy's TLS that makes it count.
  headers.set('Strict-Transport-Security', 'max-age=15552000')
}

/**
 * HTML and route data depend on the preferences cookie and on what the visitor
 * just did, so no shared cache may keep them. Hashed files under /assets are
 * the ones to cache, and the server already does.
 */
export function setNoCacheHeaders(headers: Headers) {
  headers.set('Cache-Control', 'private, no-cache')
  headers.append('Vary', 'Cookie')
}
