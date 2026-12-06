import { describe, expect, it } from 'vitest'
import {
  TRANSLATION_REPOSITORY,
  translationFileUrl,
  translationReportUrl,
} from '../../src/shared/links'

describe('links', () => {
  it('opens a new issue with the form of the translations, for the language', () => {
    const url = translationReportUrl('zh_CN')
    expect(url.startsWith(`${TRANSLATION_REPOSITORY}/issues/new?`)).toBe(true)
    const query = new URLSearchParams(url.split('?')[1])
    expect(query.get('template')).toBe('translation.yml')
    expect(query.get('language')).toBe('zh_CN')
    expect(query.get('title')).toBe('[Translation] zh_CN')
  })

  it('holds the code of the language and nothing else', () => {
    const query = new URLSearchParams(
      translationReportUrl('zh_CN').split('?')[1],
    )
    expect([...query.keys()].sort()).toEqual(['language', 'template', 'title'])
  })

  it('opens the file of the language for editing', () => {
    expect(translationFileUrl('pt_BR')).toBe(
      `${TRANSLATION_REPOSITORY}/edit/main/src/locales/pt_BR.json`,
    )
  })
})
