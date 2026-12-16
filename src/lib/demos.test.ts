import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { DEMOS, demoSeconds, demoStepAt } from './demos'
import { EYE_EXERCISES, MOVEMENT_EXERCISES } from './exercises'

describe('video demos', () => {
  it('has a demo for every exercise drawing, plus posture and water', () => {
    const anims = new Set(DEMOS.map((d) => d.anim))
    for (const e of [...EYE_EXERCISES, ...MOVEMENT_EXERCISES]) expect(anims.has(e.animation)).toBe(true)
    expect(anims.has('posture')).toBe(true)
    expect(anims.has('water')).toBe(true)
  })

  it('walks through the steps over 6–10 seconds', () => {
    const d = { anim: 'x', title: 'X', steps: ['a', 'b', 'c'] }
    expect(demoSeconds(d)).toBe(8)
    expect(demoStepAt(d, 0)).toBe(0)
    expect(demoStepAt(d, 2.7)).toBe(1)
    expect(demoStepAt(d, 7.99)).toBe(2)
    expect(demoStepAt(d, 99)).toBe(2)
    expect(demoSeconds({ ...d, steps: ['a'] })).toBe(6)
  })

  it('ships a light and a dark video for each demo, small enough for phones', () => {
    for (const d of DEMOS) {
      for (const theme of ['light', 'dark']) {
        const file = path.resolve(__dirname, `../../public/demos/${d.anim}-${theme}.mp4`)
        expect(fs.existsSync(file), file).toBe(true)
        expect(fs.statSync(file).size).toBeLessThan(400_000)
      }
    }
  })
})
