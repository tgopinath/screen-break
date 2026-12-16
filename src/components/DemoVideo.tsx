import { useEffect, useState } from 'react'
import { DEMO_BY_ANIM, demoUrl } from '../lib/demos'
import { cx } from './ui'

const isDark = () => document.documentElement.classList.contains('dark')

/** Follows the app's light/dark switch, which toggles html.dark. */
function useDark() {
  const [dark, setDark] = useState(isDark)
  useEffect(() => {
    const mo = new MutationObserver(() => setDark(isDark()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => mo.disconnect()
  }, [])
  return dark
}

/** The short looping video demo for an exercise drawing (muted, no controls needed). */
export function DemoVideo({ anim, className, paused }: { anim: string; className?: string; paused?: boolean }) {
  const dark = useDark()
  const [failed, setFailed] = useState(false)
  const [el, setEl] = useState<HTMLVideoElement | null>(null)
  const url = demoUrl(anim, dark)
  useEffect(() => {
    if (!el) return
    if (paused) el.pause()
    else void el.play().catch(() => {})
  }, [el, paused, url])
  if (!url || failed) return null
  return (
    <video
      ref={setEl}
      key={url}
      src={url}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
      aria-label={`Video demo: ${DEMO_BY_ANIM[anim]?.title ?? 'exercise'}`}
      className={cx('aspect-video w-full rounded-2xl border border-border bg-surface object-cover', className)}
    />
  )
}

export const hasDemo = (anim: string) => !!DEMO_BY_ANIM[anim]
