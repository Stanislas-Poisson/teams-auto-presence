import {
  type ReplacementParameters,
  type Translator,
  createI18n,
} from '@zairakai/js-i18n'
import { shallowRef } from 'vue'
import {
  DEFAULT_LOCALE,
  LANGUAGE_CODES,
  languageOf,
} from '../locales/languages'
import { api } from './browser'
import type { Settings } from './settings'

// The texts are nested files (src/locales/<code>.json, written to locales/<code>.json by the build), and
// @zairakai/js-i18n is the translator that the pages use: paths (`about.links`), replacements (:name), plurals and a
// language that changes without a reload (HOWTO.md#the-languages). The browser itself reads _locales/ for the manifest.
export interface Messages {
  [name: string]: string | Messages
}

// The language of the setting; on "auto", the closest one to the browser's, as it does: the code, then without the region.
export function resolveLocale(
  setting: Settings['locale'],
  uiLanguage: string,
  available: readonly string[] = LANGUAGE_CODES,
): string {
  if (setting !== 'auto') {
    return setting
  }

  const parts = uiLanguage.replaceAll('-', '_').split('_')

  while (parts.length > 0) {
    const tag = parts.join('_').toLowerCase()
    const code = available.find((candidate) => candidate.toLowerCase() === tag)
    if (code) {
      return code
    }

    parts.pop()
  }

  return DEFAULT_LOCALE
}

// The code of a folder (zh_CN) as a lang attribute (zh-CN).
export const pageLanguage = (code: string): string => code.replaceAll('_', '-')

// The translator of the language in use. It is replaced, not changed, when the language changes: a page that calls
// `t` is drawn again.
const translator = shallowRef<Translator | null>(null)

// The texts of the language over the ones of the default language, group by group: a text that the language lacks is
// the default one.
function merge(base: Messages, over: Messages): Messages {
  const out: Messages = { ...base }

  for (const [name, value] of Object.entries(over)) {
    const current = out[name]
    out[name] =
      typeof value === 'object' && typeof current === 'object'
        ? merge(current, value)
        : value
  }

  return out
}

// Reads the file of the language, and the default one under it: a text that the language does not have is shown in the
// default language. An unknown language, or a file that cannot be read, leaves the page without texts.
export async function selectLanguage(
  setting: Settings['locale'],
  uiLanguage: string,
  fetchMessages: (code: string) => Promise<Messages> = readMessages,
): Promise<void> {
  const code = resolveLocale(setting, uiLanguage)

  if (!languageOf(code)) {
    translator.value = null

    return
  }

  try {
    const own = await fetchMessages(code)
    const fallback =
      code === DEFAULT_LOCALE
        ? {}
        : await fetchMessages(DEFAULT_LOCALE).catch(() => ({}))
    translator.value = createI18n({ [code]: merge(fallback, own) }, code)
  } catch {
    translator.value = null
  }
}

async function readMessages(code: string): Promise<Messages> {
  const response = await fetch(api.runtime.getURL(`locales/${code}.json`))

  return (await response.json()) as Messages
}

// The text of a message, with its replacements (`:name`) or its count (`{0} none | {1} one | [2,*] :count`). A name that
// no file has gives the name itself, so that a mistake is seen.
export function t(
  name: string,
  ...args: [ReplacementParameters?] | [number, ReplacementParameters?]
): string {
  const current = translator.value
  const [first, second] = args

  if (!current) {
    return name
  }

  if (typeof first === 'number') {
    return current.__(name, first, second)
  }

  return current.__(name, first)
}
