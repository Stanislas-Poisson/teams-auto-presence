// The texts of the extension: src/locales/<code>.json, one nested file for each language ({ "about": { "links": "..." } },
// read as t('about.links')). The build checks them, writes them to locales/<code>.json for the pages, and writes the
// ones that the manifest names to _locales/<code>/messages.json, the format that the browsers read
// (HOWTO.md#the-languages).
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const SEGMENT = /^[A-Za-z0-9_@-]+$/
const NAME_CHARACTERS = '[A-Za-z0-9_@.-]'

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function walk(folder, found = []) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, entry.name)

    if (entry.isDirectory()) {
      walk(path, found)
    } else {
      found.push(path)
    }
  }

  return found
}

export const messagesFile = (root, code) =>
  join(root, 'src', 'locales', `${code}.json`)

// The codes of the files of src/locales.
export function localeCodes(root) {
  return readdirSync(join(root, 'src', 'locales'))
    .filter((file) => file.endsWith('.json'))
    .map((file) => file.slice(0, -'.json'.length))
    .sort()
}

// The name that the browsers know for a text: its path, with _ between the parts (ext.name gives ext_name).
const browserName = (path) => path.replaceAll('.', '_').replaceAll('-', '_')

// The paths of the texts of a nested object, with their text; what is neither a text nor a group is listed apart.
function leaves(object, prefix = '', found = {}, wrong = []) {
  for (const [key, value] of Object.entries(object)) {
    const path = prefix ? `${prefix}.${key}` : key

    if (typeof value === 'string') {
      found[path] = value
    } else if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      leaves(value, path, found, wrong)
    } else {
      wrong.push(path)
    }
  }

  return { found, wrong }
}

const readMessages = (root, code) =>
  JSON.parse(readFileSync(messagesFile(root, code), 'utf8'))

// What the pages read: the texts of the language, on one line.
export const shippedMessages = (root, code) =>
  JSON.stringify(readMessages(root, code))

// The names that the manifests ask for (__MSG_name__).
function manifestNames(root) {
  const text = walk(join(root, 'manifests'))
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n')

  return [
    ...new Set(
      [...text.matchAll(/__MSG_([A-Za-z0-9_@]+)__/g)].map((match) => match[1]),
    ),
  ]
}

// What the browser reads: only the texts that the manifest names, in its format ({ "ext_name": { "message": "..." } }).
// A language that lacks one leaves it to the default language, as the browser does.
export function browserMessages(root, code) {
  const { found } = leaves(readMessages(root, code))
  const names = manifestNames(root)
  const out = {}

  for (const [path, message] of Object.entries(found)) {
    if (names.includes(browserName(path))) {
      out[browserName(path)] = { message }
    }
  }

  return JSON.stringify(out)
}

// The texts that the code asks for: the literal ones, and the patterns of the ones it builds (`appearance.${key}`).
function usedPaths(root) {
  const messages = join('src', 'locales')
  const files = walk(join(root, 'src')).filter(
    (file) => /\.(ts|vue|html)$/.test(file) && !file.includes(messages),
  )
  const text = files.map((file) => readFileSync(file, 'utf8')).join('\n')
  const literal = new Set()
  const patterns = []

  for (const [, path] of text.matchAll(/\bt\(\s*'([^']+)'/g)) {
    literal.add(path)
  }

  for (const [, template] of text.matchAll(
    /`([A-Za-z0-9_@]{2,}[^`]*?\$\{[^`]*?)`/g,
  )) {
    const pieces = template.split(/\$\{[^}]*\}/).map(escape)
    patterns.push(new RegExp(`^${pieces.join(`${NAME_CHARACTERS}+`)}$`))
  }

  return { text, literal, patterns }
}

