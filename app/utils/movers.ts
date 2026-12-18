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
 * of other ticked routes stay. No count beside an option: a row of counts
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
 * The select's value: '' for every mover, else one recorded set of Klubs,
 * its names in German collation joined by a comma („GRÜNE,ÖVP").
 */
export type MoverFilter = string

/** A set's value in the address: its Klubs, sorted, joined by a comma. */
export function moverSetValue(klubs: readonly string[]): MoverFilter {
  return sortKlubs([...new Set(klubs)]).join(',')
}

/** The address's value read back: a set of known Klubs (sorted), or '' for anything else. */
export function parseMoverFilter(v: unknown): MoverFilter {
  const raw = (firstQueryValue(v) ?? '').trim()
  const klubs = raw.split(',').map((k) => k.trim()).filter(Boolean)
  return klubs.length && klubs.every((k) => KLUB_NAMES.has(k)) ? moverSetValue(klubs) : ''
}

/**
 * An Initiativantrag under a value: exactly the recorded set. A part of it
 * does not count, nor does a set with other Klubs beside them. An Antrag
 * whose Klubs could not be read stands under no value but ''.
 */
export function moverAdmitsAntrag(f: MoverFilter, a: Pick<AntragRow, 'moverClubs'>): boolean {
  if (!f) return true
  return !!a.moverClubs?.length && moverSetValue(a.moverClubs) === f
}

/** The words of the select and of what it says. */
export const MOVER_FILTER_DE = {
  /** The select's name, for a screen reader (`<label>`), and the chip's lead. */
  label: 'Eingebracht von',
  /** The option that narrows nothing. */
  all: 'Eingebracht von: alle',
  /**
   * The select stands disabled with these reasons where it cannot apply
   * (`moverUnavailableFor`). `ministry` is the select „Ministerium"'s
   * reason too, while a value of this one applies.
   */
  reasons: {
    ministry: 'Anträge sind keinem Ministerium zugeordnet',
    eu: 'nicht mit „Setzt EU-Recht um“',
    /** Under „Mit Entwurf", „Ohne Entwurf" or „Ohne zugeordneten Entwurf": the Initiativanträge are no rows of their own there. */
    begutachtung: (label: string) => `nicht mit „${label}“`,
  },
} as const

/** A value's label, as its option and its chip say it: its Klubs. */
export function moverLabelDe(f: MoverFilter): string {
  return f ? klubsDe(f.split(',')) : MOVER_FILTER_DE.all
}

/** The chip of the closed panel: „Eingebracht von: GRÜNE und ÖVP". */
export function moverChipDe(f: MoverFilter): string {
  return `${MOVER_FILTER_DE.label}: ${moverLabelDe(f)}`
}

export interface MoverSelectOption {
  value: MoverFilter
  label: string
}

/**
 * The select's options: „alle", then every set the period's Anträge record,
 * by name in German collation. The sets come from the Anträge as they
 * arrive; the chosen value stands even before them, so a link never lands on
 * a blank select (the Ministerien's rule).
 */
export function moverSelectFor(o: { chosen: MoverFilter; sets: readonly (readonly string[])[] }): MoverSelectOption[] {
  const sets = new Set(o.sets.filter((s) => s.length).map(moverSetValue))
  if (o.chosen) sets.add(o.chosen)
  const bySet = [...sets].sort((a, b) => klubsDe(a.split(',')).localeCompare(klubsDe(b.split(',')), 'de'))
  return ['', ...bySet].map((value) => ({ value, label: moverLabelDe(value) }))
}

/**
 * Why the select cannot apply, or null: a Ministerium or „Setzt EU-Recht
 * um" chosen, which no Antrag carries; and a value of „Entwurf" (by its
 * label), under which the Initiativanträge are no rows of their own — they
 * stand only where „Entwurf" holds all (`antragRowsOf`). Under a norm that
 * is no law the route itself stands disabled (`FACETS_DE.reasons.lawsOnly`).
 */
export function moverUnavailableFor(o: { ministry: string; eu: string; lawsOnly: string | null; begutachtungLabel: string | null }): string | null {
  if (o.ministry) return MOVER_FILTER_DE.reasons.ministry
  if (o.eu) return MOVER_FILTER_DE.reasons.eu
  if (o.lawsOnly) return o.lawsOnly
  return o.begutachtungLabel ? MOVER_FILTER_DE.reasons.begutachtung(o.begutachtungLabel) : null
}

/**
 * The one line a value that does not apply gets: which, why, and that the
 * list is not cut by it (`facetUnavailableNote`'s form).
 */
export function moverUnavailableNote(f: MoverFilter, reason: string): string {
  return `„${moverLabelDe(f)}“: ${reason}; die Liste ist deshalb nicht danach gefiltert.`
}

/** An Initiativantrag's row: its movers' Klubs by their act, or nothing where they could not be read (`antragMoversGapDe`). */
export function antragMoversDe(a: Pick<AntragRow, 'moverClubs'>): string | null {
  return a.moverClubs?.length ? moversNoteDe(a.moverClubs) : null
}

/** A committee's motion's row: the committee its record names, or „einem Ausschuss" (`committeeMovedByDe`). Never a Klub. */
export function committeeMoverDe(v: Pick<OpenVorlage, 'kind' | 'committee'>): string | null {
  if (v.kind !== 'ausschussantrag') return null
  return committeeMovedByDe(v.committee)
}

/**
 * The Anträge of the period whose Betreff names no Klubs (`clubsOfBetreff`
 * null): their rows name no mover, and they stand under no option of
 * „Eingebracht von". Said once, never left to silence. None in GP XXVIII
 * (183 of 183 named, measured 17.12.2026 over the cached records of
 * 14.11.2026; `docs/decisions/lists.md`).
 */
export function antragMoversGapDe(items: readonly Partial<Pick<AntragRow, 'moverClubs'>>[]): string | null {
  // An answer from before the field (no key) is not counted as unread.
  const n = items.filter((a) => a.moverClubs === null || a.moverClubs?.length === 0).length
  if (!n) return null
  return gapDe('unreadable', `bei ${countLabelDe(n, 'Initiativantrag', 'Initiativanträgen')}, welche Klubs ${n === 1 ? 'ihn' : 'sie'} eingebracht haben; ${n === 1 ? 'er steht' : 'sie stehen'} unter keiner Auswahl von „${MOVER_FILTER_DE.label}“.`)
}
