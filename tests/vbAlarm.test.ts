import { describe, expect, it } from 'vitest'
import { decide, parseRefusals, TITLE_PREFIX } from '../scripts/ci/vbAlarm'

const t = (list: string) => TITLE_PREFIX + list

describe('the Volksbegehren alarm (scripts/ci/vbAlarm.ts)', () => {
  it('opens an issue on a refusal, and does nothing without one', () => {
    expect(decide({ title: '', refused: '2 d.B. XXVIII (empty)', unknown: '' })).toEqual({
      kind: 'open',
      title: t('2 d.B. XXVIII (empty)'),
      refused: '2 d.B. XXVIII (empty)',
    })
    expect(decide({ title: '', refused: '', unknown: '2 d.B. XXVIII' })).toEqual({ kind: 'none' })
  })

  it('keeps an open issue as it is while the same refusals stand', () => {
    const title = t('2 d.B. XXVIII (empty), 12 d.B. XXVIII (too-long)')
    expect(decide({ title, refused: '2 d.B. XXVIII (empty), 12 d.B. XXVIII (too-long)', unknown: '' })).toEqual({
      kind: 'update', fresh: '', changed: '', title: null, pending: '',
    })
  })

  it('tells a new refusal from the same one by another guard', () => {
    const d = decide({
      title: t('2 d.B. XXVIII (empty)'),
      refused: '2 d.B. XXVIII (address), 12 d.B. XXVIII (empty)',
      unknown: '',
    })
    expect(d).toMatchObject({
      kind: 'update',
      fresh: '12 d.B. XXVIII (empty)',
      changed: '2 d.B. XXVIII (address)',
      title: t('2 d.B. XXVIII (address), 12 d.B. XXVIII (empty)'),
    })
  })

  it('does not find a number inside a longer one', () => {
    const d = decide({ title: t('12 d.B. XXVIII (empty)'), refused: '2 d.B. XXVIII (empty)', unknown: '12 d.B. XXVIII' })
    expect(d).toMatchObject({ fresh: '2 d.B. XXVIII (empty)', changed: '' })
  })

  it('keeps one not answered this run in the title, with its old reason', () => {
    // A guard changes for A while B does not answer: B must stay named,
    // or the next run closes the issue without B ever having been read.
    const d = decide({
      title: t('A d.B. XXVIII (empty), B d.B. XXVIII (no-opening)'),
      refused: 'A d.B. XXVIII (too-long)',
      unknown: 'B d.B. XXVIII',
    })
    expect(d).toMatchObject({
      changed: 'A d.B. XXVIII (too-long)',
      title: t('A d.B. XXVIII (too-long), B d.B. XXVIII (no-opening)'),
      pending: 'B d.B. XXVIII',
    })
  })

  it('takes one read this run out of the title', () => {
    const d = decide({ title: t('A d.B. XXVIII (empty), B d.B. XXVIII (empty)'), refused: 'B d.B. XXVIII (empty)', unknown: '' })
    expect(d).toMatchObject({ fresh: '', changed: '', title: t('B d.B. XXVIII (empty)') })
  })

  it('closes only when every named one was read', () => {
    const title = t('A d.B. XXVIII (empty), B d.B. XXVIII (empty)')
    expect(decide({ title, refused: '', unknown: '' })).toEqual({ kind: 'close' })
    expect(decide({ title, refused: '', unknown: 'B d.B. XXVIII' })).toMatchObject({
      kind: 'update', title: t('B d.B. XXVIII (empty)'), pending: 'B d.B. XXVIII',
    })
    // Not answered this run, but never named: no reason to stay open.
    expect(decide({ title, refused: '', unknown: 'C d.B. XXVIII' })).toEqual({ kind: 'close' })
  })

  it('treats a title edited into another shape as naming nothing', () => {
    expect(decide({ title: 'Wortlaut kaputt', refused: '', unknown: '' })).toEqual({ kind: 'close' })
    expect(decide({ title: 'Wortlaut kaputt', refused: '2 d.B. XXVIII (empty)', unknown: '' })).toMatchObject({
      fresh: '2 d.B. XXVIII (empty)',
    })
  })

  it('reads the probe\'s list, spaces and all', () => {
    expect(parseRefusals(' 2 d.B. XXVIII (empty),12 d.B. XXVIII (no-boundary) ')).toEqual([
      { id: '2 d.B. XXVIII', reason: 'empty' },
      { id: '12 d.B. XXVIII', reason: 'no-boundary' },
    ])
  })
})