// Checks the languages of a project. An error stops the build; a warning is a text that falls back to the default language.
export function checkLocales(root) {
  const errors = []
  const warnings = []
  const files = []

  const manifest = JSON.parse(
    readFileSync(join(root, 'manifests', 'base.json'), 'utf8'),
  )
  const fallback = manifest.default_locale

  if (!fallback) {
    return {
      errors: ['manifests/base.json: "default_locale" is missing'],
      warnings,
      files,
    }
  }

  const codes = localeCodes(root)

  if (!codes.includes(fallback)) {
    return {
      errors: [
        `src/locales/${fallback}.json: the file of the default language is missing`,
      ],
      warnings,
      files,
    }
  }

  const listed = [
    ...readFileSync(
      join(root, 'src', 'locales', 'languages.ts'),
      'utf8',
    ).matchAll(/code: '([^']+)'/g),
  ].map((match) => match[1])

  for (const code of codes) {
    if (!listed.includes(code)) {
      errors.push(
        `src/locales/${code}.json: the language is not in the list of src/locales/languages.ts`,
      )
    }
  }

  for (const code of listed) {
    if (!codes.includes(code)) {
      errors.push(
        `src/locales/languages.ts: "${code}" has no file in src/locales`,
      )
    }
  }

  const all = {}

  for (const code of codes) {
    const file = messagesFile(root, code)
    const label = `src/locales/${code}.json`
    files.push(file)

    if (!existsSync(file)) {
      errors.push(`${label}: the file is missing`)
      continue
    }

    let messages

    try {
      messages = readMessages(root, code)
    } catch (error) {
      errors.push(`${label}: not valid JSON (${error.message})`)
      continue
    }

    const { found, wrong } = leaves(messages)
    all[code] = found

    for (const path of wrong) {
      errors.push(
        `${label}: "${path}" is not a text (it is a text, or a group of texts)`,
      )
    }

    for (const path of Object.keys(found)) {
      if (!path.split('.').every((segment) => SEGMENT.test(segment))) {
        errors.push(
          `${label}: "${path}" has a name with a character that is not allowed (A-Z a-z 0-9 _ @ -)`,
        )
      }
    }
  }

  const reference = all[fallback]

  if (!reference) {
    return { errors, warnings, files }
  }

  // The languages that lack the same texts are one warning, so that a text that nobody translated yet is not repeated.
  const lacking = new Map()

  for (const [code, found] of Object.entries(all)) {
    if (code === fallback) {
      continue
    }

    for (const path of Object.keys(found)) {
      if (!(path in reference)) {
        errors.push(
          `src/locales/${code}.json: "${path}" is not in ${fallback}, the default language`,
        )
      }
    }

    const missing = Object.keys(reference).filter((path) => !(path in found))

    if (missing.length > 0) {
      const names = missing.join(', ')
      lacking.set(names, [...(lacking.get(names) ?? []), code])
    }
  }

  for (const [names, codesLacking] of lacking) {
    const count = names.split(', ').length
    warnings.push(
      `src/locales/${codesLacking.join(', ')}: ${count} text(s) missing, shown in ${fallback}: ${names}`,
    )
  }

  const { text, literal, patterns } = usedPaths(root)
  const browserNames = new Set(Object.keys(reference).map(browserName))
  const named = manifestNames(root)

  for (const name of named) {
    if (!browserNames.has(name)) {
      errors.push(
        `a manifest asks for __MSG_${name}__, which ${fallback} does not have (its name is the path, with _ between the parts)`,
      )
    }
  }

  for (const path of literal) {
    if (!(path in reference)) {
      errors.push(
        `the code asks for "${path}", which ${fallback} does not have`,
      )
    }
  }

  for (const path of Object.keys(reference)) {
    const used =
      literal.has(path) ||
      named.includes(browserName(path)) ||
      patterns.some((pattern) => pattern.test(path)) ||
      new RegExp(
        `(?<!${NAME_CHARACTERS})${escape(path)}(?!${NAME_CHARACTERS})`,
      ).test(text)

    if (!used) {
      errors.push(
        `src/locales/${fallback}.json: "${path}" is not used, delete it so it does not ship`,
      )
    }
  }

  return { errors, warnings, files }
}
