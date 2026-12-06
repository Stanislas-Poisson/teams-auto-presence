import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import type { Messages } from '../../src/shared/i18n'

// The module reads the API of the browser when it is loaded: the tests give it one.
vi.mock('../../src/shared/browser', () => ({
  api: { runtime: { getURL: (path: string) => path } },
}))

// The template has one language: the tests give it a second one, to see a text fall back to the default language.
vi.mock('../../src/locales/languages', () => {
  const languages = [
    { code: 'en', name: 'English', dir: 'ltr', reviewed: true },
    { code: 'fr', name: 'Français', dir: 'ltr', reviewed: false },
  ]

  return {
    LANGUAGES: languages,
    DEFAULT_LOCALE: 'en',
    LANGUAGE_CODES: languages.map((language) => language.code),
    languageOf: (code: string) =>
      languages.find((language) => language.code === code),
  }
})

const { resolveLocale, selectLanguage, t } =
  await import('../../src/shared/i18n')
const { normalizeSettings } = await import('../../src/shared/settings')

const available = ['en', 'fr', 'pt_BR', 'zh_CN']

const folder = new URL('../../src/locales/', import.meta.url)
const messages = (code: string) =>
  JSON.parse(readFileSync(new URL(`${code}.json`, folder), 'utf8')) as Messages

describe('resolveLocale', () => {
  it('uses the language of the setting when it is chosen', () => {
    expect(resolveLocale('fr', 'en-US', available)).toBe('fr')
  })

  it('follows the browser the way it does: the code as it is, then without the region', () => {
    expect(resolveLocale('auto', 'pt-BR', available)).toBe('pt_BR')
    expect(resolveLocale('auto', 'fr-CA', available)).toBe('fr')
    expect(resolveLocale('auto', 'zh-CN', available)).toBe('zh_CN')
  })

  it('falls back to the default language for one the extension does not have', () => {
    expect(resolveLocale('auto', 'xx-YY', available)).toBe('en')
    expect(resolveLocale('auto', 'zh-TW', available)).toBe('en')
  })
})

const files: Record<string, Messages> = {
  en: {
    options: { title: 'Settings', enabled: 'Enabled' },
    about: { version: 'Version :version' },
    items: '{0} No item | {1} One item | [2,*] :count items',
  },
  fr: { options: { title: 'Réglages' } },
}
const read = async (code: string) => files[code]

describe('t', () => {
  it('gives the name of a message that no file has, so that a mistake is seen', async () => {
    await selectLanguage('en', 'en', read)
    expect(t('options.unknown')).toBe('options.unknown')
  })

  it('gives the name before any language is read, and for a language the extension does not have', async () => {
    await selectLanguage('xx', 'en', read)
    expect(t('options.title')).toBe('options.title')
  })

  it('reads the language that the setting chose', async () => {
    await selectLanguage('fr', 'en', read)
    expect(t('options.title')).toBe('Réglages')
  })

  it('follows the browser on "auto"', async () => {
    await selectLanguage('auto', 'fr-CA', read)
    expect(t('options.title')).toBe('Réglages')
  })

  it('shows a message that the chosen language lacks in the default language', async () => {
    await selectLanguage('fr', 'en', read)
    expect(t('options.enabled')).toBe('Enabled')
  })

  it('fills a replacement and chooses the form of a count', async () => {
    await selectLanguage('en', 'en', read)
    expect(t('about.version', { version: '1.2.3' })).toBe('Version 1.2.3')
    expect(t('items', 0)).toBe('No item')
    expect(t('items', 1)).toBe('One item')
    expect(t('items', 5)).toBe('5 items')
  })

  it('leaves the page without texts when the file cannot be read', async () => {
    await selectLanguage('en', 'en', async () => {
      throw new Error('offline')
    })
    expect(t('options.title')).toBe('options.title')
  })
})

describe('settings', () => {
  it('keeps a stored language only if the extension has it', () => {
    expect(normalizeSettings({ locale: 'en' }).locale).toBe('en')
    expect(normalizeSettings({ locale: 'xx' }).locale).toBe('auto')
  })
})

describe('the messages of the extension', () => {
  it('name every theme', () => {
    return import('../../src/shared/themes').then(({ THEMES }) => {
      for (const { id } of THEMES) {
        expect(messages('en').appearance, id).toHaveProperty(`theme.${id}`)
      }
    })
  })
})
