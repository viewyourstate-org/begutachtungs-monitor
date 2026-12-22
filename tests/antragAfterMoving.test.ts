import { describe, expect, it } from 'vitest'
import { AFTER_MOVING_PERIODS, afterMovingClassOf, afterMovingOf, type AfterMovingOutcome } from '../shared/utils/antragAfterMoving'
import { ANTRAG_AFTER_MOVING, afterMovingEntryFor } from '../server/utils/parliament/antragAfterMovingFile'
import { AFTER_MOVING_PERIODS_DE, afterMovingAsOfDay, afterMovingGapNotes, afterMovingLineDe } from '../app/utils/afterMoving'
import { periodsSpanDe } from '../app/utils/periodSpan'

const absent = (reason = 'Der Ausschuss hat keine geänderte Fassung des Gesetzestexts veröffentlicht.'): AfterMovingOutcome => ({ kind: 'absent', reason })
function compared(o: { total: number; inserted?: number; changed?: number; editorial?: number; removed?: number; ids?: string[]; fromLaws?: [number, number]; toLaws?: number }): AfterMovingOutcome {
  const inserted = o.inserted ?? 0
  const changed = o.changed ?? 0
  const removed = o.removed ?? 0
  return {
    kind: 'compared',
    stats: { total: o.total, unchanged: o.total - inserted - changed - removed, changed, editorial: o.editorial ?? 0, inserted, removed },
    lawsOnlyInFrom: { laws: o.fromLaws?.[0] ?? 0, units: o.fromLaws?.[1] ?? 0 },
    lawsOnlyInTo: o.toLaws ?? 0,
    unitIds: o.ids ?? ['Z1', 'Z2'],
  }
}

describe('afterMovingOf', () => {
  it('counts the whole way against the latest text, the new units per step (372/A XXVIII)', () => {
    const f = afterMovingOf(
      { ausschuss: compared({ total: 123, inserted: 120, changed: 1, removed: 1 }), plenum: compared({ total: 124, inserted: 121, changed: 2, removed: 1 }), bgbl: compared({ total: 124, inserted: 121, changed: 2, removed: 1 }) },
      compared({ total: 123, inserted: 1, changed: 1 }),
    )
    expect(f).toMatchObject({ kind: 'compared', to: 'bgbl', unitsMoved: 3, unitsNow: 123, inserted: 121, changed: 2, removed: 1, insertedBy: { ausschuss: 120, plenum: 1 }, unit: 'anweisung' })
  })

  it('gives the plenary the new units where the committee published no changed text', () => {
    const f = afterMovingOf({ ausschuss: absent(), plenum: compared({ total: 412, inserted: 316 }), bgbl: compared({ total: 412, inserted: 316 }) }, null)
    expect(f).toMatchObject({ insertedBy: { ausschuss: 0, plenum: 316 } })
  })

  it('counts „geändert" without the editorial ones, as the pills do', () => {
    const f = afterMovingOf({ ausschuss: absent(), plenum: absent(), bgbl: compared({ total: 5, changed: 3, editorial: 2 }) }, null)
    expect(f).toMatchObject({ changed: 1, editorial: 2 })
  })

  it('counts the laws the later text no longer carries among the units as moved (76/A XXVIII)', () => {
    const f = afterMovingOf({ ausschuss: compared({ total: 11, inserted: 8, removed: 3, fromLaws: [2, 2] }), plenum: absent(), bgbl: compared({ total: 11, inserted: 8, removed: 3, fromLaws: [2, 2] }) }, null)
    expect(f).toMatchObject({ unitsMoved: 5, unitsNow: 8, lawsDropped: 2 })
  })

  it('says „Paragraphen" where the text is no Novelle', () => {
    const f = afterMovingOf({ ausschuss: absent(), plenum: absent(), bgbl: compared({ total: 2, ids: ['§ 1', 'Z1'] }) }, null)
    expect(f).toMatchObject({ unit: 'paragraph' })
  })

  it('claims no later text only where every later station is absent', () => {
    expect(afterMovingOf({ ausschuss: absent(), plenum: absent(), bgbl: absent() }, null)).toEqual({ kind: 'noLaterText' })
  })

  it('takes the gap of the latest station that exists, never an earlier station\'s counts', () => {
    const pdf = 'Nicht im Monitor: Den Gesetzestext der Ausschussfassung gibt es nur als PDF.'
    const f = afterMovingOf({ ausschuss: compared({ total: 4, inserted: 2 }), plenum: { kind: 'pdf', reason: pdf }, bgbl: absent() }, null)
    expect(f).toEqual({ kind: 'gap', reason: pdf })
  })

  it('writes nothing where a source failed', () => {
    expect(afterMovingOf({ ausschuss: absent(), plenum: absent(), bgbl: { kind: 'error', reason: 'timeout' } }, null)).toBeNull()
  })
})

