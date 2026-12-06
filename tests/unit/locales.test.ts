import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  browserMessages,
  checkLocales,
  shippedMessages,
} from '../../tools/locales.mjs'

const here = new URL('../../', import.meta.url).pathname
const made: string[] = []

type Messages = Record<string, unknown>

// A small project: the manifest, the list of the languages, the source that asks for messages and the languages.
function project(
  languages: Record<string, Messages>,
  source = "t('title')",
): string {
  const root = mkdtempSync(join(tmpdir(), 'locales-'))
  made.push(root)
  mkdirSync(join(root, 'manifests'))
  mkdirSync(join(root, 'src', 'locales'), { recursive: true })
  writeFileSync(
    join(root, 'manifests', 'base.json'),
    '{ "default_locale": "en" }',
  )
  writeFileSync(join(root, 'src', 'page.ts'), source)
  writeFileSync(
    join(root, 'src', 'locales', 'languages.ts'),
    Object.keys(languages)
      .map((code) => `{ code: '${code}' }`)
      .join('\n'),
  )

  for (const [code, messages] of Object.entries(languages)) {
    writeFileSync(
      join(root, 'src', 'locales', `${code}.json`),
      JSON.stringify(messages),
    )
  }

  return root
}

afterEach(() => {
  for (const root of made.splice(0)) {
    rmSync(root, { recursive: true })
  }
})

describe('the languages of the template', () => {
  it('are right: no error, no message that nothing uses', () => {
    expect(checkLocales(here).errors).toEqual([])
  })
})

describe('checkLocales', () => {
  const en = { title: 'Title', group: { hint: 'Hint' } }

  it('accepts complete languages whose texts are used', () => {
    const root = project(
      { en, fr: { title: 'Titre', group: { hint: 'Aide' } } },
      "t('title'); t('group.hint')",
    )
    expect(checkLocales(root)).toMatchObject({ errors: [], warnings: [] })
  })

  it('warns about the texts a language lacks, and does not stop for them', () => {
    const root = project(
      { en, fr: { title: 'Titre' } },
      "t('title'); t('group.hint')",
    )
    const { errors, warnings } = checkLocales(root)
    expect(errors).toEqual([])
    expect(warnings).toEqual([expect.stringContaining('fr: 1 text(s) missing')])
    expect(warnings[0]).toContain('group.hint')
  })

  it('groups the languages that lack the same texts in one warning', () => {
    const root = project(
      {
        en,
        fr: { title: 'Titre' },
        de: { title: 'Titel' },
        es: { group: { hint: 'Ayuda' }, title: 'Titulo' },
      },
      "t('title'); t('group.hint')",
    )
    const { errors, warnings } = checkLocales(root)
    expect(errors).toEqual([])
    expect(warnings).toEqual([
      expect.stringContaining('src/locales/de, fr: 1 text(s) missing'),
    ])
  })

  it('refuses a text that the default language does not have', () => {
    const root = project(
      { en, fr: { title: 'Titre', group: { hint: 'A', extra: 'X' } } },
      "t('title'); t('group.hint')",
    )
    expect(checkLocales(root).errors).toEqual([
      expect.stringContaining('"group.extra" is not in en'),
    ])
  })

  it('refuses a text that nothing uses, so it does not ship', () => {
    const root = project({ en }, "t('title')")
    expect(checkLocales(root).errors).toEqual([
      expect.stringContaining('"group.hint" is not used'),
    ])
  })

  it('counts a path that is built, and a name written in the manifest', () => {
    const root = project(
      {
        en: {
          color: { red: 'Red', blue: 'Blue' },
          ext: { name: 'Name' },
        },
      },
      'const t = (name) => name; t(`color.${shade}`)',
    )
    writeFileSync(
      join(root, 'manifests', 'base.json'),
      '{ "default_locale": "en", "name": "__MSG_ext_name__" }',
    )
    expect(checkLocales(root).errors).toEqual([])
  })

  it('refuses a text that the code asks for and the default language lacks', () => {
    const root = project({ en }, "t('title'); t('group.hint'); t('typo')")
    expect(checkLocales(root).errors).toEqual([
      expect.stringContaining('asks for "typo"'),
    ])
  })

  it('refuses a name with a character that is not allowed, and a value that is not a text', () => {
    const root = project(
      { en: { 'bad name': 'A', list: ['B'], count: 3 } },
      "t('bad name'); t('list'); t('count')",
    )
    const errors = checkLocales(root).errors.join('\n')
    expect(errors).toContain('"bad name" has a name with a character')
    expect(errors).toContain('"list" is not a text')
    expect(errors).toContain('"count" is not a text')
  })

  it('refuses a language without a file, and a file that is not in the list', () => {
    const root = project({ en: { title: 'A' } })
    writeFileSync(
      join(root, 'src', 'locales', 'languages.ts'),
      "{ code: 'en' }\n{ code: 'de' }",
    )
    writeFileSync(join(root, 'src', 'locales', 'fr.json'), '{}')
    const errors = checkLocales(root).errors.join('\n')
    expect(errors).toContain('"de" has no file')
    expect(errors).toContain(
      'src/locales/fr.json: the language is not in the list',
    )
  })
})

describe('shippedMessages and browserMessages', () => {
  it('ships the texts of the pages on one line', () => {
    const root = project({ en: { title: 'A', group: { hint: 'B' } } })
    expect(shippedMessages(root, 'en')).toBe(
      '{"title":"A","group":{"hint":"B"}}',
    )
  })

  it('gives the browser only the texts that the manifest names, in its format', () => {
    const root = project({ en: { ext: { name: 'Name' }, title: 'A' } })
    writeFileSync(
      join(root, 'manifests', 'base.json'),
      '{ "default_locale": "en", "name": "__MSG_ext_name__" }',
    )
    expect(browserMessages(root, 'en')).toBe('{"ext_name":{"message":"Name"}}')
  })
})
