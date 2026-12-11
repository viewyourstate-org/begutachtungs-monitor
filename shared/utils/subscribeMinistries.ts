/**
 * The ministries `/abonnieren` offers a feed for (11.12.2026): every
 * ministry that sent a draft into Begutachtung within the last twelve
 * months, in either half the Bund's feed reads (Parliament's
 * Ministerialentwürfe, RIS's Verordnungsentwürfe), lead or co-sender, by
 * the codes `/feed.xml?ressort=` matches.
 *
 * Why a window and not the period's list (`ministryFilterOptions`): a
 * period outlives its government. GP XXVIII's list still names the BMK and
 * the BMSGPK of before March 2025, whose feeds will stay empty for good,
 * beside their successors. The code keeps no list of current ministries,
 * and a hardcoded one would be wrong at the next government; a year of
 * drafts names the ministries that send them, in any country. A ministry
 * that has sent nothing for a year is not offered, and the page says so
 * and where its feed still is (the list's filter).
 *
 * PURE MODULE: no Nuxt auto-imports, no I/O.
 */

export interface SubscribeMinistry {
  code: string
  name: string
}

interface MeRow {
  ministryCode: string
  ministryName: string
  coMinistries?: readonly { code: string; name: string }[]
  /** ISO date the draft reached Parliament. */
  arrivedAt: string | null
}

interface RisRow {
  ministryCode: string
  ministryName: string
  /** ISO date the Begutachtung started. */
  startedAt: string | null
}

/** The window's first day: twelve months before `today`, both ISO dates. */
export function subscribeWindowStart(today: string): string {
  const [y, m, d] = today.split('-').map(Number) as [number, number, number]
  // 29 February has no twin a year earlier; the 28th is the day before it.
  const day = m === 2 && d === 29 ? 28 : d
  return `${y - 1}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** Sorted by name, as a reader looks for a ministry: by what it does, not by its code. */
export function subscribeMinistries(me: readonly MeRow[], ris: readonly RisRow[], today: string): SubscribeMinistry[] {
  const from = subscribeWindowStart(today)
  const byCode = new Map<string, string>()
  const add = (code: string, name: string) => {
    if (code && !byCode.has(code)) byCode.set(code, name || code)
  }
  for (const row of me) {
    if (!row.arrivedAt || row.arrivedAt < from) continue
    add(row.ministryCode, row.ministryName)
    for (const co of row.coMinistries ?? []) add(co.code, co.name)
  }
  for (const row of ris) {
    if (!row.startedAt || row.startedAt < from) continue
    add(row.ministryCode, row.ministryName)
  }
  return [...byCode.entries()]
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'de-AT'))
}
