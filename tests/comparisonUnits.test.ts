import { describe, expect, it } from 'vitest'
import type { LawDiffUnit, TextComparisonRow } from '#shared/types'
import { annexParaBadge, annexParaCheck, annexParaText, annexParas, groupAnnexRows } from '../app/utils/annexGroups'
import { annexUnitIndex, lawUnitIndex } from '../app/utils/comparisonUnits'

/** A pair row of § `para`, changed and verified unless told otherwise (as in `annexGroups.test.ts`). */
function row(para: string | null, over: Partial<TextComparisonRow> = {}): TextComparisonRow {
  return {
    kind: 'pair',
    law: null,
    heading: null,
    gld: null,
    para,
    paraAfter: para,
    current: `alt ${para}`,
    proposed: `neu ${para}`,
    change: 'changed',
    elided: false,
    segments: null,
    editorial: false,
    elisionRange: false,
    check: 'verified',
    owesCheck: true,
    ...over,
  }
}

const all = { matches: null, hidden: [] }

function parasOf(rows: TextComparisonRow[], matches: ((r: TextComparisonRow) => boolean) | null = null) {
  const g = groupAnnexRows(rows, { matches, hidden: [] }).groups[0]!
  return annexParas(g, { limit: Number.POSITIVE_INFINITY, folding: matches === null, placed: null }).paras
}

function unit(id: string, over: Partial<LawDiffUnit> = {}): LawDiffUnit {
  return {
    article: null,
    articleKey: null,
    fromArticleKey: null,
    id,
    fromId: null,
    heading: null,
    quotedHeading: null,
    change: 'changed',
    editorial: false,
    fromText: `alt ${id}`,
    toText: `neu ${id}`,
    segments: null,
    ...over,
  }
}

describe('annexParaText', () => {
  const base = [row('§ 1', { gld: '§ 1.', heading: 'Zweck' }), row('§ 1', { change: 'unchanged' })]

  it('holds designation, heading and both columns of every row', () => {
    const text = annexParaText(parasOf(base)[0]!)
    expect(text).toEqual(['§ 1', 'Zweck', 'alt § 1', 'neu § 1', 'alt § 1', 'neu § 1'])
  })

  it('changes when a row’s text changes, in either column', () => {
    const before = annexParaText(parasOf(base)[0]!)
    expect(annexParaText(parasOf([base[0]!, row('§ 1', { change: 'unchanged', current: 'anders' })])[0]!)).not.toEqual(before)
    expect(annexParaText(parasOf([row('§ 1', { gld: '§ 1.', heading: 'Zweck', proposed: 'neu, anders' }), base[1]!])[0]!)).not.toEqual(before)
  })

  it('changes when the count of withheld changes changes', () => {
    const one = annexParaText(parasOf([row('§ 1', { check: 'withheld' })])[0]!)
    const two = annexParaText(parasOf([row('§ 1', { check: 'withheld' }), row('§ 1', { check: 'withheld' })])[0]!)
    expect(one).toEqual(['§ 1', '', 'withheld:1'])
    expect(two).not.toEqual(one)
  })
})

describe('annexParaBadge and annexParaCheck', () => {
  it('names a § by its rows’ pills, as the group header counts §§', () => {
    expect(annexParaBadge(parasOf([row('§ 1', { change: 'unchanged' }), row('§ 1')])[0]!)).toBe('changed')
    expect(annexParaBadge(parasOf([row('§ 1', { change: 'unchanged' })])[0]!)).toBe('unchanged')
    expect(annexParaBadge(parasOf([row('§ 1', { change: 'inserted' })])[0]!)).toBe('inserted')
  })

  it('gives a § withheld whole no change pill', () => {
    const [p] = parasOf([row('§ 1', { check: 'withheld' }), row('§ 1', { change: 'unchanged', check: 'withheld' })])
    expect(annexParaBadge(p!)).toBeNull()
    expect(p!.blocks.some((b) => b.kind === 'withheld')).toBe(true)
  })

  it('names the check’s pill the § carries at a row, or none', () => {
    expect(annexParaCheck(parasOf([row('§ 1')])[0]!)).toBeNull()
    expect(annexParaCheck(parasOf([row('§ 1', { change: 'unchanged' }), row('§ 1', { check: 'unchecked' })])[0]!)).toBe('unchecked')
    expect(annexParaCheck(parasOf([row('§ 1', { check: 'unconfirmed' })])[0]!)).toBe('unconfirmed')
  })
})

describe('annexUnitIndex', () => {
  // Two runs of one § (51/ME XXVIII: the new § 5, and three §§ later the repealed old one).
  const first = row('§ 5', { gld: '§ 5.', proposed: 'neuer Text' })
  const between = row('§ 6', { gld: '§ 6.' })
  const second = row('§ 5', { gld: '§ 5.', change: 'removed', current: 'alter Text', proposed: '' })
  const rows = [first, between, second]
  const index = annexUnitIndex(rows, 'textvergleich', ['annex', '/api/drafts/XXVIII/51'])

  it('gives each run its own id, fold key and fingerprint', () => {
    const a = index.units.get(first)!
    const b = index.units.get(second)!
    expect(a.id).toBe('textvergleich--p-5')
    expect(b.id).toBe('textvergleich--p-5-2')
    expect(a.foldKey).not.toBe(b.foldKey)
    expect(a.fingerprint).not.toBe(b.fingerprint)
    expect(index.printsByGroup.get(groupAnnexRows(rows, all).groups[0]!.key)).toEqual([a.fingerprint, index.units.get(between)!.fingerprint, b.fingerprint])
  })

  it('finds the second run under its own § while a search hides the first, though its key is renumbered', () => {
    const searched = parasOf(rows, (r) => r === second)
    expect(searched.map((p) => p.key)).toEqual(['§ 5'])
    expect(index.units.get(searched[0]!.rows[0]!)).toBe(index.units.get(second))
  })

  it('knows no row outside the response, rather than a shared fallback', () => {
    expect(index.units.get(row('§ 5'))).toBeUndefined()
  })
})

describe('lawUnitIndex', () => {
  const changed = unit('Z 1')
  const same = unit('Z 2', { change: 'unchanged', toText: 'alt Z 2' })
  const editorial = unit('Z 3', { change: 'unchanged', editorial: true })
  const index = lawUnitIndex([changed, same, editorial], 'textvergleich-gesetz', ['lawdiff', '', 'XXVIII', '74', 'me', 'rv'])

  it('gives an unchanged unit no `#` link and no place in the count, but a fingerprint', () => {
    expect(index.units.get(changed)!.id).toBe('textvergleich-gesetz--z-1')
    expect(index.units.get(same)!.id).toBeNull()
    expect(index.units.get(same)!.fingerprint).toBeTruthy()
    expect([...index.targets.keys()]).toEqual(['textvergleich-gesetz--z-1', 'textvergleich-gesetz--z-3'])
    expect(index.printsByGroup.get('')).toEqual([index.units.get(changed)!.fingerprint, index.units.get(editorial)!.fingerprint])
  })
})
