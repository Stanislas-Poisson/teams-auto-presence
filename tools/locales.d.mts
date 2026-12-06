export function localeCodes(root: string): string[]
export function messagesFile(root: string, code: string): string
export function shippedMessages(root: string, code: string): string
export function browserMessages(root: string, code: string): string
export function checkLocales(root: string): {
  errors: string[]
  warnings: string[]
  files: string[]
}
