import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App'
import { TrayView } from './pages/TrayView'
import { isTrayWindow } from './lib/platform'
import { initNative } from './lib/native'
import { DemoFrame } from './components/DemoFrame'

// tools/make-demos.mjs renders the exercise demo videos from this page.
const demo = new URLSearchParams(location.search).get('render-demo')
if (demo) {
  document.documentElement.classList.toggle('dark', new URLSearchParams(location.search).get('theme') === 'dark')
  createRoot(document.getElementById('root')!).render(<DemoFrame anim={demo} />)
} else {
  createRoot(document.getElementById('root')!).render(<StrictMode>{isTrayWindow ? <TrayView /> : <App />}</StrictMode>)
  if (!isTrayWindow) void initNative()
}
