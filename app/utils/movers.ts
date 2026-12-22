/**
 * „Eingebracht von" on the Bund's list (17.12.2026, maintainer's decision;
 * Klubs only since 18.12.2026): who brought an Initiativantrag in, as
 * Parliament records it, as words on the row and as a select that narrows
 * the list.
 *
 * What a row says: an Initiativantrag names the Klubs list 101 records for
 * its movers, „eingebracht von NEOS, ÖVP und SPÖ" (`moversNoteDe`, the words
 * of `/zahlen`'s fold); a committee's motion names the committee its record
 * names, „eingebracht vom Verfassungsausschuss", or „eingebracht von einem
 * Ausschuss" where the record does not say which, never a Klub: Parliament
 * records none for a committee's motion. Nothing else on the list names a
 * mover.
 *
 * What the select offers (`moverSelectFor`): every set of Klubs the
 * period's Anträge record, by name in German collation and never by size,
 * and nothing else — no committees (a kind of motion, which the route's
 * chip „Ausschussantrag" chooses), no keyword, no governing Klubs first. It
 * is a property of the route „Initiativantrag": choosing a set ticks that
 * route, unticking it clears the set (`coherentMovers` in
 * `draftFilters.ts`), and a set narrows the Initiativanträge only — the rows
 * of other ticked routes stay. It is drawn only where the Initiativanträge
 * can be rows of the view (`facetsStanding`: the Bund's list, a law norm,
 * „Entwurf" all or „Ohne Entwurf"), and nowhere else. No count beside an option: a row of counts
 * per Klub side by side would be a figure per Klub without an official
 * yardstick (`docs/decisions/framing.md`). The list's own count line stays.
 *
 * Pure: the page and `/bund` read it, vitest tests it.
 */
