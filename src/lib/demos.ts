import { EYE_EXERCISES, MOVEMENT_EXERCISES } from './exercises'

// Short video demos, one per exercise drawing. They're rendered from the app's own animated
// illustrations by `node tools/make-demos.mjs` (headless Chrome captures each frame, AVFoundation
// encodes it as H.264), in a light and a dark version, and live in public/demos/.

export interface Demo {
  anim: string
  title: string
  steps: string[]
}

const POSTURE: Demo = {
  anim: 'posture',
  title: 'Check your posture',
  steps: ['Sit back fully in your chair.', 'Feet flat on the floor, knees at hip height.', 'Relax your shoulders; screen at eye level.'],
}
const WATER: Demo = { anim: 'water', title: 'Drink some water', steps: ['Grab your glass or bottle.', 'Take a few slow sips.', 'Refill it for later if it is empty.'] }

export const DEMOS: Demo[] = [
  ...[...EYE_EXERCISES, ...MOVEMENT_EXERCISES].map((e) => ({ anim: e.animation, title: e.name, steps: e.steps })),
  POSTURE,
  WATER,
]

export const DEMO_BY_ANIM: Record<string, Demo> = Object.fromEntries(DEMOS.map((d) => [d.anim, d]))

/** Seconds a demo runs before it loops: about 2.5 s per step, 6–10 s in all. */
export const demoSeconds = (d: Demo) => Math.min(10, Math.max(6, Math.round(d.steps.length * 2.5)))

/** The step shown at `t` seconds into the demo. */
export const demoStepAt = (d: Demo, t: number) => Math.min(d.steps.length - 1, Math.floor((t / demoSeconds(d)) * d.steps.length))

/** URL of the demo video for an illustration, or null when there's none (custom reminders). */
export function demoUrl(anim: string, dark: boolean): string | null {
  if (!DEMO_BY_ANIM[anim]) return null
  return `${import.meta.env.BASE_URL}demos/${anim}-${dark ? 'dark' : 'light'}.mp4`
}