describe('afterMovingClassOf', () => {
  const base = { kind: 'compared' as const, to: 'bgbl' as const, unitsMoved: 3, unitsNow: 3, inserted: 0, changed: 0, editorial: 0, removed: 0, lawsDropped: 0, lawsAdded: 0, insertedBy: { ausschuss: 0, plenum: 0 }, unit: 'anweisung' as const }
  it('sorts by what changed, a new unit first', () => {
    expect(afterMovingClassOf({ ...base, inserted: 1, changed: 4 })).toBe('neu')
    expect(afterMovingClassOf({ ...base, editorial: 1 })).toBe('geaendert')
    expect(afterMovingClassOf({ ...base, lawsDropped: 1 })).toBe('geaendert')
    expect(afterMovingClassOf(base)).toBe('unveraendert')
  })
  it('answers no value without a comparison', () => {
    expect(afterMovingClassOf({ kind: 'noLaterText' })).toBeNull()
    expect(afterMovingClassOf({ kind: 'gap', reason: 'Nicht lesbar: x' })).toBeNull()
    expect(afterMovingClassOf(null)).toBeNull()
  })
})

describe('the row line', () => {
  const base = { kind: 'compared' as const, to: 'bgbl' as const, unitsMoved: 3, unitsNow: 123, inserted: 121, changed: 2, editorial: 0, removed: 1, lawsDropped: 0, lawsAdded: 0, insertedBy: { ausschuss: 120, plenum: 1 }, unit: 'anweisung' as const }
  const unchanged = { ...base, unitsMoved: 4, unitsNow: 4, inserted: 0, changed: 0, removed: 0, insertedBy: { ausschuss: 0, plenum: 0 } }
  it('says the count and the new units, in the comparison\'s noun', () => {
    expect(afterMovingLineDe(base)).toBe('Änderungsanweisungen seit der Einbringung: 3\u00A0→\u00A0123, 121\u00A0neu')
    expect(afterMovingLineDe({ ...base, unit: 'paragraph' })).toBe('Paragraphen seit der Einbringung: 3\u00A0→\u00A0123, 121\u00A0neu')
  })
  it('names new units the arrow hides (units in and out cancel)', () => {
    expect(afterMovingLineDe({ ...base, unitsMoved: 6, unitsNow: 6, inserted: 6, changed: 0, removed: 4 })).toBe('Änderungsanweisungen seit der Einbringung: 6\u00A0→\u00A06, 6\u00A0neu')
  })
  it('says the select\'s class: „geändert" apart from „unverändert", whatever changed', () => {
    expect(afterMovingLineDe({ ...unchanged, unitsMoved: 28, unitsNow: 27, editorial: 1, removed: 1 })).toBe('Änderungsanweisungen seit der Einbringung: 28\u00A0→\u00A027, geändert')
    expect(afterMovingLineDe({ ...unchanged, changed: 4 })).toBe('Änderungsanweisungen seit der Einbringung: 4\u00A0→\u00A04, geändert')
    expect(afterMovingLineDe({ ...unchanged, editorial: 1 })).toMatch(/, geändert$/)
    expect(afterMovingLineDe({ ...unchanged, lawsDropped: 1 })).toMatch(/, geändert$/)
    expect(afterMovingLineDe({ ...unchanged, unitsMoved: 1, unitsNow: 1, unit: 'paragraph' })).toBe('Paragraphen seit der Einbringung: 1,\u00A0unverändert')
  })
  it('names a law only the later text carries, whose units the second number leaves out (537/A XXVII)', () => {
    expect(afterMovingLineDe({ ...unchanged, unitsMoved: 10, unitsNow: 4, removed: 6, lawsAdded: 1 })).toBe('Änderungsanweisungen seit der Einbringung: 10\u00A0→\u00A04, geändert, 1 Gesetz hinzugekommen')
    expect(afterMovingLineDe({ ...base, unitsMoved: 5, unitsNow: 17, inserted: 12, lawsAdded: 2 })).toBe('Änderungsanweisungen seit der Einbringung: 5\u00A0→\u00A017, 12\u00A0neu, 2 Gesetze hinzugekommen')
  })
  it('says nothing about the text where there is no later one', () => {
    expect(afterMovingLineDe({ kind: 'noLaterText' })).toBeNull()
    expect(afterMovingLineDe(undefined)).toBeNull()
  })
})

