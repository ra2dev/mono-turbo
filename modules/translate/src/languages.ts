export const languages = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'pt', label: 'Português' },
] as const

export type LanguageCode = (typeof languages)[number]['code']

export function isLanguageCode(value: unknown): value is LanguageCode {
  return languages.some(({ code }) => code === value)
}

export const maxTextLength = 500
