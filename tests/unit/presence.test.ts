import { describe, expect, it } from 'vitest'
import {
  DEFAULT_CONFIG,
  STATUSES,
  formatTime,
  isInOrder,
  normalizeConfig,
  parseTime,
  targetStatus,
} from '../../src/shared/presence'

// 2026-12-07 is a Monday, 2026-12-05 a Saturday.
const monday = (hour: number, minute = 0) => new Date(2026, 11, 7, hour, minute)

describe('the status of the schedule', () => {
  const config = {
    ...DEFAULT_CONFIG,
    statusDuringWork: 'busy',
    statusDuringLunch: 'away',
    statusAfterWork: 'offline',
  } as const

  it('is the outside hours status before the start and after the end of the day', () => {
    expect(targetStatus(config, monday(8, 59))).toBe('offline')
    expect(targetStatus(config, monday(17, 0))).toBe('offline')
  })

  it('is the work status from the start to the lunch break, and after it', () => {
    expect(targetStatus(config, monday(9, 0))).toBe('busy')
    expect(targetStatus(config, monday(11, 59))).toBe('busy')
    expect(targetStatus(config, monday(13, 0))).toBe('busy')
    expect(targetStatus(config, monday(16, 59))).toBe('busy')
  })

  it('is the lunch status during the lunch break', () => {
    expect(targetStatus(config, monday(12, 0))).toBe('away')
    expect(targetStatus(config, monday(12, 59))).toBe('away')
  })

  it('is the outside hours status all day on Saturday and Sunday', () => {
    expect(targetStatus(config, new Date(2026, 11, 5, 10))).toBe('offline')
    expect(targetStatus(config, new Date(2026, 11, 6, 10))).toBe('offline')
  })
})

describe('the times', () => {
  it('are written with two digits and read back', () => {
    expect(formatTime({ h: 8, m: 5 })).toBe('08:05')
    expect(parseTime('08:05')).toEqual({ h: 8, m: 5 })
    expect(parseTime('8:05')).toEqual({ h: 8, m: 5 })
  })

  it('give nothing when the text is empty, broken or out of range', () => {
    for (const text of ['', 'abc', '24:00', '12:60', '1230']) {
      expect(parseTime(text), text).toBeNull()
    }
  })

  it('are in order when each one comes after the one before', () => {
    expect(isInOrder(DEFAULT_CONFIG.schedule)).toBe(true)
    expect(
      isInOrder({
        ...DEFAULT_CONFIG.schedule,
        lunchStart: { h: 8, m: 45 },
      }),
    ).toBe(false)
  })
})

describe('the configuration read from the storage', () => {
  it('is the default one when nothing is stored, or something that is not a configuration', () => {
    expect(normalizeConfig(undefined)).toEqual(DEFAULT_CONFIG)
    expect(normalizeConfig('x')).toEqual(DEFAULT_CONFIG)
  })

  it('keeps a configuration that the first versions stored', () => {
    const stored = {
      schedule: {
        workStart: { h: 9, m: 0 },
        lunchStart: { h: 12, m: 0 },
        lunchEnd: { h: 13, m: 0 },
        workEnd: { h: 17, m: 30 },
      },
      statusDuringWork: 'doNotDisturb',
      statusDuringLunch: 'beRightBack',
      statusAfterWork: 'away',
    }

    expect(normalizeConfig(stored)).toEqual(stored)
  })

  it('takes the default for a status that does not exist, and for a time that is wrong', () => {
    const config = normalizeConfig({
      schedule: { workStart: { h: 99, m: 0 } },
      statusDuringWork: 'invisible',
    })

    expect(config.statusDuringWork).toBe(DEFAULT_CONFIG.statusDuringWork)
    expect(config.schedule).toEqual(DEFAULT_CONFIG.schedule)
  })

  it('takes the default schedule when the times are not in order', () => {
    const config = normalizeConfig({
      schedule: {
        ...DEFAULT_CONFIG.schedule,
        workEnd: { h: 7, m: 0 },
      },
    })

    expect(config.schedule).toEqual(DEFAULT_CONFIG.schedule)
  })

  it('has the six statuses of Teams', () => {
    expect(STATUSES).toHaveLength(6)
  })
})
