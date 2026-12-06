import { describe, expect, it } from 'vitest'
import {
  DEFAULT_LOCALE,
  LANGUAGES,
  LANGUAGE_CODES,
  languageOf,
} from '../../src/locales/languages'

describe('the languages', () => {
  it('have the default one, and no code twice', () => {
    expect(languageOf(DEFAULT_LOCALE)).toBeDefined()
    expect(new Set(LANGUAGE_CODES).size).toBe(LANGUAGES.length)
  })

  it('find a language by its code, and nothing for an unknown one', () => {
    expect(languageOf(DEFAULT_LOCALE)?.code).toBe(DEFAULT_LOCALE)
    expect(languageOf('xx')).toBeUndefined()
  })

  it('give each language a direction', () => {
    for (const language of LANGUAGES) {
      expect(['ltr', 'rtl']).toContain(language.dir)
    }
  })
})
