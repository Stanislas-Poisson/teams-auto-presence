// Lists, adds or removes the browsers the extension supports. The list is browsers.json; the build, the zips and the
// CI read it, so removing a browser here removes it everywhere.
//
//   node tools/browsers.mjs list
//   node tools/browsers.mjs remove firefox
//   node tools/browsers.mjs add safari "Safari" manifests/safari.json
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const FILE = new URL('../browsers.json', import.meta.url)
const browsers = JSON.parse(readFileSync(FILE, 'utf8'))
const [command, name, label, manifest] = process.argv.slice(2)

const save = () => writeFileSync(FILE, `${JSON.stringify(browsers, null, 2)}\n`)

if (command === 'list') {
  for (const [id, { label: text }] of Object.entries(browsers)) {
    console.info(`${id}: ${text}`)
  }
} else if (command === 'remove') {
  if (!browsers[name]) {
    throw new Error(`Unknown browser: ${name}`)
  }

  if (Object.keys(browsers).length === 1) {
    throw new Error('The extension needs at least one browser.')
  }

  const file = browsers[name].manifest

  if (file && existsSync(file)) {
    rmSync(file)
  }

  delete browsers[name]

  save()

  console.info(`Removed ${name}.`)
} else if (command === 'add') {
  if (!name || !label) {
    throw new Error('Usage: add <id> <label> [manifest override]')
  }

  browsers[name] = { label, manifest: manifest ?? null }

  save()

  console.info(`Added ${name}.`)
} else {
  throw new Error('Usage: list | remove <id> | add <id> <label> [manifest]')
}
