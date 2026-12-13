/**
 * The ministries `/abonnieren` offers a feed for: those that sent a draft
 * into Begutachtung within the last twelve months (`subscribeMinistries`,
 * the reasons there). Read by `/api/abonnieren/ministerien` and by the
 * count of subscriptions on `/zugriffe`, which names a ministry's feed only
 * when its code is one of these (13.12.2026), so no code made up in an
 * address can stand on the page.
 *
 * Both halves of the Bund's feed, from the same cached leaves the feed
 * reads (no extra upstream load). Where the twelve months reach back into
 * the period before, that period's lists are read too, so the weeks after
 * a Periodenwechsel do not lose the ministries of the months before it.
 */
import { gpWindow, previousGp } from '#shared/utils/gp'
import { todayIso } from '#shared/utils/format'
import { subscribeMinistries, subscribeWindowStart, type SubscribeMinistry } from '#shared/utils/subscribeMinistries'

export async function loadSubscribeMinistries(): Promise<SubscribeMinistry[]> {
  const today = todayIso()
  const currentGp = await getCurrentGp()
  const prev = previousGp(currentGp)
  const start = gpWindow(currentGp)?.from
  const periods = prev && start && subscribeWindowStart(today) < start ? [currentGp, prev] : [currentGp]
  const halves = await Promise.all(periods.map(async (gp) => {
    const [{ items }, risOnly] = await Promise.all([getDraftsForGp(gp), getRisOnlyForGp(gp)])
    return { me: items, ris: risOnly.items }
  }))
  return subscribeMinistries(halves.flatMap((h) => h.me), halves.flatMap((h) => h.ris), today)
}
