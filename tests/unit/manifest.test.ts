import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildManifest, merge } from '../../tools/manifest.mjs'

describe('manifest', () => {
  it('merges an object key by key', () => {
    expect(merge({ a: { b: 1, c: 2 } }, { a: { c: 3 } })).toEqual({
      a: { b: 1, c: 3 },
    })
  })

  it('replaces a list or a string', () => {
    expect(
      merge({ list: [1, 2], name: 'a' }, { list: [3], name: 'b' }),
    ).toEqual({ list: [3], name: 'b' })
  })

  it('takes the version of the package', () => {
    expect(buildManifest({ version: '0.0.0' }, {}, '1.2.3').version).toBe(
      '1.2.3',
    )
  })
})

describe('the icons', () => {
  const root = new URL('../../', import.meta.url)
  const base = JSON.parse(
    readFileSync(new URL('manifests/base.json', root), 'utf8'),
  )

  it('are all in public/, the files that the manifest names', () => {
    const named = [
      ...Object.values<string>(base.icons),
      ...Object.values<string>(base.action.default_icon),
    ]

    expect(named.length).toBeGreaterThan(0)

    for (const file of named) {
      expect(existsSync(new URL(`public/${file}`, root)), file).toBe(true)
    }
  })
})
