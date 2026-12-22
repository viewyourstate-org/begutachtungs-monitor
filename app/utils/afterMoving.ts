/**
 * The words for what became of an Initiativantrag's text after it was moved
 * (18.12.2026, maintainer's decision; the fact and its file:
 * `shared/utils/antragAfterMoving.ts`, the rule: `docs/decisions/lists.md`,
 * „Gesetzestext seit der Einbringung").
 *
 * In the comparison's own words: its pills („neu", „geändert",
 * „redaktionell", „entfallen", `badgeLabels`) and its noun for a unit
 * (`unitNoun` in `LawDiffSection`: a Novelle's „Änderungsanweisungen", else
 * „Paragraphen"). A fact of the procedure, never a verdict: no mark, no
 * colour, no word on whether the insertion was a new rule or a technical
 * one, which the count cannot tell (memo, 5.8). The row names the count
 * and the new units only (22.12.2026); the steps and the other pills are
 * the comparison's on the page. Who moved the units is never said (the
 * committee's report names persons, not Klubs; `framing.md`, „A Klub is
 * named where the source names it").
 */
import type { AntraegeResponse, AntragRow } from '#shared/types'
import type { AfterMoving, AfterMovingFilter } from '#shared/utils/antragAfterMoving'
import { AFTER_MOVING_PERIODS, afterMovingClassOf } from '#shared/utils/antragAfterMoving'
import { countLabelDe, formatDateDe } from '#shared/utils/format'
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
function leadDe(unit: 'anweisung' | 'paragraph'): string {
  return `${unit === 'anweisung' ? 'Änderungsanweisungen' : 'Paragraphen'} seit der Einbringung`
}

/**
 * The row's line (maintainer, 22.12.2026): „Änderungsanweisungen seit der
 * Einbringung: 28 → 27, 6 neu", „…: 28 → 27" where nothing came in, or
 * „…: 4, unverändert". The count and the new units only, so the rows stay
 * short; what was changed, editorial or dropped, and at which step, the
 * comparison on the Antrag's page shows. „neu" stays because the arrow is
 * the net: units that came in and units that went out cancel (6 → 6 with 6
 * new and 4 dropped), and finding an Antrag filled after it was moved is
 * why the line exists. „unverändert" (the select's class, so row and
 * select never disagree) stays apart from „4 → 4", which may be four
 * rewritten units. Null where the fact is no comparison: with no
 * later text the row says nothing about the text (`framing.md`, „Text
 * unverändert beschlossen" needs a text list), and a gap is counted once
 * for the list (`afterMovingGapNotes`).
 */
export function afterMovingLineDe(f: AfterMoving | null | undefined): string | null {
  if (!f || f.kind !== 'compared') return null
  if (afterMovingClassOf(f) === 'unveraendert') return `${leadDe(f.unit)}: ${f.unitsNow}, unverändert`
  /* No break at the arrow: on a phone „3 →" ended a line and „58" began the next. */
  return `${leadDe(f.unit)}: ${f.unitsMoved}\u00A0→\u00A0${f.unitsNow}${f.inserted ? `, ${f.inserted} neu` : ''}`
}

/** Whether an Antrag's row stands under the chosen value; every row under „alle". */
export function antragAfterMovingAdmits(value: AfterMovingFilter, a: Pick<AntragRow, 'afterMoving'>): boolean {
  return !value || afterMovingClassOf(a.afterMoving) === value
}

/**
 * What the select cannot place, once for the list, where a value is chosen
 * (under „alle" nothing is narrowed by it): the decided or promulgated
 * Anträge the file holds no comparison for. Each in the words of whose gap
 * it is — the period not counted, decided after the file's day, or the
 * comparison itself refused (by the lead word of the service's own
 * reason). An Antrag decided without a changed text published and not yet
 * promulgated is no gap: there is no later text yet. It stands under no
 * value without a note (maintainer, 19.12.2026: the notes above the rows
 * stay few); the Methode says so (`MethodAfterMoving`).
 */
export function afterMovingGapNotes(
  a: Pick<AntraegeResponse, 'gp' | 'afterMovingMeasured'> & { items: readonly Pick<AntragRow, 'state' | 'afterMoving'>[] } | null | undefined,
): string[] {
  if (!a) return []
  const decided = a.items.filter((r) => r.state === 'decided' || r.state === 'promulgated')
  if (!decided.length) return []
  if (!a.afterMovingMeasured) {
    return [gapDe('outOfScope', `was seit der Einbringung am Gesetzestext der Initiativanträge der ${a.gp}. GP geändert wurde. Gezählt ist das für ${AFTER_MOVING_PERIODS_DE}; die Seite jedes Antrags vergleicht die Texte.`)]
  }
  const notes: string[] = []
  const late = decided.filter((r) => r.afterMoving === null).length
  if (late) notes.push(gapDe('outOfScope', `bei ${countLabelDe(late, 'beschlossenen Initiativantrag', 'beschlossenen Initiativanträgen')}, was seit der Einbringung am Gesetzestext geändert wurde: gezählt ist bis zum ${formatDateDe(a.afterMovingMeasured)}. Die Seite jedes Antrags vergleicht die Texte.`))
  const byKind = new Map<GapKind, number>()
  for (const r of decided) {
    if (r.afterMoving?.kind !== 'gap') continue
    const kind = splitGap(r.afterMoving.reason)?.kind ?? 'unreadable'
    byKind.set(kind, (byKind.get(kind) ?? 0) + 1)
  }
  for (const [kind, n] of byKind) notes.push(gapDe(kind, `bei ${countLabelDe(n, 'beschlossenen Initiativantrag', 'beschlossenen Initiativanträgen')} der Vergleich des Gesetzestexts seit der Einbringung. Die Seite jedes Antrags nennt den Grund.`))
  return notes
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
