// Real screen time on Android phones. The Android app (Capacitor shell) has a small native
// plugin, "ScreenTime", that reads when the phone's screen was on and off from Android's usage
// events (it needs the "Usage access" permission, which the person turns on in Settings).
// When the app comes back to the front after a while, the engine asks which parts of that time
// the screen was off, so time spent in other apps still counts as screen time and only a long
// enough screen-off stretch counts as a break, like idle time on the desktop.
//
// iPhone apps can't read this: Apple only shares device activity through the Screen Time API,
// which needs the Family Controls entitlement.

export interface OffInterval {
  start: number
  end: number
}

interface ScreenTimePlugin {
  status(): Promise<{ granted: boolean }>
  openSettings(): Promise<void>
  offIntervals(o: { from: number; to: number }): Promise<{ intervals: OffInterval[] }>
}

const plugin = (): ScreenTimePlugin | undefined =>
  typeof window !== 'undefined'
    ? (window as unknown as { Capacitor?: { Plugins?: { ScreenTime?: ScreenTimePlugin } } }).Capacitor?.Plugins?.ScreenTime
    : undefined

export const phoneScreenSupported = () => !!plugin()

export async function phoneScreenGranted(): Promise<boolean> {
  try {
    return !!(await plugin()?.status())?.granted
  } catch {
    return false
  }
}

export async function openPhoneScreenSettings() {
  try {
    await plugin()?.openSettings()
  } catch {
    /* ignore */
  }
}

/** Screen-off stretches between `from` and `to`, or null when they can't be read. */
export async function screenOffBetween(from: number, to: number): Promise<OffInterval[] | null> {
  const p = plugin()
  if (!p) return null
  try {
    const r = await p.offIntervals({ from, to })
    return Array.isArray(r?.intervals) ? r.intervals : null
  } catch {
    return null
  }
}

/**
 * What a gap (the app was in the background) means for the timers.
 * - `rest`: the screen was off for at least the idle threshold in one go, so that was a break;
 *   timers restart from `restartAt`, the end of the last such stretch.
 * - `screen`: the screen stayed on (other apps) apart from short blanks, so the time counts and
 *   timers keep running; anything that came due is shown now.
 */
export function decideGap(
  from: number,
  to: number,
  intervals: OffInterval[],
  idleThresholdMs: number,
): { kind: 'rest'; restartAt: number } | { kind: 'screen'; offMs: number } {
  let restartAt: number | null = null
  let offMs = 0
  for (const iv of intervals) {
    const s = Math.max(from, iv.start)
    const e = Math.min(to, iv.end)
    if (e <= s) continue
    offMs += e - s
    if (e - s >= idleThresholdMs && (restartAt === null || e > restartAt)) restartAt = e
  }
  return restartAt !== null ? { kind: 'rest', restartAt } : { kind: 'screen', offMs }
}
