/**
 * Knip configuration - extends the @zairakai/js-dev-tools base config.
 * @see https://knip.dev/reference/configuration
 */

import baseConfig from '@zairakai/js-dev-tools/config/knip.config.js'

export default {
  ...baseConfig,
  // The entries of an extension are the pages and the content scripts that the manifest names, and the tools that the scripts run.
  entry: [
    'src/*/index.html',
    'src/content/{bridge,main}.ts',
    'tools/*.mjs',
    'tests/e2e/*.e2e.mjs',
  ],
  project: [
    'src/**/*.{ts,vue,scss}',
    'tools/**/*.{mjs,mts}',
    'tests/e2e/*.mjs',
  ],
  // Types of a plain module, read by TypeScript and not imported.
  ignore: ['tools/*.d.mts'],
  // axe-core is read as a file and run in the page by the accessibility test: it is never imported.
  ignoreDependencies: ['axe-core'],
  ignoreBinaries: [],
}
