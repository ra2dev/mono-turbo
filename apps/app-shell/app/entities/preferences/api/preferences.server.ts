import { createCookie, data } from 'react-router'
import {
  defaultPreferences,
  isLanguage,
  isTheme,
  type Preferences,
} from '../model/preferences'

// Theme and language are not secrets, so the cookie is not signed. `secure` is
// left off because the server may sit behind a plain-HTTP proxy. `httpOnly`
// holds: only the server reads this cookie.
const cookie = createCookie('preferences', {
  httpOnly: true,
  maxAge: 60 * 60 * 24 * 365,
  path: '/',
  sameSite: 'lax',
})

/** Anything in the cookie that is not a known value falls back to its default, since the browser can send whatever it likes. */
export async function readPreferences(request: Request): Promise<Preferences> {
  const stored: unknown = await cookie.parse(request.headers.get('Cookie'))
  const { theme, language } =
    typeof stored === 'object' && stored !== null
      ? (stored as Record<string, unknown>)
      : {}

  return {
    theme: isTheme(theme) ? theme : defaultPreferences.theme,
    language: isLanguage(language) ? language : defaultPreferences.language,
  }
}

/** The `Set-Cookie` header value that stores `preferences`. */
export function serializePreferences(preferences: Preferences) {
  return cookie.serialize(preferences)
}

/** Reads the settings form. A value the form could not have sent is a 400. */
export function parsePreferencesForm(form: FormData): Preferences {
  const theme = form.get('theme')
  const language = form.get('language')
  if (!isTheme(theme) || !isLanguage(language)) {
    throw data('Invalid preferences', { status: 400 })
  }
  return { theme, language }
}
