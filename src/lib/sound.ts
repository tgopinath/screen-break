// Soft synthesized chimes — no audio files to ship. A custom sound picked by
// the user is kept on this device only (localStorage, data URL).

export type ChimeId = 'chime' | 'bell' | 'marimba' | 'soft' | 'birdsong' | 'custom'

export const CHIMES: { id: ChimeId; label: string }[] = [
  { id: 'chime', label: 'Chime' },
  { id: 'bell', label: 'Temple bell' },
  { id: 'marimba', label: 'Marimba' },
  { id: 'soft', label: 'Soft pulse' },
  { id: 'birdsong', label: 'Bird chirp' },
  { id: 'custom', label: 'My sound' },
]

const CUSTOM_KEY = 'screen-break:v1:custom-sound'
/** Data URLs above this size are refused so localStorage never fills up. */
export const MAX_CUSTOM_BYTES = 600 * 1024

let ctx: AudioContext | null = null
let volume = 0.8

export function setVolume(v: number) {
  volume = Math.min(1, Math.max(0, v))
}

function audio() {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, start: number, dur: number, gain = 0.08, type: OscillatorType = 'sine', glideTo?: number) {
  const a = audio()
  if (!a) return
  const g0 = gain * volume * 1.25
  if (g0 <= 0) return
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, a.currentTime + start)
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, a.currentTime + start + dur * 0.8)
  g.gain.setValueAtTime(0, a.currentTime + start)
  g.gain.linearRampToValueAtTime(g0, a.currentTime + start + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur)
  o.connect(g).connect(a.destination)
  o.start(a.currentTime + start)
  o.stop(a.currentTime + start + dur + 0.05)
}

/** Reminder sounds, each a short synthesized pattern. */
const PATTERNS: Record<Exclude<ChimeId, 'custom'>, () => void> = {
  chime() {
    tone(659, 0, 0.5)
    tone(880, 0.18, 0.7)
  },
  bell() {
    // Inharmonic partials give a bell-like ring.
    for (const [f, g] of [[392, 0.07], [784, 0.04], [1046, 0.025], [1568, 0.015]] as const) tone(f, 0, 2.2, g)
  },
  marimba() {
    for (const [i, f] of [523, 659, 784].entries()) {
      tone(f, i * 0.13, 0.35, 0.08, 'triangle')
      tone(f * 4, i * 0.13, 0.08, 0.015)
    }
  },
  soft() {
    tone(330, 0, 0.9, 0.06)
    tone(330, 1, 0.9, 0.05)
  },
  birdsong() {
    tone(2200, 0, 0.12, 0.04, 'sine', 3400)
    tone(2400, 0.16, 0.12, 0.04, 'sine', 3600)
    tone(2000, 0.4, 0.18, 0.035, 'sine', 3000)
  },
}

export function loadCustomSound(): string | null {
  try {
    return localStorage.getItem(CUSTOM_KEY)
  } catch {
    return null
  }
}

/** Saves a picked audio file. Returns an error message, or null when saved. */
export async function saveCustomSound(file: File): Promise<string | null> {
  if (!file.type.startsWith('audio/')) return 'Pick an audio file (MP3, WAV, OGG or M4A).'
  if (file.size > MAX_CUSTOM_BYTES) return `That file is too big. Pick one under ${Math.round(MAX_CUSTOM_BYTES / 1024)} KB.`
  const url = await new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = () => rej(r.error)
    r.readAsDataURL(file)
  })
  try {
    localStorage.setItem(CUSTOM_KEY, url)
    return null
  } catch {
    return 'Could not save the sound on this device.'
  }
}

export function clearCustomSound() {
  try {
    localStorage.removeItem(CUSTOM_KEY)
  } catch {
    /* ignore */
  }
}

export function playChime(id: ChimeId) {
  if (id === 'custom') {
    const url = loadCustomSound()
    if (url && typeof Audio !== 'undefined') {
      const el = new Audio(url)
      el.volume = volume
      void el.play().catch(() => PATTERNS.chime())
      return
    }
    id = 'chime'
  }
  ;(PATTERNS[id] ?? PATTERNS.chime)()
}

let chosen: ChimeId = 'chime'
export function setChime(id: ChimeId) {
  chosen = id
}

export const sounds = {
  reminder() {
    playChime(chosen)
  },
  step() {
    tone(784, 0, 0.25, 0.05)
  },
  complete() {
    tone(523, 0, 0.4)
    tone(659, 0.12, 0.4)
    tone(784, 0.24, 0.8)
  },
}
