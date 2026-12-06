// The themes: light and dark are the bases, any other theme is built on one and only changes tokens (HOWTO.md#the-themes).
type ThemeBase = 'light' | 'dark'

export interface Theme {
  id: string
  base: ThemeBase
}

export const THEMES: readonly Theme[] = [
  { id: 'light', base: 'light' },
  { id: 'dark', base: 'dark' },
]

export const THEME_CHOICES: readonly string[] = [
  'auto',
  ...THEMES.map((theme) => theme.id),
]

export const themeOf = (id: string): Theme | undefined =>
  THEMES.find((theme) => theme.id === id)
