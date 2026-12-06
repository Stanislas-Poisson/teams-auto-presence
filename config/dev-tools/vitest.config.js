/**
 * Project Vitest configuration.
 * Extends the @zairakai/js-dev-tools base config - customize as needed.
 *
 * Example of adding project-specific settings (e.g. Vue plugin, jsdom):
 *   import vue from '@vitejs/plugin-vue'
 *   export default mergeConfig(baseConfig, defineConfig({
 *     plugins: [vue()],
 *     test: {
 *       environment: 'jsdom',
 *     },
 *   }))
 */

import baseConfig from '@zairakai/js-dev-tools/config/vitest.config.js'
import { defineConfig, mergeConfig } from 'vitest/config'

// The coverage counts the code that the unit tests can reach. What they cannot reach is checked in a real browser by the
// end-to-end tests (make e2e): the Vue components, the styles, the pages and their entry points, the bridge of the
// Teams page (the e2e tests play it against a fake Teams), and the files of the languages (checked at the build by
// tools/locales.mjs). In CI the coverage has a global threshold: when a page is added,
// its entry points are already left out, and the code that it adds to src/shared is to be covered by a unit test.
export default mergeConfig(
  baseConfig,
  defineConfig({
    test: {
      coverage: {
        exclude: [
          'src/locales/*.json',
          'src/**/*.vue',
          'src/**/*.scss',
          'src/**/*.html',
          'src/**/main.ts',
          'src/**/routes.ts',
          'src/content/bridge.ts',
        ],
      },
    },
  }),
)
