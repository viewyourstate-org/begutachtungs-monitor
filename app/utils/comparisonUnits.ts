/**
 * Every § of a comparison response with what its row needs beyond its
 * text (19.12.2026, `DiffUnitFold`): its id, the target of its `#` link
 * (`unitAnchors.ts`); its fingerprint, which a „Gelesen" mark is keyed by
 * (`readMarks.ts`); its fold key (`useUnitFolds`); and per group the
 * fingerprints its header counts (`ReadCount`).
 *
 * Built ONCE per response, over every unit, unsearched and uncut, so that
 * neither the search nor „weitere anzeigen" changes a § id, a mark or a
 * count. One builder for the § comparisons, the Bund's and a Land's
 * (`lawUnitIndex`), one for the Textgegenüberstellung (`annexUnitIndex`);
 * both sections read the result through `useComparisonUnits`.
 */
import type { LawDiffUnit, TextComparisonRow } from '#shared/types'
import { diffUnitKey } from '#shared/utils/diffKey'
import { displayId } from '#shared/utils/unitName'
import { annexParaText, annexParas, groupAnnexRows } from './annexGroups'
import { readFingerprint } from './readMarks'
import { unitAnchorIds, type UnitAnchorTarget } from './unitAnchors'

export interface ComparisonUnit {
  /** The row's id; null where the § has no `#` link (an unchanged unit, below). */
  id: string | null
  fingerprint: string
  foldKey: string
}

export interface UnitIndex<K> {
  /** Per unit (a § comparison) or per annex row (every row of its §). */
  units: ReadonlyMap<K, ComparisonUnit>
  /** Each § id with its group and fold key, for a link to it (`useUnitAnchors`). */
  targets: ReadonlyMap<string, UnitAnchorTarget>
  /** Per group, the fingerprints of the §§ it folds, those behind „weitere anzeigen" included. */
  printsByGroup: ReadonlyMap<string, readonly string[]>
}

function pushTo(map: Map<string, string[]>, key: string, value: string): void {
  const list = map.get(key)
  if (list) list.push(value)
  else map.set(key, [value])
}

/**
 * A § comparison's units. `comparison`: what names this comparison in a
 * fingerprint (the draft and the pair), before the unit's key and both its
 * texts, so a mark lapses when the text does.
 *
 * AN UNCHANGED UNIT HAS NO `#` LINK. Outside a search it stands in a folded
 * „N unverändert" line without an id, so a link to it sent from a search
 * led nowhere. It keeps its fingerprint (its box stays, during a search)
 * and its place in the ids, so that leaving it out moves no other § id.
 * It counts in no group's „gelesen", as the default view folds none.
 */
export function lawUnitIndex(units: readonly LawDiffUnit[], anchor: string, comparison: readonly string[]): UnitIndex<LawDiffUnit> {
  const out = new Map<LawDiffUnit, ComparisonUnit>()
  const targets = new Map<string, UnitAnchorTarget>()
  const printsByGroup = new Map<string, string[]>()
  const ids = unitAnchorIds(anchor, units.map((u) => ({ group: u.article ?? '', unit: displayId(u.id) })))
  units.forEach((u, i) => {
    const group = u.article ?? ''
    const foldKey = diffUnitKey(u)
    const fingerprint = readFingerprint([...comparison, foldKey, u.fromText, u.toText])
    // The sections' `badgeOf(u) !== 'unchanged'`: the units that fold.
    const changed = u.editorial || u.change !== 'unchanged'
    const id = changed ? ids[i]! : null
    out.set(u, { id, fingerprint, foldKey })
    if (!id) return
    targets.set(id, { group, foldKey })
    pushTo(printsByGroup, group, fingerprint)
  })
  return { units: out, targets, printsByGroup }
}

/** The fold key of an annex § block: its law's group and its own key („§ 5.#2" for the second run of one §). */
export function annexFoldKey(group: string, para: string): string {
  return `${group}\u0000${para}`
}

/**
 * The Textgegenüberstellung's § blocks, keyed by ROW: every row of a §
 * names it, so a block of a searched list is found by its first row
 * (`AnnexPara.rows`). Not by its `key`, which a search renumbers: while it
 * hides the first of two runs of § 5, the second is „§ 5" and not
 * „§ 5.#2", and took the first one's id, fold and mark.
 *
 * One `groupAnnexRows` and `annexParas` pass, with no placement
 * (`placed: null`): a § block's rows and text do not depend on it, and so
 * the Lesefassung and the Begründung arriving later rebuild nothing here.
 * `comparison` names the annex in a fingerprint, before the law, the § and
 * the text the § shows (`annexParaText`).
 */
export function annexUnitIndex(rows: readonly TextComparisonRow[], anchor: string, comparison: readonly string[]): UnitIndex<TextComparisonRow> {
  const out = new Map<TextComparisonRow, ComparisonUnit>()
  const targets = new Map<string, UnitAnchorTarget>()
  const printsByGroup = new Map<string, string[]>()
  const all = groupAnnexRows(rows, { matches: null, hidden: [] }).groups
    .flatMap((g) => annexParas(g, { limit: Number.POSITIVE_INFINITY, folding: true, placed: null }).paras.map((p) => ({ g, p })))
  const ids = unitAnchorIds(anchor, all.map(({ g, p }) => ({ group: g.key, unit: p.gld ?? '' })))
  all.forEach(({ g, p }, i) => {
    const id = ids[i]!
    const foldKey = annexFoldKey(g.key, p.key)
    const fingerprint = readFingerprint([...comparison, g.key, p.key, ...annexParaText(p)])
    const unit: ComparisonUnit = { id, fingerprint, foldKey }
    for (const row of p.rows) out.set(row, unit)
    targets.set(id, { group: g.key, foldKey })
    pushTo(printsByGroup, g.key, fingerprint)
  })
  return { units: out, targets, printsByGroup }
}
