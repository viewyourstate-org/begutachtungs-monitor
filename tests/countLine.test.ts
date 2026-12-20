import { describe, expect, it } from 'vitest'
import { type RowKinds, countLineSummary, draftCountLineDe } from '../app/utils/draftFilters'

const none: RowKinds = { drafts: 0, motions: 0, vorlagen: 0, treaties: 0, laws: 0 }
const base = { vorlagen: [], laterStationsOnly: false } as const

/* The count line folds to its total and word where it has two or more
 * terms, at every width (18.12.2026, maintainer's decision). */
describe('countLineSummary', () => {
  it('leaves a line of one term standing', () => {
    const label = draftCountLineDe({ ...base, me: null, ris: { verordnung: 222 } }).shown
    expect(label).toBe('222 Verordnungsentwürfe')
    expect(countLineSummary(label, { ...none, drafts: 222 }, false)).toBeNull()
    const treaties = draftCountLineDe({ ...base, me: null, ris: null, treaties: 31 }).shown
    expect(treaties).toBe('31 Staatsverträge')
    expect(countLineSummary(treaties, { ...none, treaties: 31 }, false)).toBeNull()
  })

  it('folds two terms of one kind to their sum in that kind\'s word', () => {
    const label = draftCountLineDe({ ...base, me: 178, ris: { verordnung: 222 } }).shown
    expect(label).toBe('178 Gesetzesentwürfe · 222 Verordnungsentwürfe')
    expect(countLineSummary(label, { ...none, drafts: 400 }, false)).toBe('400 Entwürfe')
  })

  it('folds a mixed line to „Einträge", the total the sum of its terms', () => {
    const label = draftCountLineDe({ ...base, me: 1000, ris: { verordnung: 50 }, antraege: 9, treaties: 8 }).shown
    expect(label).toBe('1.000 Gesetzesentwürfe · 50 Verordnungsentwürfe · 9 Initiativanträge · 8 Staatsverträge')
    const kinds = { ...none, drafts: 1050, motions: 9, treaties: 8 }
    expect(countLineSummary(label, kinds, false)).toBe('1.067 Einträge')
  })

  it('never folds a line whose terms do not add up to the rows\' total', () => {
    const label = draftCountLineDe({ ...base, me: 178, ris: { verordnung: 222 } }).shown
    expect(countLineSummary(label, { ...none, drafts: 401 }, false)).toBeNull()
  })

  it('never folds a line that says a part is on its way or failed, nor a pending list', () => {
    const kinds = { ...none, drafts: 3, motions: 9 }
    // A part on its way is no term of the shown line: the list's `pending` keeps it whole.
    const pending = draftCountLineDe({ ...base, me: 3, ris: 'pending', antraege: 9 }).shown
    expect(pending).toBe('3 Gesetzesentwürfe · 9 Initiativanträge')
    expect(countLineSummary(pending, kinds, true)).toBeNull()
    const failed = draftCountLineDe({ ...base, me: 3, ris: 'failed', antraege: 9 }).shown
    expect(countLineSummary(failed, kinds, false)).toBeNull()
    const whole = draftCountLineDe({ ...base, me: 3, ris: null, antraege: 9 }).shown
    expect(countLineSummary(whole, kinds, false)).toBe('12 Einträge')
    expect(countLineSummary(whole, kinds, true)).toBeNull()
  })
})
