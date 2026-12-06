// Packs a folder into a zip, with no tool of the system: the stores want a zip whose root is the extension itself.
import { zipSync } from 'fflate'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(join(dir, entry.name))
      : [join(dir, entry.name)],
  )
}

export function zipFolder(dir, target) {
  const entries = {}

  for (const file of files(dir)) {
    entries[relative(dir, file).split('\\').join('/')] = new Uint8Array(
      readFileSync(file),
    )
  }

  writeFileSync(target, zipSync(entries))

  return statSync(target).size
}
