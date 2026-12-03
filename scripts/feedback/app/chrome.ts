/**
 * The reading app's window: Google Chrome as an app window, in private
 * mode, with a profile of its own that is deleted afterwards (03.12.2026,
 * maintainer).
 *
 * WHY CHROME, AND WHY THIS WINDOW. `/datenschutz#feedback` says the
 * original is stored nowhere but the server. The terminal kept that
 * without effort; a browser can break it without a sign. Measured with
 * `pnpm feedback:browser-check` (made-up entries carrying a random marker,
 * every file written anywhere during the run searched for it):
 *
 * - The original arrives by `fetch` with `no-store` and was found in no
 *   file, in any setup.
 * - Without private mode, the rewrite in a text box stood in Chrome's
 *   session file (`Sessions/Apps_…`, as UTF-16): Chrome keeps a form's
 *   contents to restore a window. With `--incognito` it writes no session
 *   file, and nothing was found. The app's text box carries
 *   `autocomplete="off"` as a second guard, which Chrome does not keep
 *   either (`ui/components/ReviewPane.vue`).
 * - `--app` opens a window without tabs and address bar (32 px of frame,
 *   the title bar alone), so nothing else opens in it.
 * - A profile of its own carries no extension: none can read the page,
 *   an AI assistant's extension included, which would send it to its
 *   provider. It is deleted when the window has closed.
 *
 * - Nothing but 127.0.0.1 is reachable from the window: every request
 *   goes to a proxy on a port where nothing listens, and every host name
 *   but 127.0.0.1 resolves to nothing. Chrome leaves 127.0.0.1 out of any
 *   proxy by itself. The flags against Chrome's services alone were
 *   measured not to be enough: with them, the window still held about ten
 *   connections to Google's servers while it was open, one to the push
 *   service's port 5228. With the lockout it held none. What Chrome sends
 *   there is not known, so it is not allowed to send anything.
 *
 * The flags past those keep Chrome from trying (translation would send
 * the text to Google; a crash report could carry memory) and from asking
 * the reader anything on its first start.
 *
 * Rejected the same day: Electron and Tauri. Electron brings its own
 * Chromium of about 100 MB into every install of the repository, and its
 * security fixes as a steady stream of alerts; Tauri's side of the app is
 * Rust, so the reading's tested TypeScript would be written twice. What
 * they would have bought, a window that stores nothing, Chrome gives with
 * these flags.
 */
import { spawn } from 'node:child_process'
import { accessSync, constants, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/** Environment variable for another Chrome binary (a beta, Chromium, Linux). */
export const CHROME_ENV = 'BM_FEEDBACK_CHROME'
export const DEFAULT_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

/** The Chrome binary to start, or null when there is none to run. */
export function chromePath(env: NodeJS.ProcessEnv): string | null {
  const path = env[CHROME_ENV]?.trim() || DEFAULT_CHROME
  try {
    accessSync(path, constants.X_OK)
    return path
  } catch {
    return null
  }
}

/** The command line of the window. Every flag is part of the measured setup (header). */
export function chromeArgs(profileDir: string, url: string): string[] {
  return [
    `--user-data-dir=${profileDir}`,
    `--app=${url}`,
    '--incognito',
    // The lockout (header): no request leaves 127.0.0.1. Port 9 is
    // „discard", which nothing on a desktop serves.
    '--proxy-server=http://127.0.0.1:9',
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
    '--disable-extensions',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-sync',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-default-apps',
    '--disable-client-side-phishing-detection',
    '--disable-domain-reliability',
    '--disable-breakpad',
    '--disable-crash-reporter',
    // A new profile would otherwise ask the keychain for Chrome's key.
    '--use-mock-keychain',
    '--password-store=basic',
    '--disable-features=Translate,AutofillServerCommunication,OptimizationHints,MediaRouter',
    '--window-size=1280,900',
  ]
}

export interface ChromeWindow {
  /** This Chrome's main process; its helpers are its children. */
  pid: number | undefined
  /** The window's own profile; deleted by `removeProfile`. */
  profileDir: string
  /** Resolves when this Chrome has exited, however. */
  exited: Promise<void>
  /** Ends this Chrome: politely, then after ten seconds by force. */
  close: () => Promise<void>
  removeProfile: () => void
}

export function openChromeWindow(chrome: string, url: string): ChromeWindow {
  const profileDir = mkdtempSync(join(tmpdir(), 'bm-fb-chrome-'))
  const child = spawn(chrome, chromeArgs(profileDir, url), { stdio: 'ignore' })
  let gone = false
  const exited = new Promise<void>((resolve) => {
    child.on('exit', () => {
      gone = true
      resolve()
    })
    child.on('error', () => {
      gone = true
      resolve()
    })
  })
  return {
    pid: child.pid,
    profileDir,
    exited,
    close: async () => {
      if (gone) return
      child.kill('SIGTERM')
      const timer = setTimeout(() => child.kill('SIGKILL'), 10_000)
      await exited
      clearTimeout(timer)
    },
    removeProfile: () => rmSync(profileDir, { recursive: true, force: true }),
  }
}
