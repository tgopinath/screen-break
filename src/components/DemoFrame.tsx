import { useState } from 'react'
import { flushSync } from 'react-dom'
import { DEMOS, DEMO_BY_ANIM, demoSeconds, demoStepAt } from '../lib/demos'
import { Illustration } from './Illustration'

declare global {
  interface Window {
    /** Used by tools/make-demos.mjs: show the frame at `ms` and pause every animation there. */
    __demoSeek?: (ms: number) => void
    __demoSeconds?: number
    __demoList?: string[]
  }
}

/**
 * One frame of an exercise demo video (640×360), rendered at ?render-demo=<animation>&theme=light|dark.
 * Only the demo tool opens this; it never shows in the app.
 */
export function DemoFrame({ anim }: { anim: string }) {
  const demo = DEMO_BY_ANIM[anim]
  const [ms, setMs] = useState(0)
  if (!demo) return <p>Unknown demo</p>
  const total = demoSeconds(demo)
  window.__demoSeconds = total
  window.__demoList = DEMOS.map((d) => d.anim)
  window.__demoSeek = (t: number) => {
    flushSync(() => setMs(t))
    for (const a of document.getAnimations()) {
      a.pause()
      a.currentTime = t
    }
  }
  const step = demoStepAt(demo, ms / 1000)
  const isEye = anim.startsWith('eye-')
  return (
    <div className="flex h-[360px] w-[640px] items-center gap-8 overflow-hidden bg-bg px-10 text-text">
      <div className="grid h-[260px] w-[240px] shrink-0 place-items-center rounded-[32px] bg-mint/60">
        <Illustration name={anim} className={isEye ? 'h-32 w-52' : 'h-52 w-44'} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Screen Break · demo</div>
        <h1 className="mt-2 text-[28px] font-bold leading-tight">{demo.title}</h1>
        <div className="mt-5 flex items-start gap-3 rounded-2xl bg-surface px-4 py-3 text-[17px] leading-snug shadow-sm">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-mint text-sm font-bold text-primary-strong">{step + 1}</span>
          <span>{demo.steps[step]}</span>
        </div>
        <div className="mt-5 flex gap-1.5" aria-hidden>
          {demo.steps.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-primary' : 'bg-surface-2'}`} />
          ))}
        </div>
        <div className="mt-2 text-right text-xs text-muted tabular">{Math.min(total, Math.floor(ms / 1000))} / {total} s</div>
      </div>
    </div>
  )
}