describe('afterMovingGapNotes', () => {
  it('counts the decided Anträge without a comparison, by whose gap it is', () => {
    expect(afterMovingGapNotes({
      gp: 'XXVIII',
      afterMovingMeasured: '2026-12-18',
      items: [
        { state: 'promulgated', afterMoving: null },
        { state: 'decided', afterMoving: { kind: 'gap', reason: 'Nicht im Monitor: Den Gesetzestext der Plenarfassung gibt es nur als PDF.' } },
        { state: 'decided', afterMoving: { kind: 'noLaterText' } },
        { state: 'open' },
      ],
    })).toEqual([
      'Gerade nicht abrufbar: bei 1 beschlossenen Antrag, was seit der Einbringung am Gesetzestext geändert wurde. Die Seite jedes Antrags vergleicht die Texte.',
      'Nicht im Monitor: bei 1 beschlossenen Antrag der Vergleich des Gesetzestexts seit der Einbringung. Die Seite jedes Antrags nennt den Grund.',
    ])
  })
  it('says nothing of a row the live count gave a fact', () => {
    expect(afterMovingGapNotes({
      gp: 'XXVIII',
      afterMovingMeasured: '2026-12-18',
      items: [{ state: 'decided', afterMoving: { kind: 'noLaterText' } }, { state: 'promulgated', afterMoving: { kind: 'gap', reason: 'Nicht lesbar: Die Artikel ließen sich nicht paaren.' } }],
    })).toEqual(['Nicht lesbar: bei 1 beschlossenen Antrag der Vergleich des Gesetzestexts seit der Einbringung. Die Seite jedes Antrags nennt den Grund.'])
    expect(afterMovingGapNotes({ gp: 'XXVIII', afterMovingMeasured: '2026-12-18', items: [{ state: 'decided', afterMoving: null }, { state: 'promulgated', afterMoving: null }] })).toEqual([
      'Gerade nicht abrufbar: bei 2 beschlossenen Anträgen, was seit der Einbringung am Gesetzestext geändert wurde. Die Seite jedes Antrags vergleicht die Texte.',
    ])
  })

  it('names a period the file does not hold', () => {
    expect(afterMovingGapNotes({ gp: 'XXV', afterMovingMeasured: null, items: [{ state: 'decided', afterMoving: null }] })[0]).toMatch(/^Nicht im Monitor: was seit der Einbringung am Gesetzestext der Anträge der XXV\. GP/)
  })
})

describe('afterMovingAsOfDay', () => {
  const fact = afterMovingOf({ ausschuss: absent(), plenum: absent(), bgbl: compared({ total: 2, inserted: 1 }) }, null)
  it('dates the credit by the newest count among the rows: the file\'s, or a live count\'s own', () => {
    expect(afterMovingAsOfDay('2026-12-18', [{ afterMoving: fact }])).toBe('2026-12-18')
    expect(afterMovingAsOfDay('2026-12-18', [{ afterMoving: fact }, { afterMoving: fact, afterMovingCountedOn: '2026-12-22' }])).toBe('2026-12-22')
  })
  it('gives no day where no row carries a comparison', () => {
    expect(afterMovingAsOfDay('2026-12-18', [{ afterMoving: null }, { afterMoving: { kind: 'noLaterText' } }])).toBeNull()
    expect(afterMovingAsOfDay('2026-12-18', [])).toBeNull()
  })
})

