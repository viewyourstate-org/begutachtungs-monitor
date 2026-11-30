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
 *
 * It also warns, once at start, when the form is on but
 * `shared/data/site-feedback-groups.json` has no `collectingSince` (01.12.2026):
 * until that day is set, `/feedback` cannot name a month that owes its
 * round, and the promise of a round at the end of each month goes unwatched.
 */
import { isSiteFeedbackOn } from '#shared/utils/siteFeedback'
import groups from '../../shared/data/site-feedback-groups.json'
import { SITE_FEEDBACK_SWEEP_INTERVAL_MS, sweepSiteFeedback } from '../utils/siteFeedback/store'

export default defineNitroPlugin((nitroApp) => {
  if (isSiteFeedbackOn(useRuntimeConfig().public.siteFeedback) && groups.collectingSince === null) {
    console.warn('[site-feedback] the form is on, but collectingSince is null: set it in shared/data/site-feedback-groups.json to the day the form went live, or /feedback never says that a month owes its round')
  }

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
