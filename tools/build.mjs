// Builds the extension once per browser in browsers.json: dist/<browser>/, ready to load unpacked.
// BROWSER=firefox node tools/build.mjs builds only that one. The zips are made afterwards by tools/package.mjs.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const browsers = JSON.parse(
  readFileSync(new URL('../browsers.json', import.meta.url), 'utf8'),
)
// The scripts of src/content, which are built apart: a content script cannot import a module.
const CONTENT_SCRIPTS = ['bridge', 'main']
const only = process.env.BROWSER
const targets = only ? [only] : Object.keys(browsers)

for (const target of targets) {
  if (!browsers[target]) {
    throw new Error(
      `Unknown browser: ${target}. Known: ${Object.keys(browsers).join(', ')}`,
    )
  }

  console.info(`Building for ${target}…`)

  const run = (args, env) => {
    const { status } = spawnSync('npx', ['vite', 'build', ...args], {
      stdio: 'inherit',
      env: { ...process.env, BROWSER: target, ...env },
    })

    if (status !== 0) {
      process.exit(status ?? 1)
    }
  }

  // The pages first (it empties the folder), then each script that runs in the page of Teams, one file each.
  run([])

  for (const script of CONTENT_SCRIPTS) {
    run(['--config', 'vite.content.config.ts'], { CONTENT: script })
  }
}
