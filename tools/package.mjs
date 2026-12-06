// Packs each built browser (dist/<browser>/) into dist/<name>-<version>-<browser>.zip, the file to send to the store.
// It runs after the build, the checks and the tests: it packs what they validated and builds nothing.
import { existsSync, readFileSync } from 'node:fs'
import { zipFolder } from './zip.mjs'

const read = (file) =>
  JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))
const { name, version } = read('../package.json')

for (const target of Object.keys(read('../browsers.json'))) {
  const dir = `dist/${target}`

  if (!existsSync(dir)) {
    throw new Error(`${dir} is missing: run the build first.`)
  }

  const zip = `dist/${name}-${version}-${target}.zip`

  console.info(`${zip}: ${zipFolder(dir, zip)} bytes`)
}
