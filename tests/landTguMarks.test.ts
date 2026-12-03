import { describe, expect, it } from 'vitest'
import { lineSegments, ownSegments, withOwnMarks, type MarkedChar } from '../server/utils/laender/landTguMarks'
import type { LawDiffUnit } from '../shared/types'

/** A line from a pattern: [text, mark] runs, mark '' plain, 'u' underlined, 's' struck. */
const chars = (...runs: [string, '' | 'u' | 's'][]): MarkedChar[] => runs.flatMap(([t, m]) => [...t].map((c) => ({ c, ins: m === 'u', del: m === 's' })))
const side = (cs: MarkedChar[], keep: (c: MarkedChar) => boolean) => cs.filter(keep).map((c) => c.c).join('').replace(/\s+/g, ' ').trim()
const line = (...runs: [string, '' | 'u' | 's'][]) => {
  const cs = chars(...runs)
  return lineSegments(cs, side(cs, (c) => !c.ins), side(cs, (c) => !c.del))!
}

describe('lineSegments', () => {
  it('keeps the document’s own words where the word diff would realign them', () => {
    // Landesbedienstetengesetz § 57, shaped: kept words between two changes.
    const segs = line(['sind ', ''], ['zugleich ', 's'], ['jedenfalls ', 'u'], ['zugleich bis zum nächsten', ''])
    expect(segs).toEqual([
      { type: 'equal', text: 'sind' },
      { type: 'removed', text: 'zugleich' },
      { type: 'inserted', text: 'jedenfalls' },
      { type: 'equal', text: 'zugleich bis zum nächsten' },
    ])
  })

  it('reads a mark inside a word as its old form removed and its new form inserted', () => {
    expect(line(['Landes', ''], ['bediensteten', 'u'], [' gilt', ''])).toEqual([
      { type: 'removed', text: 'Landes' },
      { type: 'inserted', text: 'Landesbediensteten' },
      { type: 'equal', text: 'gilt' },
    ])
  })

  it('is null where a side is not the kept characters in order', () => {
    const cs = chars(['der Text', ''])
    expect(lineSegments(cs, 'der Test', 'der Text')).toBeNull()
  })
})

describe('ownSegments', () => {
  const heading = [{ type: 'equal' as const, text: 'Urkunden' }]
  const body = [{ type: 'equal' as const, text: '(1) Die' }, { type: 'removed' as const, text: 'alte' }, { type: 'inserted' as const, text: 'neue' }, { type: 'equal' as const, text: 'Regel.' }]

  it('takes the marks after an unmarked heading that the comparison set aside', () => {
    expect(ownSegments([heading, body], '(1) Die alte Regel.', '(1) Die neue Regel.')).toEqual(body)
  })

  it('joins a word broken at a line’s end, as joinLines does', () => {
    const lines = [[{ type: 'equal' as const, text: 'des Gemeinde-' }], [{ type: 'equal' as const, text: 'bezügegesetzes' }, { type: 'inserted' as const, text: 'neu' }]]
    expect(ownSegments(lines, 'des Gemeinde-bezügegesetzes', 'des Gemeinde-bezügegesetzes neu')).toEqual([
      { type: 'equal', text: 'des Gemeinde-bezügegesetzes' },
      { type: 'inserted', text: 'neu' },
    ])
  })

  it('is null where the marks do not say the compared texts word for word', () => {
    expect(ownSegments([heading, body], '(1) Die alte Regel.', '(1) Die andere Regel.')).toBeNull()
  })

  it('is null where the text before the compared one carries a mark', () => {
    expect(ownSegments([[{ type: 'inserted', text: 'Urkunden' }], body], '(1) Die alte Regel.', '(1) Die neue Regel.')).toBeNull()
  })

  it('reads a § struck whole and printed again underlined as the word diff of the two', () => {
    const lines = [[{ type: 'removed' as const, text: 'Die alte Regel.' }], [{ type: 'inserted' as const, text: 'Die neue Regel.' }]]
    expect(ownSegments(lines, 'Die alte Regel.', 'Die neue Regel.')).toEqual([
      { type: 'equal', text: 'Die' },
      { type: 'removed', text: 'alte' },
      { type: 'inserted', text: 'neue' },
      { type: 'equal', text: 'Regel.' },
    ])
  })

  it('refines a sentence struck and written anew, and never aligns across the document’s unmarked words', () => {
    // Oö. Feuerwehrgesetz § 10, shaped: the sentence struck whole and underlined anew, then text the document keeps.
    const lines = [[
      { type: 'inserted' as const, text: 'Sie regelt die erforderliche Ausrüstung;' },
      { type: 'removed' as const, text: 'Sie regelt die Mindestausrüstung;' },
      { type: 'equal' as const, text: 'die Ausrüstung bleibt.' },
    ]]
    expect(ownSegments(lines, 'Sie regelt die Mindestausrüstung; die Ausrüstung bleibt.', 'Sie regelt die erforderliche Ausrüstung; die Ausrüstung bleibt.')).toEqual([
      { type: 'equal', text: 'Sie regelt die' },
      { type: 'removed', text: 'Mindestausrüstung;' },
      { type: 'inserted', text: 'erforderliche Ausrüstung;' },
      { type: 'equal', text: 'die Ausrüstung bleibt.' },
    ])
  })
})

describe('withOwnMarks', () => {
  const unit = (over: Partial<LawDiffUnit>): LawDiffUnit => ({
    article: null, articleKey: null, fromArticleKey: null, id: '§57', fromId: '§57', heading: 'x', quotedHeading: null,
    change: 'changed', editorial: false, fromText: 'a b', toText: 'a c', segments: [{ type: 'equal', text: 'a' }, { type: 'removed', text: 'b' }, { type: 'inserted', text: 'c' }], ...over,
  })

  it('leaves a unit with no marks, and one that is not changed, as the diff gave it', () => {
    const units = [unit({}), unit({ change: 'unchanged', segments: null })]
    expect(withOwnMarks(units, () => undefined)).toEqual(units)
  })

  it('puts the document’s marks in place of the diff’s where they rebuild both texts', () => {
    const marks = [[{ type: 'equal' as const, text: 'a' }, { type: 'removed' as const, text: 'b' }, { type: 'inserted' as const, text: 'c' }]]
    const [out] = withOwnMarks([unit({ segments: [{ type: 'inserted', text: 'a c' }, { type: 'removed', text: 'a b' }] })], () => marks)
    expect(out!.segments).toEqual(marks[0])
  })
})
