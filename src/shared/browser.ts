// The extension API, whichever the browser: Firefox has `browser`, the Chromium browsers have `chrome`, and both
// answer with promises in a Manifest V3 extension.
export const api: typeof chrome =
  (globalThis as { browser?: typeof chrome }).browser ?? chrome
