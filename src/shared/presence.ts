// What the extension does to the presence of Teams: the statuses, the schedule, and the calls to the presence API of
// Teams. The page of Teams runs content/main.ts, which asks this file for the status to force and for the call to make;
// the options page uses it to check what the person typed. One implementation of the schedule, for both.

// The six statuses of the presence menu of Teams. The key is the identifier kept in the settings and in the log, never
// the name shown (which follows the language of Teams).
export const STATUSES = [
  'available',
  'busy',
  'doNotDisturb',
  'beRightBack',
  'away',
  'offline',
] as const

export type Status = (typeof STATUSES)[number]

// The body of the call for each status. Busy and Offline were read in a HAR of Teams; the others are the values of the
// documented Microsoft Graph enumeration (the same backend), not read one by one in a HAR.
export const PAYLOADS: Record<Status, Record<string, string>> = {
  available: { availability: 'Available' },
  busy: { availability: 'Busy' },
  doNotDisturb: { availability: 'DoNotDisturb' },
  beRightBack: { availability: 'BeRightBack' },
  away: { availability: 'Away' },
  offline: { availability: 'Offline', activity: 'OffWork' },
}

// The internal endpoint of Teams (not the public Microsoft Graph API), seen in a HAR.
export const PRESENCE_API = '/ups/global/v1/me/forceavailability/'

// The fixed headers of the call, as Teams sends them.
export const STATIC_HEADERS: Record<string, string> = {
  'content-type': 'application/json',
  behavioroverride: 'redirectAs404',
  'x-ms-client-user-agent': 'Teams-V2-Web',
  'x-ms-client-type': 'cdlworker',
  'x-ms-client-consumer-type': 'teams4life',
  'x-ms-client-caller': 'TeamsClient:setPresenceAvailability',
}

// The name of the messages between the two content scripts and the popup: Teams has its own postMessage traffic.
export const NS = 'teams-auto-presence'

export interface Time {
  h: number
  m: number
}

export interface Schedule {
  workStart: Time
  lunchStart: Time
  lunchEnd: Time
  workEnd: Time
}

// What the person chooses: the four times and the status of each part of the day.
export interface PresenceConfig {
  schedule: Schedule
  statusDuringWork: Status
  statusDuringLunch: Status
  statusAfterWork: Status
}

export const DEFAULT_CONFIG: PresenceConfig = {
  schedule: {
    workStart: { h: 9, m: 0 },
    lunchStart: { h: 12, m: 0 },
    lunchEnd: { h: 13, m: 0 },
    workEnd: { h: 17, m: 0 },
  },
  statusDuringWork: 'busy',
  statusDuringLunch: 'away',
  statusAfterWork: 'offline',
}

const toMinutes = (time: Time): number => time.h * 60 + time.m

export const formatTime = (time: Time): string =>
  `${String(time.h).padStart(2, '0')}:${String(time.m).padStart(2, '0')}`

// "08:45" gives { h: 8, m: 45 }; an empty or broken text gives nothing.
export function parseTime(text: string): Time | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text)

  if (!match) {
    return null
  }

  const time = { h: Number(match[1]), m: Number(match[2]) }

  return isTime(time) ? time : null
}

const isTime = (value: unknown): value is Time =>
  typeof value === 'object' &&
  value !== null &&
  Number.isInteger((value as Time).h) &&
  Number.isInteger((value as Time).m) &&
  (value as Time).h >= 0 &&
  (value as Time).h <= 23 &&
  (value as Time).m >= 0 &&
  (value as Time).m <= 59

// The four times in the order of the day: start, lunch start, lunch end, end.
export const isInOrder = (schedule: Schedule): boolean =>
  toMinutes(schedule.workStart) < toMinutes(schedule.lunchStart) &&
  toMinutes(schedule.lunchStart) < toMinutes(schedule.lunchEnd) &&
  toMinutes(schedule.lunchEnd) < toMinutes(schedule.workEnd)

const isStatus = (value: unknown): value is Status =>
  STATUSES.includes(value as Status)

// A configuration read from the storage (an old version, a file edited by hand): a part that is not right gives the
// default of that part, and a schedule whose times are not in order gives the default schedule.
export function normalizeConfig(raw: unknown): PresenceConfig {
  const config = (typeof raw === 'object' && raw !== null ? raw : {}) as {
    schedule?: Partial<Record<keyof Schedule, unknown>>
  } & Partial<Record<Exclude<keyof PresenceConfig, 'schedule'>, unknown>>
  const times = config.schedule ?? {}
  const keys = ['workStart', 'lunchStart', 'lunchEnd', 'workEnd'] as const
  const schedule = Object.fromEntries(
    keys.map((key) => [
      key,
      isTime(times[key])
        ? { h: times[key].h, m: times[key].m }
        : DEFAULT_CONFIG.schedule[key],
    ]),
  ) as unknown as Schedule

  return {
    schedule: isInOrder(schedule) ? schedule : DEFAULT_CONFIG.schedule,
    statusDuringWork: isStatus(config.statusDuringWork)
      ? config.statusDuringWork
      : DEFAULT_CONFIG.statusDuringWork,
    statusDuringLunch: isStatus(config.statusDuringLunch)
      ? config.statusDuringLunch
      : DEFAULT_CONFIG.statusDuringLunch,
    statusAfterWork: isStatus(config.statusAfterWork)
      ? config.statusAfterWork
      : DEFAULT_CONFIG.statusAfterWork,
  }
}

// The status to force at a given moment: the "outside hours" status before the start, after the end, and all day on
// Saturday and Sunday.
export function targetStatus(config: PresenceConfig, now: Date): Status {
  const day = now.getDay()

  if (day === 0 || day === 6) {
    return config.statusAfterWork
  }

  const minutes = now.getHours() * 60 + now.getMinutes()
  const { workStart, lunchStart, lunchEnd, workEnd } = config.schedule

  if (minutes < toMinutes(workStart)) {
    return config.statusAfterWork
  }

  if (minutes < toMinutes(lunchStart)) {
    return config.statusDuringWork
  }

  if (minutes < toMinutes(lunchEnd)) {
    return config.statusDuringLunch
  }

  if (minutes < toMinutes(workEnd)) {
    return config.statusDuringWork
  }

  return config.statusAfterWork
}

// What the script of the Teams page tells the popup: kept in the storage by the bridge, so that the popup reads it
// without asking a tab.
export interface RuntimeState {
  target: Status
  lastApplied: Status | null
  paused: boolean
  pausedTargetStatus: Status | null
  skypeTokenCaptured: boolean
  updatedAt: number
}