describe('afterMovingEntryFor', () => {
  it('drops an entry the run made before the Antrag was promulgated', () => {
    const run = ANTRAG_AFTER_MOVING.XXVIII!.initiativantrag!
    const [inr] = Object.keys(run.entries)
    expect(afterMovingEntryFor('XXVIII', 'initiativantrag', Number(inr), null)).not.toBeNull()
    expect(afterMovingEntryFor('XXVIII', 'initiativantrag', Number(inr), run.measured)).not.toBeNull()
    expect(afterMovingEntryFor('XXVIII', 'initiativantrag', Number(inr), '2099-01-01')).toBeNull()
    expect(afterMovingEntryFor('XXV', 'initiativantrag', 1, null)).toBeNull()
  })

  it('reads a committee\'s motion from its own run, by its own day, never an Antrag of the same number (22.12.2026)', () => {
    const periods = ANTRAG_AFTER_MOVING.XXVIII!
    const motions = periods.ausschussantrag!
    const antraege = periods.initiativantrag!
    // 817 d.B.: 10 → 23, 16 new in plenary (`--ausschuss`, 22.12.2026).
    expect(afterMovingEntryFor('XXVIII', 'ausschussantrag', 817, null)).toMatchObject({ kind: 'compared', inserted: 16 })
    // A number both kinds hold names two items: each reads its own entry.
    const both = Object.keys(motions.entries).find((inr) => inr in antraege.entries)
    if (both) expect(afterMovingEntryFor('XXVIII', 'ausschussantrag', Number(both), null)).toBe(motions.entries[both])
    // Promulgated after the motions' run, but not after the Antrag's: the motions' day decides.
    const day = (d: string, n: number) => new Date(Date.parse(d) + n * 86_400_000).toISOString().slice(0, 10)
    expect(afterMovingEntryFor('XXVIII', 'ausschussantrag', 817, day(motions.measured, 1))).toBeNull()
    expect(afterMovingEntryFor('XXVIII', 'ausschussantrag', 817, motions.measured)).not.toBeNull()
  })
})

describe('the file', () => {
  it('names the periods it holds, read off the file', () => {
    expect([...AFTER_MOVING_PERIODS].sort()).toEqual(Object.keys(ANTRAG_AFTER_MOVING).sort())
    expect(AFTER_MOVING_PERIODS_DE).toBe('die XXVI. bis XXVIII. GP')
    expect(periodsSpanDe(['XXVIII'])).toBe('die XXVIII. GP')
    expect(periodsSpanDe(['XXVIII', 'XXVI', 'XXVII'])).toBe('die XXVI. bis XXVIII. GP')
    expect(periodsSpanDe(['XXVIII', 'XXVII'])).toBe('die XXVII. und XXVIII. GP')
  })
  it('keeps every entry whole: what the later text holds beside the new units came from the text as moved', () => {
    for (const [gp, period] of Object.entries(ANTRAG_AFTER_MOVING)) {
      expect(period!.initiativantrag, gp).toBeDefined()
      for (const [kind, run] of Object.entries(period!)) {
        expect(run.measured, `${gp} ${kind}`).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        for (const [inr, f] of Object.entries(run.entries)) {
          if (f.kind !== 'compared') continue
          expect(f.unitsNow - f.inserted, `${inr} ${kind} ${gp}`).toBeLessThanOrEqual(f.unitsMoved)
          expect(f.changed + f.editorial + f.removed, `${inr} ${kind} ${gp}`).toBeLessThanOrEqual(f.unitsMoved)
          // A committee's motion is the committee's text: nothing new can come from a committee after it.
          if (kind === 'ausschussantrag') expect(f.insertedBy.ausschuss, `${inr} d.B. ${gp}`).toBe(0)
        }
      }
    }
  })
})
