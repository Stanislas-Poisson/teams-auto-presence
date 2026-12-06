// The manifest of a browser: the base, then what that browser changes (manifests/<browser>.json). An object is merged key by key, anything else
// (a list, a string) is replaced, so a browser can swap the whole `background` entry.
const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

export function merge(base, override) {
  const result = { ...base }

  for (const [key, value] of Object.entries(override)) {
    result[key] =
      isObject(value) && isObject(base[key]) ? merge(base[key], value) : value
  }

  return result
}

export function buildManifest(base, override, version) {
  return { ...merge(base, override), version }
}
