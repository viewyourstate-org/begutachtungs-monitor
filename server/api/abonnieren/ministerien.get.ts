/**
 * GET /api/abonnieren/ministerien → the ministries `/abonnieren` offers a
 * feed for: those that sent a draft into Begutachtung within the last
 * twelve months (`subscribeMinistries`, the reasons there).
 *
 * Both halves of the Bund's feed, from the same cached leaves the feed
 * reads (no extra upstream load). Where the twelve months reach back into
 * the period before, that period's lists are read too, so the weeks after
 * a Periodenwechsel do not lose the ministries of the months before it.
 */
import { gpWindow, previousGp } from '#shared/utils/gp'
import { todayIso } from '#shared/utils/format'
import { subscribeMinistries, subscribeWindowStart, type SubscribeMinistry } from '#shared/utils/subscribeMinistries'

export default defineEventHandler(async (): Promise<{ ministries: SubscribeMinistry[] }> => {
  const today = todayIso()
  const currentGp = await getCurrentGp()
  const prev = previousGp(currentGp)
  const start = gpWindow(currentGp)?.from
  const periods = prev && start && subscribeWindowStart(today) < start ? [currentGp, prev] : [currentGp]
  const halves = await Promise.all(periods.map(async (gp) => {
    const [{ items }, risOnly] = await Promise.all([getDraftsForGp(gp), getRisOnlyForGp(gp)])
    return { me: items, ris: risOnly.items }
  }))
  return {
    ministries: subscribeMinistries(halves.flatMap((h) => h.me), halves.flatMap((h) => h.ris), today),
  }
})
