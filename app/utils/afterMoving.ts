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
 * one, which the count cannot tell (memo, 5.8). Where the committee and
 * the Nationalrat put the new units is said, because the comparison on the
 * page says it per step; who moved them is not (the committee's report names
 * persons, not Klubs; `framing.md`, „A Klub is named where the source
 * names it").
 */
import type { AntraegeResponse, AntragRow } from '#shared/types'
import type { AfterMoving, AfterMovingFilter } from '#shared/utils/antragAfterMoving'
import { AFTER_MOVING_PERIODS, afterMovingClassOf } from '#shared/utils/antragAfterMoving'
import { countLabelDe, formatDateDe } from '#shared/utils/format'
import { gapDe, splitGap, type GapKind } from '#shared/utils/gaps'
import { periodsSpanDe } from './periodSpan'

export const AFTER_MOVING_DE = {
  /** The row's lead, and the select's question. */
  lead: 'Gesetzestext seit der Einbringung',
  label: 'Gesetzestext seit der Einbringung',
  /** The select's own texts, each saying its question (`FACETS_DE.begutachtung.select`'s grammar). */
  select: {
    '': 'Gesetzestext seit der Einbringung: alle',
    neu: 'Gesetzestext seit der Einbringung: mit neuen Bestimmungen',
    geaendert: 'Gesetzestext seit der Einbringung: nur geändert',
    unveraendert: 'Gesetzestext seit der Einbringung: unverändert',
  } satisfies Record<AfterMovingFilter, string>,
  /** The value named as a chip or in running text. */
  chip: {
    neu: 'Gesetzestext seit der Einbringung: mit neuen Bestimmungen',
    geaendert: 'Gesetzestext seit der Einbringung: nur geändert',
    unveraendert: 'Gesetzestext seit der Einbringung: unverändert',
  } satisfies Record<Exclude<AfterMovingFilter, ''>, string>,
} as const

function unitsDe(n: number, unit: 'anweisung' | 'paragraph'): string {
  return unit === 'anweisung' ? countLabelDe(n, 'Änderungsanweisung', 'Änderungsanweisungen') : countLabelDe(n, 'Paragraph', 'Paragraphen')
}

/** „121 neu (120 im Ausschuss, 1 im Nationalrat)", „8 neu im Ausschuss". */
function insertedDe(f: Extract<AfterMoving, { kind: 'compared' }>): string {
  const { ausschuss, plenum } = f.insertedBy
  const where = ausschuss && plenum
    ? ` (${ausschuss} im Ausschuss, ${plenum} im Nationalrat)`
    : ausschuss ? ' im Ausschuss' : plenum ? ' im Nationalrat' : ''
  return `${f.inserted} neu${where}`
}

/**
 * The row's line: „Gesetzestext seit der Einbringung: 3 → 123 Änderungsanweisungen; 121
 * neu (120 im Ausschuss, 1 im Nationalrat), 2 geändert, 1 entfallen" — or
 * „Gesetzestext seit der Einbringung unverändert: 4 Änderungsanweisungen". Null where
 * the fact is no comparison: with no later text the row says nothing about
 * the text (`framing.md`, „Text unverändert beschlossen" needs a text list),
 * and a gap is counted once for the list (`afterMovingGapNotes`).
 */
export function afterMovingLineDe(f: AfterMoving | null | undefined): string | null {
  if (!f || f.kind !== 'compared') return null
  const parts = [
    f.inserted ? insertedDe(f) : null,
    f.changed ? `${f.changed} geändert` : null,
    f.editorial ? `${f.editorial} redaktionell` : null,
    f.removed ? `${f.removed} entfallen` : null,
    f.lawsDropped ? `${countLabelDe(f.lawsDropped, 'Gesetz', 'Gesetze')} des Antrags nicht mehr enthalten` : null,
    f.lawsAdded ? `${countLabelDe(f.lawsAdded, 'Gesetz', 'Gesetze')} hinzugekommen` : null,
  ].filter(Boolean)
  if (!parts.length) return `${AFTER_MOVING_DE.lead} unverändert: ${unitsDe(f.unitsNow, f.unit)}`
  return `${AFTER_MOVING_DE.lead}: ${f.unitsMoved} → ${unitsDe(f.unitsNow, f.unit)}; ${parts.join(', ')}`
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
 * promulgated is no gap: there is no later text yet, and the count line
 * says how many such stand outside every value.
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

/** The periods the file holds, as running text („die XXVI. bis XXVIII. GP"). */
export const AFTER_MOVING_PERIODS_DE = periodsSpanDe(AFTER_MOVING_PERIODS)
