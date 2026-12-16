# Screen Break

Eye rest & movement reminders. Work better. Rest your eyes. Move your body.

One React + TypeScript codebase runs as a web app and as a macOS / Windows desktop app (Electron) with a menu bar / system tray popover.

## Run

```bash
npm install
npm run dev            # web app at http://localhost:5173
npm run electron:dev   # desktop app against the Vite dev server
npm run electron:start # desktop app from a production build
npm test               # scheduler / engine / phone screen time / demo unit tests (Vitest)
```

## Package

```bash
npm run dist:mac   # .dmg + .zip in release/
npm run dist:win   # NSIS installer (run on Windows or with Wine)
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:dir   # quick unsigned local build
```

`build/icon.png` is generated from code: `node scripts/make-icon.cjs`.

## Architecture

| Module (spec name) | Where |
|---|---|
| TimerEngine / ReminderScheduler | `src/lib/scheduler.ts` (pure rules) + `src/lib/engine.ts` (runtime) |
| NotificationManager | `src/lib/notifications.ts`, native side in `electron/main.cjs` |
| Eye / Movement exercise managers | `src/lib/exercises.ts` |
| FocusSessionManager, ActivityTracker | `src/lib/engine.ts` (focus + work sessions) |
| AnalyticsEngine | `src/lib/analytics.ts` |
| SettingsManager / StorageManager | `src/lib/defaults.ts`, `src/lib/storage.ts` |
| Working schedule | `src/lib/schedule.ts` |
| SystemTrayManager | `electron/main.cjs`, popover UI `src/pages/TrayView.tsx` |
| Types | `src/lib/types.ts` |

Key design decisions:

- **Timestamps, not intervals.** Every reminder has an absolute `dueAt`. The 1-second tick only compares against `Date.now()`, so throttled or hidden windows never drift.
- **One scheduler.** The engine runs only in the main window (kept alive and unthrottled when hidden). The tray popover just mirrors a snapshot relayed by the main process, so duplicate timers are impossible.
- **No notification loops.** While a prompt is open its timers are held. Unanswered prompts become "missed" after 2 minutes and reschedule.
- **Combining.** Reminders due within 2 minutes of each other join one break (eye → movement → posture → hydration).
- **Sleep / away / outside hours** restart timers fresh instead of firing overdue reminders. A manual pause restores the remaining time.
- **Focus mode** holds everything except eye rest. Held reminders fire together when focus ends.
- **Analytics are derived only from recorded history.** Empty ranges show "—" or "No data recorded".

## Programmes, sounds and real screen time

- **Programmes** (dashboard): five themed guided routines built from the same exercises as breaks:
  Wind down for sleep, Posture reset, Tired eyes, Hands and wrists, Morning start. Each run is
  recorded as a manual break with its `programmeId`, and the card shows how many of the last 7 days
  you did it. Data in `src/lib/programmes.ts`.
- **Sounds** (Settings → Notifications): five synthesized chimes, a volume slider, and your own
  audio file (under 600 KB, kept in this device's localStorage only). `src/lib/sound.ts`.
- **Real screen time** (Settings → Schedule → Count only real screen time):
  - **Desktop app** (macOS, Windows): always on. It reads the system idle time and pauses on lock, sleep and
    suspend, so only time at the computer counts.
  - **Web, Chrome and Edge on a computer**: the Idle Detection API pauses timers while you are away or the
    screen is locked. It asks for permission first and is off by default. `src/lib/webIdle.ts`.
  - **Android app**: a small native plugin (`ScreenTime`, in the Capacitor shell in
    `tgopinath/android-wrappers/screen-break`) reads when the phone's screen was on, off or locked from
    Android's usage events, after you turn on *Usage access*. When you come back to Screen Break, time spent in
    other apps counts as screen time (a reminder that came due shows straight away); a screen-off stretch as
    long as your idle threshold counts as a break and the timers restart from its end. Only screen and lock
    events are read, never which apps you used. `src/lib/phoneScreen.ts`.
  - **iPhone app and other browsers**: not possible. Apple only shares device activity through its Screen
    Time API, which needs the Family Controls entitlement; other browsers have no idle API.
- **Video demos** (in a break: *Watch video demo*; Settings → Eye / Movement → Video demos): a short looping
  MP4 for every exercise, light and dark, in `public/demos/`. They're rendered from the app's own animated
  drawings, frame by frame in headless Chrome and encoded with AVFoundation: `npm run build && node
  tools/make-demos.mjs` (macOS, Google Chrome, Xcode). No stock or licensed footage.

## Test mode

Settings → General → Developer → Test mode: intervals become 10–30 s (minutes read as seconds), snooze becomes 10 s, focus sessions run in seconds.

## Desktop self-test

`SB_SELFTEST=/some/dir npx electron .` (add `SB_DEV_URL=...` for dev). It runs in a throwaway profile, drives the tray, close-to-tray, pause/resume, power events and a break, then writes screenshots and `report.json`.

## Hosting and phone apps

- Web: Vercel project `screen-break` (git-connected, push to main deploys; `vercel.json` skips the Electron binary download), live at https://screen-break-nine.vercel.app.
- Android: remote Capacitor shell in `~/Documents/android-wrappers/screen-break`; APK on GitHub release v1.0.0 together with the macOS DMG.
- iPhone: SwiftUI WKWebView shell, https://github.com/tgopinath/ScreenBreak-iOS.
- Inside the phone apps `src/lib/native.ts` loads the shared Kolam kits: Material Design 3 bars in the Android app, Apple HIG bars in the iPhone app. Browsers and the desktop app are unchanged. Preview with `?app=android`, `?app=ios`, `?app=web`.
- Portfolio screenshots: `node tools/shots.mjs` (captures the live site into `prototype/shots`).
