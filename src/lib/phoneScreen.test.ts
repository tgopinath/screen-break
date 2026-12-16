import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Engine } from './engine'
import { NotificationManager } from './notifications'
import { decideGap } from './phoneScreen'
import { StorageManager, type KeyValueStore } from './storage'
import { MIN, SEC } from './time'

const T0 = new Date(2026, 10, 17, 10, 0, 0).getTime() // a Tuesday, inside working hours
let t = T0
let kv: KeyValueStore

function memStore(): KeyValueStore {
  const m = new Map<string, string>()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
}

function makeEngine() {
  const notifier = new NotificationManager()
  vi.spyOn(notifier, 'notify').mockReturnValue(true)
  const e = new Engine({ storage: new StorageManager(kv), clock: () => t, notifier, sound: false })
  e.updateSettings((s) => {
    s.onboarded = true
    for (const r of s.reminders) r.enabled = r.id === 'eye'
  })
  e.tick()
  return e
}

beforeEach(() => {
  t = T0
  kv = memStore()
})

describe('decideGap', () => {
  const from = 0, to = 60 * MIN, five = 5 * MIN

  it('counts the gap as screen time when the screen stayed on', () => {
    expect(decideGap(from, to, [], five)).toEqual({ kind: 'screen', offMs: 0 })
  })

  it('ignores short screen-off blanks but adds them up', () => {
    const d = decideGap(from, to, [{ start: 10 * MIN, end: 12 * MIN }, { start: 30 * MIN, end: 34 * MIN }], five)
    expect(d).toEqual({ kind: 'screen', offMs: 6 * MIN })
  })

  it('treats one long screen-off stretch as a break and restarts from its end', () => {
    const d = decideGap(from, to, [{ start: 5 * MIN, end: 7 * MIN }, { start: 20 * MIN, end: 40 * MIN }], five)
    expect(d).toEqual({ kind: 'rest', restartAt: 40 * MIN })
  })

  it('clips stretches to the gap', () => {
    expect(decideGap(10 * MIN, 20 * MIN, [{ start: 0, end: 13 * MIN }], five)).toEqual({ kind: 'screen', offMs: 3 * MIN })
    expect(decideGap(10 * MIN, 20 * MIN, [{ start: 0, end: 18 * MIN }], five)).toEqual({ kind: 'rest', restartAt: 18 * MIN })
  })
})

describe('engine on the phone', () => {
  it('shows a due reminder when the screen stayed on in other apps', () => {
    const e = makeEngine()
    const prev = t
    t += 30 * MIN
    e.applyPhoneGap(prev, t, [], 5 * MIN)
    expect(e.runtime.prompt?.reminderIds).toEqual(['eye'])
  })

  it('restarts the timers after a long screen-off stretch', () => {
    const e = makeEngine()
    const prev = t
    t += 30 * MIN
    e.applyPhoneGap(prev, t, [{ start: prev + MIN, end: prev + 25 * MIN }], 5 * MIN)
    expect(e.runtime.prompt).toBeNull()
    // Restarted at the end of the stretch (25 min in): the eye reminder is due 20 min after that.
    expect(e.runtime.dueAt.eye).toBe(prev + 25 * MIN + 20 * MIN)
  })

  it('falls back to a fresh restart when the screen history is unavailable', () => {
    const e = makeEngine()
    const prev = t
    t += 30 * MIN
    e.applyPhoneGap(prev, t, null, 5 * MIN)
    expect(e.runtime.prompt).toBeNull()
    expect(e.runtime.dueAt.eye).toBe(t + 20 * MIN)
    t += SEC
  })
})
