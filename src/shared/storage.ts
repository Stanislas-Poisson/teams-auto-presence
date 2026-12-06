import { api } from './browser'

// The storage of the extension: what must last, from one visit to the next. The live state of a page is in the
// stores (src/stores), which read from here once and write here when they change.
export async function read<T extends object>(defaults: T): Promise<T> {
  return (await api.storage.local.get({ ...defaults })) as unknown as T
}

export async function write(patch: object): Promise<void> {
  await api.storage.local.set(patch)
}

// Calls back with the keys that changed, whichever page of the extension changed them.
export function onChanged(
  callback: (changes: Record<string, unknown>) => void,
): void {
  api.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') {
      return
    }

    callback(
      Object.fromEntries(
        Object.entries(changes).map(([key, change]) => [key, change.newValue]),
      ),
    )
  })
}
