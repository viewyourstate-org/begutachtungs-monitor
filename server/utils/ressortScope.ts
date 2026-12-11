/**
 * One ministry's share of the Bund's drafts, for `/feed.xml?ressort=` and
 * `/kalender.ics?ressort=` alike (11.12.2026: the calendar learned the
 * scope the feed had, and the rule moved here so the two cannot drift).
 *
 * Parliament's half takes the lead OR a co-sender, the rule of the list's
 * own filter: a draft two ministries sent stays in the scope of each. The
 * RIS half names one ministry per record. The name is the scoped
 * ministry's own, which on a co-sent draft is not the lead's.
 *
 * PURE MODULE: no Nuxt auto-imports, no I/O.
 */

/**
 * A code as RIS and Parliament write them, umlauts included (BMKÖS, the
 * period before: its list's filter offers it, so its links must answer);
 * anything else is no ministry.
 */
export const RESSORT_RE = /^\p{L}{2,20}$/u

interface MeRow {
  ministryCode: string
  ministryName: string
  coMinistries: readonly { code: string; name: string }[]
}

interface RisRow {
  ministryCode: string
  ministryName: string
}

export function scopeToRessort<M extends MeRow, R extends RisRow>(
  code: string,
  me: readonly M[],
  ris: readonly R[],
): { me: M[]; ris: R[]; name: string | null } {
  const meScoped = me.filter((item) => item.ministryCode === code || item.coMinistries.some((m) => m.code === code))
  const risScoped = ris.filter((item) => item.ministryCode === code)
  const fromMe = meScoped
    .flatMap((item) => [{ code: item.ministryCode, name: item.ministryName }, ...item.coMinistries])
    .find((m) => m.code === code && m.name)?.name
  return { me: meScoped, ris: risScoped, name: fromMe ?? risScoped.find((item) => item.ministryName)?.ministryName ?? null }
}
