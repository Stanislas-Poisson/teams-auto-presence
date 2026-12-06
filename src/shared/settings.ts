import { LANGUAGE_CODES } from '../locales/languages'
import {
  DEFAULT_CONFIG,
  type PresenceConfig,
  normalizeConfig,
} from './presence'
import { THEME_CHOICES } from './themes'

// The look: the theme, the modes for people who cannot rely on colour or need more contrast, less movement, and the
// size and the spacing of the text. The page answers to them through attributes of the root element (appearance.ts).
// The vision modes change the colours of the messages and give them a sign: two colour-blind modes, and one for people
// who see no colour.
export const VISIONS = [
  'standard',
  'red-green',
  'blue-yellow',
  'monochrome',
] as const
// The contrast is apart from the vision, so that both can be chosen. "auto" follows the system (more contrast, forced colours).
export const CONTRASTS = ['auto', 'standard', 'high'] as const
// "auto" follows the system (reduced motion).
export const MOTIONS = ['auto', 'reduce'] as const
export const TEXT_SPACINGS = ['default', 'wide', 'wcag', 'widest'] as const
// The size of the text, in percent of the usual one.
export const TEXT_SCALES = [80, 90, 100, 110, 125, 150, 175, 200] as const

type Vision = (typeof VISIONS)[number]
type Contrast = (typeof CONTRASTS)[number]
type Motion = (typeof MOTIONS)[number]
type TextSpacing = (typeof TEXT_SPACINGS)[number]

export interface Settings {
  // Whether the extension forces the presence. Off, it does nothing on Teams.
  enabled: boolean
  // The schedule and the statuses. The key is the one that the first versions of the extension kept: the schedule of
  // a person who updates is still there.
  config: PresenceConfig
  locale: string
  // Whether the extension keeps a log (the Debug view). Off by default: nothing is recorded until it is turned on.
  debug: boolean
  // The id of a theme (src/shared/themes.ts), or "auto" to follow the system.
  theme: string
  vision: Vision
  contrast: Contrast
  motion: Motion
  textScale: number
  textSpacing: TextSpacing
}

export const DEFAULT_SETTINGS: Settings = {
  enabled: true,
  config: DEFAULT_CONFIG,
  locale: 'auto',
  debug: false,
  theme: 'auto',
  vision: 'standard',
  contrast: 'auto',
  motion: 'auto',
  textScale: 100,
  textSpacing: 'default',
}

const booleanOr = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback

const oneOf = <T>(list: readonly T[], value: unknown, fallback: T): T =>
  list.includes(value as T) ? (value as T) : fallback

// A value read from the storage that is not one of the choices (an old version, a file edited by hand) gives the default.
export function normalizeSettings(raw: Partial<Settings>): Settings {
  return {
    enabled: booleanOr(raw.enabled, DEFAULT_SETTINGS.enabled),
    config: normalizeConfig(raw.config),
    locale: oneOf(
      ['auto', ...LANGUAGE_CODES],
      raw.locale,
      DEFAULT_SETTINGS.locale,
    ),
    debug: booleanOr(raw.debug, DEFAULT_SETTINGS.debug),
    theme: oneOf(THEME_CHOICES, raw.theme, DEFAULT_SETTINGS.theme),
    vision: oneOf(VISIONS, raw.vision, DEFAULT_SETTINGS.vision),
    contrast: oneOf(CONTRASTS, raw.contrast, DEFAULT_SETTINGS.contrast),
    motion: oneOf(MOTIONS, raw.motion, DEFAULT_SETTINGS.motion),
    textScale: oneOf(TEXT_SCALES, raw.textScale, DEFAULT_SETTINGS.textScale),
    textSpacing: oneOf(
      TEXT_SPACINGS,
      raw.textSpacing,
      DEFAULT_SETTINGS.textSpacing,
    ),
  }
}
