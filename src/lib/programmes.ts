import type { BreakRecord, BreakStep } from './types'
import { EXERCISE_BY_ID } from './exercises'
import { DAY, startOfDay, uid } from './time'

// Themed programmes: short guided routines built from the same exercises as
// regular breaks, started by hand. Each one counts towards the reminders it
// covers, so stats stay honest.

export interface Programme {
  id: string
  name: string
  blurb: string
  when: string
  reminderIds: string[]
  /** Exercise ids, or 'posture' / 'water' for the built-in check steps. */
  steps: string[]
}

export const PROGRAMMES: Programme[] = [
  {
    id: 'wind-down',
    name: 'Wind down for sleep',
    blurb: 'Slow breathing and easy stretches to close the working day.',
    when: 'Evening, after your last screen session',
    reminderIds: ['movement'],
    steps: ['breathing', 'close', 'neck', 'shoulders', 'breathing'],
  },
  {
    id: 'posture-reset',
    name: 'Posture reset',
    blurb: 'Undo a long sit: check how you sit, then open the chest and back.',
    when: 'Mid-morning and mid-afternoon',
    reminderIds: ['posture', 'movement'],
    steps: ['posture', 'shoulders', 'back', 'neck', 'standing-stretch'],
  },
  {
    id: 'tired-eyes',
    name: 'Tired eyes',
    blurb: 'Blink, rest and refocus after a long stretch of reading.',
    when: 'Whenever your eyes feel dry or heavy',
    reminderIds: ['eye'],
    steps: ['blink', 'close', 'left-right', 'up-down', 'near-far', 'distance'],
  },
  {
    id: 'typing-hands',
    name: 'Hands and wrists',
    blurb: 'Loosen wrists and shoulders after a lot of typing.',
    when: 'After long typing or gaming sessions',
    reminderIds: ['movement'],
    steps: ['wrist', 'shoulders', 'neck', 'wrist'],
  },
  {
    id: 'morning-start',
    name: 'Morning start',
    blurb: 'Wake the body up before you sit down to work.',
    when: 'Before your first session',
    reminderIds: ['movement', 'hydration'],
    steps: ['full-body', 'standing-stretch', 'calf', 'breathing', 'water'],
  },
]

export const PROGRAMME_BY_ID: Record<string, Programme> = Object.fromEntries(PROGRAMMES.map((p) => [p.id, p]))

export function programmeSteps(p: Programme): BreakStep[] {
  const out: BreakStep[] = []
  const firstOf = (kind: string) => (p.reminderIds.includes(kind) ? kind : p.reminderIds[0])
  for (const id of p.steps) {
    if (id === 'posture') {
      out.push({ key: uid(), reminderId: firstOf('posture'), title: 'Check your posture', steps: ['Sit back fully in your chair.', 'Feet flat on the floor, knees at hip height.', 'Relax your shoulders; screen at eye level.'], durationSec: 15, animation: 'posture' })
      continue
    }
    if (id === 'water') {
      out.push({ key: uid(), reminderId: firstOf('hydration'), title: 'Drink some water', steps: ['Grab your glass or bottle.', 'Take a few slow sips.', 'Refill it for later if it is empty.'], durationSec: 30, animation: 'water' })
      continue
    }
    const e = EXERCISE_BY_ID[id]
    if (!e) continue
    const eye = ['distance', 'blink', 'close', 'left-right', 'up-down', 'near-far'].includes(e.id)
    out.push({
      key: uid(),
      reminderId: eye ? firstOf('eye') : firstOf('movement'),
      exerciseId: e.id,
      title: e.name,
      steps: e.steps,
      gentle: e.gentle,
      durationSec: e.id === 'distance' ? 20 : e.durationSec,
      animation: e.animation,
    })
  }
  return out
}

export const programmeDuration = (p: Programme) => programmeSteps(p).reduce((a, s) => a + s.durationSec, 0)

/** Days in the last 7 (including today) with at least one completed run of this programme. */
export function programmeDays(history: BreakRecord[], id: string, now: number): number {
  const from = startOfDay(now) - 6 * DAY
  const days = new Set<number>()
  for (const b of history) if (b.programmeId === id && b.status === 'completed' && b.endedAt >= from) days.add(startOfDay(b.endedAt))
  return days.size
}
