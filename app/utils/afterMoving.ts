/**
 * The words for what became of a motion's text after it was moved: an
 * Initiativantrag's (18.12.2026, maintainer's decision), a committee's own
 * motion's since 22.12.2026. The fact and its file:
 * `shared/utils/antragAfterMoving.ts`; the rule: `docs/decisions/lists.md`,
 * „Gesetzestext seit der Einbringung".
 *
 * In the comparison's own words: its pill „neu", the select's „geändert"
 * and „unverändert", and its noun for a unit (`unitNoun` in
 * `LawDiffSection`: a Novelle's „Änderungsanweisungen", else
 * „Paragraphen"). A fact of the procedure, never a verdict: no mark, no
 * colour, no word on whether the insertion was a new rule or a technical
 * one, which the count cannot tell (memo, 5.8). The row is short
 * (22.12.2026); the steps and the other pills are the comparison's on the
 * page. Who moved the units is never said (the committee's report names
 * persons, not Klubs; `framing.md`, „A Klub is named where the source
 * names it").
 */
import type { AntraegeResponse, AntragRow } from '#shared/types'
import type { AfterMoving, AfterMovingFilter } from '#shared/utils/antragAfterMoving'
import { AFTER_MOVING_PERIODS, afterMovingClassOf } from '#shared/utils/antragAfterMoving'
import { countLabelDe } from '#shared/utils/format'
import { gapDe, splitGap, type GapKind } from '#shared/utils/gaps'
import { parliamentDocumentSource, risSource } from '#shared/utils/provenance'
import { periodsSpanDe } from './periodSpan'

const LABEL = 'Gesetzestext seit der Einbringung'
/** The select's own texts, each saying its question (`FACETS_DE.begutachtung.select`'s grammar). */
const SELECT = {
  '': `${LABEL}: alle`,
  neu: `${LABEL}: mit neuen Bestimmungen`,
  geaendert: `${LABEL}: nur geändert`,
  unveraendert: `${LABEL}: unverändert`,
} as const satisfies Record<AfterMovingFilter, string>
const { '': _all, ...CHIP } = SELECT

export const AFTER_MOVING_DE = {
  /** The select's question. */
  label: LABEL,
  select: SELECT,
  /** A chosen value named as a chip or in running text: the select's text. */
  chip: CHIP satisfies Record<Exclude<AfterMovingFilter, ''>, string>,
} as const

/** The row's lead: the comparison's own noun for a unit (22.12.2026). */
function unitsLeadDe(unit: 'anweisung' | 'paragraph'): string {
  return `${unit === 'anweisung' ? 'Änderungsanweisungen' : 'Paragraphen'} seit der Einbringung`
}

/**
 * The row's line (maintainer, 22.12.2026): the count before and after and
 * the select's class in its word — „Änderungsanweisungen seit der
 * Einbringung: 3 → 123, 121 neu", „…: 28 → 28, geändert", „…: 4,
 * unverändert" —, so row and select never disagree, plus „1 Gesetz
 * hinzugekommen" where the later text carries a law the Antrag did not:
 * its units are not compared and so not in the second number, which
 * alone would read as a shrinking text (537/A XXVII: 10 → 4). What was
 * changed, editorial or dropped, and at which step, the comparison on the
 * Antrag's page shows. „neu" is counted because the arrow is the net:
 * units in and out cancel (6 → 6 with 6 new and 4 dropped), and finding
 * an Antrag filled after it was moved is why the line exists. Null where
 * the fact is no comparison: with no later text the row says nothing
 * about the text (`framing.md`, „Text unverändert beschlossen" needs a
 * text list), and a gap is counted once for the list
 * (`afterMovingGapNotes`).
 */
export function afterMovingLineDe(f: AfterMoving | null | undefined): string | null {
  if (!f || f.kind !== 'compared') return null
  const lead = `${unitsLeadDe(f.unit)}: `
  /* No break inside a figure and its word, nor at the arrow: on a phone „3 →" ended a line and „58" began the next. */
  const nb = (n: number, word: string): string => `${n}\u00A0${word}`
  const cls = afterMovingClassOf(f)
  if (cls === 'unveraendert') return `${lead}${f.unitsNow},\u00A0unverändert`
  const parts = [
    cls === 'neu' ? nb(f.inserted, 'neu') : 'geändert',
    f.lawsAdded ? `${countLabelDe(f.lawsAdded, 'Gesetz', 'Gesetze')} hinzugekommen` : null,
  ].filter(Boolean)
  return `${lead}${f.unitsMoved}\u00A0→\u00A0${f.unitsNow}, ${parts.join(', ')}`
}

