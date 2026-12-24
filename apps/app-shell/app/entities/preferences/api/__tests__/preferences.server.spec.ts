import { createCookie } from 'react-router'
import { describe, expect, test } from 'vitest'
import {
  defaultPreferences,
  isLanguage,
  isTheme,
} from '../../model/preferences'
import {
  parsePreferencesForm,
  readPreferences,
  serializePreferences,
} from '../preferences.server'

function requestWithCookie(cookie?: string) {
  return new Request('http://localhost/', {
    headers: cookie ? { Cookie: cookie } : {},
  })
}

describe('preference values', () => {
  test('accept only the known themes and languages', () => {
    expect(isTheme('dark')).toBe(true)
    expect(isTheme('neon')).toBe(false)
    expect(isLanguage('de')).toBe(true)
    expect(isLanguage('xx')).toBe(false)
    expect(isLanguage(undefined)).toBe(false)
  })
})

describe('preferences cookie', () => {
  test('is read back as it was written', async () => {
    const setCookie = await serializePreferences({
      theme: 'light',
      language: 'de',
    })

    expect(
      await readPreferences(requestWithCookie(setCookie.split(';')[0]))
    ).toEqual({ theme: 'light', language: 'de' })
  })

  test('is not readable by scripts and lasts a year', async () => {
    const setCookie = await serializePreferences(defaultPreferences)

    expect(setCookie).toContain('HttpOnly')
    expect(setCookie).toContain('SameSite=Lax')
    expect(setCookie).toContain('Max-Age=31536000')
  })

  test('is the defaults when there is no cookie', async () => {
    expect(await readPreferences(requestWithCookie())).toEqual(
      defaultPreferences
    )
  })

  test('is the defaults when the cookie is not one of ours', async () => {
    expect(
      await readPreferences(requestWithCookie('preferences=%%%not-base64'))
    ).toEqual(defaultPreferences)
  })

  test('keeps the valid half when only one value is unknown', async () => {
    // Written the way a stale or hand-edited cookie would look.
    const setCookie = await createCookie('preferences').serialize({
      theme: 'dark',
      language: 'xx',
    })

    expect(
      await readPreferences(requestWithCookie(setCookie.split(';')[0]))
    ).toEqual({ theme: 'dark', language: defaultPreferences.language })
  })
})

describe('settings form', () => {
  test('parses valid values', () => {
    const form = new FormData()
    form.set('theme', 'dark')
    form.set('language', 'pt')

    expect(parsePreferencesForm(form)).toEqual({
      theme: 'dark',
      language: 'pt',
    })
  })

  test('throws a 400 for anything else', () => {
    const form = new FormData()
    form.set('theme', 'neon')
    form.set('language', 'pt')

    expect(() => parsePreferencesForm(form)).toThrowError(
      expect.objectContaining({ init: { status: 400 } })
    )
  })
})
