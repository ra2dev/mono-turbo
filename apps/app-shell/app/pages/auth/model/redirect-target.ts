/**
 * Where to go after signing in. Anything that leaves this site is dropped, so
 * a crafted login link cannot send a visitor somewhere else.
 */
export function redirectTarget(value: string | null) {
  const base = 'http://this-site.invalid'
  const target = new URL(value ?? '/', base)
  if (target.origin !== base) return '/'
  // `//host` as a path would be read as another site by the browser.
  return `${target.pathname.replace(/^\/+/, '/')}${target.search}`
}