/** Whether an Antrag's row stands under the chosen value; every row under „alle". */
export function antragAfterMovingAdmits(value: AfterMovingFilter, a: Pick<AntragRow, 'afterMoving'>): boolean {
  return !value || afterMovingClassOf(a.afterMoving) === value
}

/**
 * What the select cannot place, once for the list, where a value is chosen
 * (under „alle" nothing is narrowed by it): the decided or promulgated
 * Anträge without a comparison. Each in the words of whose gap it is —
 * the period not counted; decided after the file's day and its live count
 * not in this answer (not in time, or a source failed: „Gerade nicht
 * abrufbar", since 22.12.2026, when such an Antrag began to be counted
 * live); or the comparison itself refused (by the lead word of the
 * service's own reason). An Antrag decided without a changed text
 * published and not yet promulgated is no gap: there is no later text
 * yet. It stands under no value without a note (maintainer, 19.12.2026:
 * the notes above the rows stay few); the Methode says so
 * (`MethodAfterMoving`). „Antrag" since 22.12.2026: the committee's
 * motions carry the line too.
 */
export function afterMovingGapNotes(
  a: Pick<AntraegeResponse, 'gp' | 'afterMovingMeasured'> & { items: readonly Pick<AntragRow, 'state' | 'afterMoving'>[] } | null | undefined,
): string[] {
  if (!a) return []
  const decided = a.items.filter((r) => r.state === 'decided' || r.state === 'promulgated')
  if (!decided.length) return []
  if (!a.afterMovingMeasured) {
    return [gapDe('outOfScope', `was seit der Einbringung am Gesetzestext der Anträge der ${a.gp}. GP geändert wurde. Gezählt ist das für ${AFTER_MOVING_PERIODS_DE}; die Seite jedes Antrags vergleicht die Texte.`)]
  }
  const notes: string[] = []
  const pending = decided.filter((r) => r.afterMoving === null).length
  if (pending) notes.push(gapDe('unavailable', `bei ${countLabelDe(pending, 'beschlossenen Antrag', 'beschlossenen Anträgen')}, was seit der Einbringung am Gesetzestext geändert wurde. Die Seite jedes Antrags vergleicht die Texte.`))
  const byKind = new Map<GapKind, number>()
  for (const r of decided) {
    if (r.afterMoving?.kind !== 'gap') continue
    const kind = splitGap(r.afterMoving.reason)?.kind ?? 'unreadable'
    byKind.set(kind, (byKind.get(kind) ?? 0) + 1)
  }
  for (const [kind, n] of byKind) notes.push(gapDe(kind, `bei ${countLabelDe(n, 'beschlossenen Antrag', 'beschlossenen Anträgen')} der Vergleich des Gesetzestexts seit der Einbringung. Die Seite jedes Antrags nennt den Grund.`))
  return notes
}

/**
 * The day the credit line under rows with the line names (`SectionCredits`'s
 * „Stand"): the newest count among the rows that carry a comparison — the
 * file's day (`measured`), or a live count's own (`afterMovingCountedOn`,
 * 22.12.2026). Null where no row carries one: then no credit for the count.
 */
export function afterMovingAsOfDay(
  measured: string | null | undefined,
  rows: readonly Pick<AntragRow, 'afterMoving' | 'afterMovingCountedOn'>[],
): string | null {
  let day: string | null = null
  for (const r of rows) {
    if (r.afterMoving?.kind !== 'compared') continue
    const d = r.afterMovingCountedOn ?? measured ?? null
    if (d && (!day || d > day)) day = d
  }
  return day
}

/**
 * The word „Trägerrakete" is never a label of ours (maintainer, 18.12.2026);
 * the Methode quotes it with its source, the Parliament's own analysis
 * (`docs/research/begutachtung-uebersprungen.md`, 4b).
 */
export const TRAEGERRAKETEN_SOURCE = {
  label: 'Wie haben sich Gesetzesinitiativen in der XXVII. GP verändert?',
  href: 'https://www.parlament.gv.at/fachinfos/rlw/Wie-haben-sich-Gesetzesinitiativen-in-der-XXVII.-GP-veraendert/',
} as const

/**
 * The count's sources, for the credit line under every section that shows
 * the line: the list and the decided Anträge on `/bund`.
 */
export const AFTER_MOVING_SOURCES = [parliamentDocumentSource('Gesetzestexte des Antrags, des Ausschusses und des Nationalrates', 'antrag'), risSource('Bundesgesetzblatt')]

/** The periods the file holds, as running text („die XXVI. bis XXVIII. GP"). */
export const AFTER_MOVING_PERIODS_DE = periodsSpanDe(AFTER_MOVING_PERIODS)
