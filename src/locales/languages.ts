// The languages of the extension, one folder in src/locales for each: see HOWTO.md#the-languages.
// `reviewed` is false for a translation that no person who speaks the language has checked; the page says so.
export interface Language {
  // The code of the folder: the one of Laravel Lang (zh_CN); a page writes it with a dash (zh-CN).
  code: string
  name: string
  dir: 'ltr' | 'rtl'
  reviewed: boolean
}

export const LANGUAGES: readonly Language[] = [
  { code: 'en', name: 'English', dir: 'ltr', reviewed: true },
  { code: 'fr', name: 'Français', dir: 'ltr', reviewed: true },
]

// `default_locale` of the manifest: the messages that every other language falls back to.
export const DEFAULT_LOCALE = 'en'

export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code)

export const languageOf = (code: string): Language | undefined =>
  LANGUAGES.find((language) => language.code === code)