import type { AntragRow, OpenVorlage } from '#shared/types'
import { committeeMovedByDe, KLUB_NAMES, klubsDe, moversNoteDe, sortKlubs } from '#shared/utils/clubs'
import { countLabelDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { firstQueryValue } from '#shared/utils/queryParams'

/** The address's parameter: `?eingebracht=GRÜNE,ÖVP`. */
export const MOVERS_PARAM = 'eingebracht'

/**
 * The select's value: '' for every mover, `MOVERS_NONE` for the Anträge
 * whose record names no Klub, else one recorded set of Klubs, its names in
 * German collation joined by a comma („GRÜNE,ÖVP").
 */
export type MoverFilter = string

/**
 * The value „Kein Klub genannt" (`?eingebracht=ohne`, maintainer,
 * 19.12.2026): the Initiativanträge whose Betreff names no Klub (one in GP
 * XXVI, 934/A). Until then they stood under no value but „Alle Klubs", and
 * a sentence said so; now they have an option of their own, offered while
 * one stands in the period.
 */
export const MOVERS_NONE = 'ohne'

/** A set's value in the address: its Klubs, sorted, joined by a comma. */
export function moverSetValue(klubs: readonly string[]): MoverFilter {
  return sortKlubs([...new Set(klubs)]).join(',')
}

/** The address's value read back: a set of known Klubs (sorted), or '' for anything else. */
export function parseMoverFilter(v: unknown): MoverFilter {
  const raw = (firstQueryValue(v) ?? '').trim()
  if (raw === MOVERS_NONE) return MOVERS_NONE
  const klubs = raw.split(',').map((k) => k.trim()).filter(Boolean)
  return klubs.length && klubs.every((k) => KLUB_NAMES.has(k)) ? moverSetValue(klubs) : ''
}

/**
 * An Initiativantrag under a value: exactly the recorded set. A part of it
 * does not count, nor does a set with other Klubs beside them. An Antrag
 * whose record names no Klub stands under '' and `MOVERS_NONE`; an answer
 * from before the field (no key) under '' alone. A committee's motion
 * (22.12.2026) under every value: the set is a value of „Klubs", and the
 * motion stands by „Ausschüsse" (`antragRowsOf`), which the set does not
 * narrow, as a Ministerium does not narrow the Klubs' rows.
 */
export function moverAdmitsAntrag(f: MoverFilter, a: Pick<AntragRow, 'moverClubs'> & Partial<Pick<AntragRow, 'kind'>>): boolean {
  if (!f || a.kind === 'ausschussantrag') return true
  if (f === MOVERS_NONE) return a.moverClubs === null || a.moverClubs?.length === 0
  return !!a.moverClubs?.length && moverSetValue(a.moverClubs) === f
}

/** The words of the select and of what it says. */
export const MOVER_FILTER_DE = {
  /**
   * The select's name, for a screen reader (`<label>`), and the chip's lead:
   * „Klubs", as the Ministerium's select is „Ministerium" (maintainer,
   * 19.12.2026). „Eingebracht von" names the tick boxes above it; both under
   * one name were announced alike.
   */
  label: 'Klubs',
  /** The option that narrows nothing. */
  all: 'Alle Klubs',
  /** The option for the Anträge whose record names no Klub (`MOVERS_NONE`). */
  none: 'Kein Klub genannt',
} as const

/** A value's label, as its option and its chip say it: its Klubs. */
export function moverLabelDe(f: MoverFilter): string {
  if (f === MOVERS_NONE) return MOVER_FILTER_DE.none
  return f ? klubsDe(f.split(',')) : MOVER_FILTER_DE.all
}

/** The chip of the closed panel: „Klubs: GRÜNE und ÖVP". */
export function moverChipDe(f: MoverFilter): string {
  return `${MOVER_FILTER_DE.label}: ${moverLabelDe(f)}`
}

export interface MoverSelectOption {
  value: MoverFilter
  label: string
}

/**
 * The select's options: „alle", then every set the period's Anträge record,
 * by name in German collation, and „Kein Klub genannt" last while an Antrag
 * of the period names none (`unnamed`). The sets come from the Anträge as
 * they arrive; the chosen value stands even before them, so a link never
 * lands on a blank select (the Ministerien's rule).
 */
export function moverSelectFor(o: { chosen: MoverFilter; sets: readonly (readonly string[])[]; unnamed?: boolean }): MoverSelectOption[] {
  const sets = new Set(o.sets.filter((s) => s.length).map(moverSetValue))
  if (o.chosen && o.chosen !== MOVERS_NONE) sets.add(o.chosen)
  const bySet = [...sets].sort((a, b) => klubsDe(a.split(',')).localeCompare(klubsDe(b.split(',')), 'de'))
  const none = o.unnamed || o.chosen === MOVERS_NONE ? [MOVERS_NONE] : []
  return ['', ...bySet, ...none].map((value) => ({ value, label: moverLabelDe(value) }))
}

/** An Initiativantrag's row: its movers' Klubs by their act, or nothing where they could not be read (`antragMoversGapDe`). */
export function antragMoversDe(a: Pick<AntragRow, 'moverClubs'> & Partial<Pick<AntragRow, 'kind' | 'committee'>>): string | null {
  // A committee's motion names its committee, as its open row and its law's do (22.12.2026).
  if (a.kind === 'ausschussantrag') return committeeMovedByDe(a.committee)
  return a.moverClubs?.length ? moversNoteDe(a.moverClubs) : null
}

/** A committee's motion's row: the committee its record names, or „einem Ausschuss" (`committeeMovedByDe`). Never a Klub. */
export function committeeMoverDe(v: Pick<OpenVorlage, 'kind' | 'committee'>): string | null {
  if (v.kind !== 'ausschussantrag') return null
  return committeeMovedByDe(v.committee)
}

/**
 * The Anträge of the period whose Betreff names no Klubs (`clubsOfBetreff`
 * null): their rows name no mover, and of the Klub select's values they
 * stand under „Kein Klub genannt" alone. Said once, never left to silence,
 * where the select stands. None in GP XXVIII (183 of 183 named, measured
 * 17.12.2026 over the cached records of 14.11.2026;
 * `docs/decisions/lists.md`).
 */
export function antragMoversGapDe(items: readonly Partial<Pick<AntragRow, 'moverClubs' | 'kind'>>[]): string | null {
  // An answer from before the field (no key) is not counted as unread; a
  // committee's motion has no Klubs to read (22.12.2026).
  const n = items.filter((a) => a.kind !== 'ausschussantrag' && (a.moverClubs === null || a.moverClubs?.length === 0)).length
  if (!n) return null
  return gapDe('unreadable', `bei ${countLabelDe(n, 'Initiativantrag', 'Initiativanträgen')}, welche Klubs ${n === 1 ? 'ihn' : 'sie'} eingebracht haben; ${n === 1 ? 'er steht' : 'sie stehen'} unter „${MOVER_FILTER_DE.none}“.`)
}
