import { data } from 'react-router'
import {
  isLanguageCode,
  type LanguageCode,
  maxTextLength,
} from '../model/languages'

export type Query = {
  text: string
  from: LanguageCode
  /** `null` until the visitor picks a target, so no result is rendered. */
  to: LanguageCode | null
}

// The whole "translation service". Phrases it does not know come back marked.
const phrasebook: Record<LanguageCode, string>[] = [
  { en: 'hello', de: 'hallo', es: 'hola', fr: 'bonjour', pt: 'olá' },
  {
    en: 'good morning',
    de: 'guten morgen',
    es: 'buenos días',
    fr: 'bonjour',
    pt: 'bom dia',
  },
  {
    en: 'thank you',
    de: 'danke',
    es: 'gracias',
    fr: 'merci',
    pt: 'obrigado',
  },
  {
    en: 'where is the station?',
    de: 'wo ist der bahnhof?',
    es: '¿dónde está la estación?',
    fr: 'où est la gare ?',
    pt: 'onde fica a estação?',
  },
]

function normalize(text: string) {
  return text.trim().replace(/\s+/g, ' ').toLowerCase()
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function translate({
  text,
  from,
  to,
}: {
  text: string
  from: LanguageCode
  to: LanguageCode
}): string {
  if (from === to) return text

  const entry = phrasebook.find((phrase) => phrase[from] === normalize(text))
  return entry ? capitalize(entry[to]) : `[${to}] ${text}`
}

/** Reads the page's state from its URL. Anything the form could not have sent is a 400. */
export function readQuery(searchParams: URLSearchParams): Query {
  const text = (searchParams.get('text') ?? '').trim()
  const from = searchParams.get('from') ?? 'en'
  const to = searchParams.get('to')

  if (text.length > maxTextLength) {
    throw data(`Text is longer than ${maxTextLength} characters.`, {
      status: 400,
    })
  }
  if (!isLanguageCode(from) || (to !== null && !isLanguageCode(to))) {
    throw data('That language is not supported.', { status: 400 })
  }

  return { text, from, to }
}
