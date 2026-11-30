/**
 * „Feedback zum Monitor" (30.11.2026): deletes inbox entries that nobody
 * read in time, once at start and then every six hours
 * (`utils/siteFeedback/store.ts`, `sweepSiteFeedback`).
 *
 * It runs whether the feature is on or off: a copy that switched the form
 * off still owes the deletion of what it took while it was on. With no
 * inbox on disk it reads one directory listing and does nothing.
 *
 * The timer is unref'd, so it never keeps a process alive, and cleared on
 * Nitro's `close`.
 */
import { SITE_FEEDBACK_SWEEP_INTERVAL_MS, sweepSiteFeedback } from '../utils/siteFeedback/store'

export default defineNitroPlugin((nitroApp) => {
  let warned = false
  const sweep = async () => {
    try {
      await sweepSiteFeedback()
    } catch (err) {
      // Once per process: a read-only inbox must show in the journal, but not
      // four times a day. The code only — a path names when an entry arrived.
      if (warned) return
      warned = true
      console.warn('[site-feedback] deleting old entries failed:', (err as NodeJS.ErrnoException)?.code ?? 'no code')
    }
  }

  void sweep()
  const timer = setInterval(() => void sweep(), SITE_FEEDBACK_SWEEP_INTERVAL_MS)
  timer.unref()

  nitroApp.hooks.hook('close', () => {
    clearInterval(timer)
  })
})
