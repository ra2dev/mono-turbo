import { useRouteLoaderData } from 'react-router'

export const themes = ['system', 'light', 'dark'] as const
export const languages = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
] as const

export type Theme = (typeof themes)[number]
export type Language = (typeof languages)[number]['code']
export type Preferences = { theme: Theme; language: Language }

/** What the root loader returns. Other routes read it with `useRouteLoaderData<RootLoaderData>('root')`. */
export type RootLoaderData = { preferences: Preferences }

export const defaultPreferences: Preferences = {
  theme: 'system',
  language: 'en',
}

export function isTheme(value: unknown): value is Theme {
  return themes.some((theme) => theme === value)
}

export function isLanguage(value: unknown): value is Language {
  return languages.some(({ code }) => code === value)
}

/** Falls back to the defaults when the root loader has not run, as in the root's own error page. */
export function usePreferences(): Preferences {
  return (
    useRouteLoaderData<RootLoaderData>('root')?.preferences ??
    defaultPreferences
  )
}
