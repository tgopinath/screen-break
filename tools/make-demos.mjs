// Renders the exercise demo videos in public/demos/ from the app's own animated illustrations.
// Needs a built app (npm run build), Google Chrome and Xcode's swift. No ffmpeg, no stock footage.
//   node tools/make-demos.mjs            # every demo, light and dark
//   node tools/make-demos.mjs neck walk  # just these
import { spawn, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const ROOT = path.resolve(import.meta.dirname, '..')
const OUT = path.join(ROOT, 'public/demos')
const FPS = 24
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
fs.mkdirSync(OUT, { recursive: true })

const server = spawn('npx', ['vite', 'preview', '--port', '4319', '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 2500))
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' })
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 640, height: 360, deviceScaleFactor: 1 })
  await page.goto('http://localhost:4319/?render-demo=neck', { waitUntil: 'networkidle0' })
  const all = await page.evaluate(() => window.__demoList)
  const anims = process.argv.slice(2).length ? process.argv.slice(2) : all
  for (const anim of anims) {
    for (const theme of ['light', 'dark']) {
      await page.goto(`http://localhost:4319/?render-demo=${anim}&theme=${theme}`, { waitUntil: 'networkidle0' })
      await page.evaluate(() => document.fonts.ready)
      const seconds = await page.evaluate(() => window.__demoSeconds)
      const frames = fs.mkdtempSync(path.join(os.tmpdir(), `demo-${anim}-`))
      for (let i = 0; i < seconds * FPS; i++) {
        await page.evaluate((ms) => window.__demoSeek(ms), (i * 1000) / FPS)
        await page.screenshot({ path: path.join(frames, `${String(i).padStart(4, '0')}.png`) })
      }
      const file = path.join(OUT, `${anim}-${theme}.mp4`)
      execFileSync('swift', [path.join(ROOT, 'tools/encode-mp4.swift'), frames, String(FPS), file], { stdio: 'inherit' })
      fs.rmSync(frames, { recursive: true, force: true })
    }
  }
} finally {
  await browser.close()
  server.kill()
}
