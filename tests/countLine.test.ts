import { describe, expect, it } from 'vitest'
import { type RowKinds, countLineSummary, draftCountLineDe } from '../app/utils/draftFilters'
import { draftCountFailedDe } from '../shared/utils/draftList/countLine'
import { ALL_ARTS } from '../shared/utils/draftList/view'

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

/* The count line's failures outside the line (22.12.2026): the filtered
 * feed's description carries them as freestanding gap sentences, so each
 * opens with its lead word, in the words the line's term uses. */
describe('draftCountFailedDe', () => {
  it('says each failed part as a gap sentence, the line keeping its terms', () => {
    const failedAll = { ...base, me: 3, ris: 'failed', vorlagen: 'failed', antraege: 'failed', treaties: 'failed', landAntraege: 'failed' } as const
    expect(draftCountFailedDe(failedAll)).toEqual([
      'Gerade nicht abrufbar: die Verordnungs- und einzelne Gesetzesentwürfe des Bundes.',
      'Gerade nicht abrufbar: die Regierungsvorlagen ohne Entwurf.',
      'Gerade nicht abrufbar: die Initiativanträge.',
      'Gerade nicht abrufbar: die Staatsverträge.',
      'Gerade nicht abrufbar: die Initiativanträge der Landtage.',
    ])
    expect(draftCountLineDe(failedAll).shown).toBe('3 Gesetzesentwürfe · die Verordnungs- und einzelne Gesetzesentwürfe des Bundes sind gerade nicht abrufbar · die Regierungsvorlagen ohne Entwurf sind gerade nicht abrufbar · die Initiativanträge sind gerade nicht abrufbar · die Staatsverträge sind gerade nicht abrufbar · die Initiativanträge der Landtage sind gerade nicht abrufbar')
    const norm = (norm: 'gesetz' | 'verordnung' | 'andere') => draftCountFailedDe({ ...base, me: 3, ris: 'failed', view: { ...ALL_ARTS, norm } })
    expect(norm('gesetz')).toEqual(['Gerade nicht abrufbar: einzelne Gesetzesentwürfe des Bundes.'])
    expect(norm('verordnung')).toEqual(['Gerade nicht abrufbar: die Verordnungsentwürfe des Bundes.'])
    expect(norm('andere')).toEqual(['Gerade nicht abrufbar: die anderen Entwürfe des Bundes.'])
    expect(draftCountFailedDe({ ...base, me: 3, ris: null, vorlagen: [], vorlagenUnread: 1 })).toEqual(['Gerade nicht abrufbar: 1 Vorlage.'])
    expect(draftCountFailedDe({ ...base, me: 3, ris: null, vorlagen: [], vorlagenUnread: 4 })).toEqual(['Gerade nicht abrufbar: 4 Vorlagen.'])
    expect(draftCountLineDe({ ...base, me: 3, ris: null, vorlagen: [], vorlagenUnread: 1 }).shown).toBe('3 Gesetzesentwürfe · 1 Vorlage ist gerade nicht abrufbar')
    expect(draftCountFailedDe({ ...base, me: 3, ris: null })).toEqual([])
  })
})
