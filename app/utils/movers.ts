/**
 * „Eingebracht von" on the Bund's list (17.12.2026, maintainer's decision):
 * who brought an Initiativantrag or a committee's motion in, as Parliament
 * records it, as words on the row and as a select that narrows the list.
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
 * period's Anträge record, by name in German collation and never by size;
 * „Ausschüsse"; and the governing Klubs of the period
 * (`shared/utils/governingKlubs.ts`), labelled with their names alone and
 * collecting every recorded set within them, alone or with the committees'
 * motions — the second is what `/bund`'s preview of open motions links to.
 * No count beside an option: a row of counts per Klub side by side would be
 * a figure per Klub without an official yardstick
 * (`docs/decisions/framing.md`). The list's own count line stays.
 *
 * Pure: the page and `/bund` read it, vitest tests it.
 */
import type { AntragRow, OpenVorlage } from '#shared/types'
import { committeeMovedByDe, KLUB_NAMES, klubsDe, moversNoteDe, sortKlubs } from '#shared/utils/clubs'
import { countLabelDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { movedWithin } from '#shared/utils/governingKlubs'
import { firstQueryValue } from '#shared/utils/queryParams'

/** The address's parameter: `?eingebracht=koalition`, `?eingebracht=GRÜNE,ÖVP`. */
export const MOVERS_PARAM = 'eingebracht'

/**
 * The select's value: '' for every mover; `koalition` the governing Klubs'
 * Anträge; `koalition-ausschuesse` those and the committees' motions;
 * `ausschuesse` the committees' motions; else one recorded set of Klubs,
 * its names in German collation joined by a comma („GRÜNE,ÖVP").
 */
export type MoverFilter = string

export const MOVERS_COALITION = 'koalition'
export const MOVERS_COALITION_COMMITTEES = 'koalition-ausschuesse'
export const MOVERS_COMMITTEES = 'ausschuesse'

const KEYWORDS: ReadonlySet<string> = new Set([MOVERS_COALITION, MOVERS_COALITION_COMMITTEES, MOVERS_COMMITTEES])

/** A set's value in the address: its Klubs, sorted, joined by a comma. */
export function moverSetValue(klubs: readonly string[]): MoverFilter {
  return sortKlubs([...new Set(klubs)]).join(',')
}

/** The address's value read back: a keyword, a set of known Klubs (sorted), or '' for anything else. */
export function parseMoverFilter(v: unknown): MoverFilter {
  const raw = (firstQueryValue(v) ?? '').trim()
  if (KEYWORDS.has(raw)) return raw
  const klubs = raw.split(',').map((k) => k.trim()).filter(Boolean)
  return klubs.length && klubs.every((k) => KLUB_NAMES.has(k)) ? moverSetValue(klubs) : ''
}

/** Whether the value collects by the governing Klubs. */
export function isCoalitionFilter(f: MoverFilter): boolean {
  return f === MOVERS_COALITION || f === MOVERS_COALITION_COMMITTEES
}

/** Which row kinds a value admits: the Initiativanträge, the open committees' motions. */
export function moverRowKinds(f: MoverFilter): { antraege: boolean; ausschuesse: boolean } {
  if (!f) return { antraege: true, ausschuesse: true }
  return {
    antraege: f !== MOVERS_COMMITTEES,
    ausschuesse: f === MOVERS_COMMITTEES || f === MOVERS_COALITION_COMMITTEES,
  }
}

/**
 * An Initiativantrag under a value: the governing Klubs' (a recorded set
 * within them, `movedWithin`), or exactly one recorded set. An Antrag whose
 * Klubs could not be read stands under no value but ''.
 */
export function moverAdmitsAntrag(f: MoverFilter, a: Pick<AntragRow, 'moverClubs'>, governing: readonly string[] | null): boolean {
  if (!f) return true
  if (!moverRowKinds(f).antraege) return false
  if (isCoalitionFilter(f)) return !!governing && movedWithin(a.moverClubs, governing)
  return !!a.moverClubs?.length && moverSetValue(a.moverClubs) === f
}

/** An open Vorlage or motion under a value: only a committee's motion, and only where the value takes the committees. */
export function moverAdmitsVorlage(f: MoverFilter, v: Pick<OpenVorlage, 'kind'>): boolean {
  if (!f) return true
  return moverRowKinds(f).ausschuesse && v.kind === 'ausschussantrag'
}

/** The words of the select and of what it says. */
export const MOVER_FILTER_DE = {
  /** The select's name, for a screen reader (`<label>`), and the chip's lead. */
  label: 'Eingebracht von',
  /** The option that narrows nothing. */
  all: 'Eingebracht von: alle',
  committees: 'Ausschüsse',
  /** The select stands disabled with this reason where the view holds no Anträge (`moverUnavailable`). */
  reasons: {
    view: 'nur mit „Stellungnahme möglich“ oder unter „Alle Initiativanträge“',
    ministry: 'Anträge sind keinem Ministerium zugeordnet',
    eu: 'nicht mit „Setzt EU-Recht um“',
    /** A committees' option under „Alle Initiativanträge", which holds no committee's motion. */
    committees: 'nicht unter „Alle Initiativanträge“',
    /** The governing Klubs' option for a period the configuration holds none for. */
    coalition: 'für diese Gesetzgebungsperiode nicht hinterlegt',
  },
} as const

/**
 * The governing Klubs' option by their names alone (17.12.2026): „NEOS,
 * ÖVP und SPÖ (auch einzeln oder zu zweit)", „GRÜNE und ÖVP (auch
 * einzeln)". The parenthesis says that a part of them counts too.
 */
export function coalitionLabelDe(klubs: readonly string[]): string {
  const names = klubsDe(klubs)
  if (klubs.length <= 1) return names
  if (klubs.length === 2) return `${names} (auch einzeln)`
  if (klubs.length === 3) return `${names} (auch einzeln oder zu zweit)`
  return `${names} (auch nur einige davon)`
}

/** A value's label, as its option and its chip say it. A set the address names reads as its Klubs. */
export function moverLabelDe(f: MoverFilter, governing: readonly string[] | null): string {
  if (!f) return MOVER_FILTER_DE.all
  if (f === MOVERS_COMMITTEES) return MOVER_FILTER_DE.committees
  if (isCoalitionFilter(f)) {
    const klubs = governing ? coalitionLabelDe(governing) : 'Klubs der Bundesregierung'
    return f === MOVERS_COALITION ? klubs : `${klubs} und ${MOVER_FILTER_DE.committees}`
  }
  return klubsDe(f.split(','))
}

/** The chip of the closed panel: „Eingebracht von: GRÜNE und ÖVP". */
export function moverChipDe(f: MoverFilter, governing: readonly string[] | null): string {
  return `${MOVER_FILTER_DE.label}: ${moverLabelDe(f, governing)}`
}

export interface MoverSelectOption {
  value: MoverFilter
  label: string
  disabled: boolean
}

/**
 * The select's options: „alle", the governing Klubs' two options (where the
 * configuration holds the period), every set the period's Anträge record by
 * name, „Ausschüsse" last. The sets come from the Anträge as they arrive;
 * the chosen value stands even before them, so a link never lands on a
 * blank select (the Ministerien's rule). An option that cannot apply here
 * stands disabled and names its reason after its label (the select
 * „Art"'s rule, `artSelectFor`).
 */
export function moverSelectFor(o: {
  chosen: MoverFilter
  sets: readonly (readonly string[])[]
  governing: readonly string[] | null
  /** The view holds no committee's motion (`MOVER_FILTER_DE.reasons.committees`). */
  committeesOut: boolean
}): MoverSelectOption[] {
  const option = (value: MoverFilter): MoverSelectOption => {
    const label = moverLabelDe(value, o.governing)
    const reason = moverValueReason(value, o.governing, o.committeesOut)
    return reason ? { value, label: `${label} – ${reason}`, disabled: true } : { value, label, disabled: false }
  }
  const sets = new Set(o.sets.filter((s) => s.length).map(moverSetValue))
  if (o.chosen && !KEYWORDS.has(o.chosen)) sets.add(o.chosen)
  const bySet = [...sets].sort((a, b) => klubsDe(a.split(',')).localeCompare(klubsDe(b.split(',')), 'de'))
  const coalition = o.governing || isCoalitionFilter(o.chosen) ? [MOVERS_COALITION, MOVERS_COALITION_COMMITTEES] : []
  return ['', ...coalition, ...bySet, MOVERS_COMMITTEES].map(option)
}

/** Why the chosen value does not apply in this view (`moverSelectFor`'s reasons), or null. */
export function moverValueReason(f: MoverFilter, governing: readonly string[] | null, committeesOut: boolean): string | null {
  if (!f) return null
  if (isCoalitionFilter(f) && !governing) return MOVER_FILTER_DE.reasons.coalition
  if (committeesOut && moverRowKinds(f).ausschuesse) return MOVER_FILTER_DE.reasons.committees
  return null
}

/**
 * The one line a value that does not apply gets: which, why, and that the
 * list is not cut by it (`artUnavailableNote`'s form). Not what the list
 * shows instead: under a Ministerium, „Setzt EU-Recht um" or a draft's Art
 * that is drafts, not „everyone who brought something in".
 */
export function moverUnavailableNote(f: MoverFilter, governing: readonly string[] | null, reason: string): string {
  return `„${moverLabelDe(f, governing)}“: ${reason}; die Liste ist deshalb nicht danach gefiltert.`
}

/**
 * The rows the sentences under a topic count (`topicUntaggedDe`,
 * `topicUnknownDe`): every kind that carries a topic, as the view holds it.
 * Under a value of „Eingebracht von" only the motions are rows, so the
 * Ministerialentwürfe, which stand beside them otherwise, are not counted:
 * a sentence about drafts the list does not show would be untrue.
 */
export function topicCountedRowsOf<T>(f: MoverFilter, rows: { me: readonly T[]; vorlagen: readonly T[]; antraege: readonly T[] }): T[] {
  return [...(f ? [] : rows.me), ...rows.vorlagen, ...rows.antraege]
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
