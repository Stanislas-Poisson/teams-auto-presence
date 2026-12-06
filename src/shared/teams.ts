import { api } from './browser'

// The pages of Teams that the extension works on: the hosts of the manifest, the only place that lists them.
export const teamsUrls = (): string[] =>
  api.runtime.getManifest().host_permissions ?? []
