import { describe, expect, test } from 'vitest'
import { maxTextLength } from '../../model/languages'
import { readQuery, translate } from '../translate.server'

function thrownBy(fn: () => unknown) {
  try {
    fn()
  } catch (error) {
    return error
  }
  throw new Error('expected the function to throw')
}

describe('translate', () => {
  test('translates a known phrase and keeps the capital letter', () => {
    expect(translate({ text: 'hello', from: 'en', to: 'de' })).toBe('Hallo')
  })

  test('ignores case and extra spaces in the phrase', () => {
    expect(translate({ text: '  Thank   YOU ', from: 'en', to: 'fr' })).toBe(
      'Merci'
    )
  })

  test('translates between any two languages, not only from English', () => {
    expect(translate({ text: 'danke', from: 'de', to: 'pt' })).toBe('Obrigado')
  })

  test('marks a phrase it does not know', () => {
    expect(
      translate({ text: 'a very long sentence', from: 'en', to: 'es' })
    ).toBe('[es] a very long sentence')
  })

  test('returns the text as it is when both languages match', () => {
    expect(translate({ text: 'hello', from: 'en', to: 'en' })).toBe('hello')
  })
})

describe('readQuery', () => {
  test('reads text and languages from the URL', () => {
    expect(readQuery(new URLSearchParams('text=hello&from=en&to=de'))).toEqual({
      text: 'hello',
      from: 'en',
      to: 'de',
    })
  })

  test('has no target until one is chosen, and assumes English as the source', () => {
    expect(readQuery(new URLSearchParams('text=hello'))).toEqual({
      text: 'hello',
      from: 'en',
      to: null,
    })
  })

  test('is empty for a URL without parameters', () => {
    expect(readQuery(new URLSearchParams())).toEqual({
      text: '',
      from: 'en',
      to: null,
    })
  })

  test('throws a 400 for an unsupported language', () => {
    expect(
      thrownBy(() => readQuery(new URLSearchParams('text=a&to=xx')))
    ).toMatchObject({ init: { status: 400 } })
    expect(
      thrownBy(() => readQuery(new URLSearchParams('text=a&from=xx&to=de')))
    ).toMatchObject({ init: { status: 400 } })
  })

  test('throws a 400 for text over the limit', () => {
    const text = 'a'.repeat(maxTextLength + 1)

    expect(
      thrownBy(() => readQuery(new URLSearchParams({ text, to: 'de' })))
    ).toMatchObject({ init: { status: 400 } })
  })
})
