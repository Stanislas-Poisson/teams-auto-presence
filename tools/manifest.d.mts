export function merge<T extends object>(base: T, override: object): T
export function buildManifest(
  base: object,
  override: object,
  version: string,
): Record<string, unknown>
