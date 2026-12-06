import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// The scripts that run in the page of Teams (src/content). A content script is a single file with no import, so each
// one is built apart, as a self-contained script, in the folder that vite.config.ts has already filled. tools/build.mjs
// runs this once for each script (CONTENT=bridge|main) after the build of the pages.
export default defineConfig(() => {
  const browser = process.env.BROWSER ?? 'chromium'
  const script = process.env.CONTENT ?? 'main'

  return {
    root: 'src',
    publicDir: false as const,
    build: {
      outDir: resolve(import.meta.dirname, 'dist', browser),
      emptyOutDir: false,
      target: 'es2022',
      lib: {
        entry: resolve(import.meta.dirname, `src/content/${script}.ts`),
        name: `autoPresence_${script}`,
        formats: ['iife' as const],
        fileName: () => `content/${script}.js`,
      },
    },
  }
})
