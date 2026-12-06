import vue from '@vitejs/plugin-vue'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { type Plugin, defineConfig } from 'vite'
import {
  browserMessages,
  checkLocales,
  localeCodes,
  shippedMessages,
} from './tools/locales.mjs'
import { buildManifest } from './tools/manifest.mjs'

const read = (file: string) =>
  JSON.parse(readFileSync(resolve(import.meta.dirname, file), 'utf8'))

// Writes dist/<browser>/manifest.json: the base manifest, what the browser changes, and the version of package.json.
function manifest(browser: string): Plugin {
  return {
    name: 'extension-manifest',
    generateBundle() {
      const { version } = read('package.json')
      const file = read('browsers.json')[browser]?.manifest
      const override = file ? read(file) : {}
      const source = JSON.stringify(
        buildManifest(read('manifests/base.json'), override, version),
        null,
        2,
      )
      this.emitFile({ type: 'asset', fileName: 'manifest.json', source })
    },
  }
}

// Checks the languages (tools/locales.mjs), writes dist/<browser>/locales/<code>.json for the pages and
// _locales/<code>/messages.json for the browser (the name and the description of the extension).
function locales(): Plugin {
  const root = import.meta.dirname

  return {
    name: 'extension-locales',
    buildStart() {
      const { errors, warnings, files } = checkLocales(root)

      for (const file of files) {
        this.addWatchFile(file)
      }

      for (const warning of warnings) {
        this.warn(warning)
      }

      if (errors.length > 0) {
        this.error(`The languages are not right:\n  ${errors.join('\n  ')}`)
      }
    },
    generateBundle() {
      for (const code of localeCodes(root)) {
        this.emitFile({
          type: 'asset',
          fileName: `locales/${code}.json`,
          source: shippedMessages(root, code),
        })
        this.emitFile({
          type: 'asset',
          fileName: `_locales/${code}/messages.json`,
          source: browserMessages(root, code),
        })
      }
    },
  }
}

// One build per browser (tools/build.mjs sets BROWSER). The pages are the index.html of the folders of src/. The scripts
// that run in the page of Teams are built apart (vite.content.config.ts): a content script cannot import a module.
export default defineConfig(() => {
  const browser = process.env.BROWSER ?? 'chromium'

  return {
    root: 'src',
    base: './',
    publicDir: resolve(import.meta.dirname, 'public'),
    plugins: [vue(), manifest(browser), locales()],
    build: {
      outDir: resolve(import.meta.dirname, 'dist', browser),
      emptyOutDir: true,
      target: 'es2022',
      rollupOptions: {
        input: {
          options: resolve(import.meta.dirname, 'src/options/index.html'),
          popup: resolve(import.meta.dirname, 'src/popup/index.html'),
        },
        output: { entryFileNames: 'assets/[name]-[hash].js' },
      },
    },
  }
})
