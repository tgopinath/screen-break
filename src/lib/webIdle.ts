// Idle Detection API (Chromium browsers on desktop). It reports whether the
// person has used the keyboard or mouse anywhere on the computer, and whether
// the screen is locked, so the web app can count only real screen time the
// way the desktop app does. Other browsers keep the old behaviour.

interface IdleDetectorLike extends EventTarget {
  userState: 'active' | 'idle' | null
  screenState: 'locked' | 'unlocked' | null
  start(opts: { threshold: number; signal?: AbortSignal }): Promise<void>
}
interface IdleDetectorCtor {
  new (): IdleDetectorLike
  requestPermission(): Promise<'granted' | 'denied'>
}

const ctor = (): IdleDetectorCtor | undefined =>
  typeof window !== 'undefined' ? (window as unknown as { IdleDetector?: IdleDetectorCtor }).IdleDetector : undefined

export const webIdleSupported = () => !!ctor()

/** Must be called from a click. Returns true when allowed. */
export async function requestWebIdle(): Promise<boolean> {
  const C = ctor()
  if (!C) return false
  try {
    return (await C.requestPermission()) === 'granted'
  } catch {
    return false
  }
}

/** Starts watching. Returns a stop function, or null when it could not start. */
export async function startWebIdle(thresholdMs: number, onChange: (idle: boolean) => void): Promise<(() => void) | null> {
  const C = ctor()
  if (!C) return null
  try {
    const d = new C()
    const ac = new AbortController()
    const fire = () => onChange(d.userState === 'idle' || d.screenState === 'locked')
    d.addEventListener('change', fire)
    await d.start({ threshold: Math.max(60_000, thresholdMs), signal: ac.signal })
    return () => {
      d.removeEventListener('change', fire)
      ac.abort()
    }
  } catch {
    return null
  }
}
