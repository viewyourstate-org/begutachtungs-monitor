import { describe, expect, it } from 'vitest'
import { GP_STARTS, gpEndedOn, gpYearsShortDe } from '../shared/utils/gp'
import { ANLIEGEN_FIRST_LIST_GP } from '../shared/utils/anliegen'
import {
  WEGE_NUTZUNG,
  WEGE_NUTZUNG_FIRST_GP,
  WEGE_NUTZUNG_GROUPS,
  WEGE_NUTZUNG_KINDS,
  WEGE_NUTZUNG_KIND_DE,
  WEGE_NUTZUNG_LEAD_DE,
  countedInPart,
  perYear,
  wegeNutzungCaptionDe,
  wegeNutzungDescriptionDe,
  wegeNutzungGroups,
  wegeNutzungLedeDe,
  wegeNutzungLeftOutDe,
  wegeNutzungRows,
  yearsCounted,
  type WegeNutzungRecord,
} from '../shared/utils/wegeNutzung'

const r = WEGE_NUTZUNG
const period = (gp: string) => r.periods.find((p) => p.gp === gp)!

describe('the record of how often each way was taken', () => {
  it('runs from XXII to the running period, each with the dates of GP_STARTS', () => {
    expect(r.countedOn).toBe('2026-12-07')
    expect(r.periods.map((p) => p.gp)).toEqual(['XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII'])
    for (const p of r.periods) {
      expect(p.from).toBe(GP_STARTS[p.gp])
      expect(p.to).toBe(gpEndedOn(p.gp))
    }
    expect(r.periods.at(-1)!.to).toBeNull()
  })

  it('holds every kind in every period', () => {
    for (const p of r.periods) expect(Object.keys(r.counts[p.gp]!).sort()).toEqual([...WEGE_NUTZUNG_KINDS].sort())
  })

  // Pinned: a new run that moves a figure fails here and is looked at.
  it('holds the counts of 07.12.2026', () => {
    const row = (k: (typeof WEGE_NUTZUNG_KINDS)[number]) => r.periods.map((p) => r.counts[p.gp]![k])
    expect(row('ministerialentwurf')).toEqual([419, 233, 543, 329, 163, 350, 168])
    expect(row('verordnungsentwurf')).toEqual([442, 305, 656, 500, 287, 624, 221])
    expect(row('regierungsvorlage')).toEqual([374, 176, 496, 331, 117, 365, 161])
    expect(row('initiativantrag')).toEqual([270, 241, 395, 434, 298, 895, 195])
    expect(row('ausschussantrag')).toEqual([45, 20, 45, 21, 14, 84, 23])
    expect(row('bundesrat-antrag')).toEqual([4, 2, 3, 2, 2, 6, 0])
    expect(row('staatsvertrag')).toEqual([207, 58, 200, 106, 38, 105, 30])
    expect(row('petition')).toEqual([92, 45, 220, 111, 30, 148, 29])
    expect(row('buergerinitiative')).toEqual([32, 21, 74, 121, 67, 74, 36])
    expect(row('volksbegehren')).toEqual([3, 0, 2, 2, 3, 43, 5])
    expect(row('petition-bundesrat')).toEqual([2, 5, 9, 6, 8, 11, 0])
  })
})

describe('per year, and where a source starts inside a period', () => {
  it('counts a period from its first to its last day, the running one to the day of the count', () => {
    // 20.12.2002 to 29.10.2006: 1,410 days.
    expect(yearsCounted(period('XXII'), 'petition')).toBeCloseTo(1410 / 365.25, 6)
    // 24.10.2024 to 07.12.2026: 775 days.
    expect(yearsCounted(period('XXVIII'), 'petition')).toBeCloseTo(775 / 365.25, 6)
    expect(perYear(period('XXVII'), 'initiativantrag')).toBeCloseTo(895 / yearsCounted(period('XXVII'), 'initiativantrag'), 6)
  })

  it('counts the Verordnungsentwürfe of XXII from the first day RIS holds any record, and no other period in part', () => {
    // 17.12.2003, a Gesetz; the first Verordnung came a day later (review, 07.12.2026).
    expect(r.coversFrom.verordnungsentwurf).toBe('2003-12-17')
    expect(countedInPart(period('XXII'), 'verordnungsentwurf')).toBe(true)
    // 17.12.2003 to 29.10.2006: 1,048 days.
    expect(yearsCounted(period('XXII'), 'verordnungsentwurf')).toBeCloseTo(1048 / 365.25, 6)
    const inPart = r.periods.flatMap((p) => WEGE_NUTZUNG_KINDS.filter((k) => countedInPart(p, k)).map((k) => `${p.gp} ${k}`))
    expect(inPart).toEqual(['XXII verordnungsentwurf'])
  })

  it('is no part where the source starts before the period (the Bundesrat\'s petitions, from 1997)', () => {
    expect(r.coversFrom['petition-bundesrat']! < period('XXII').from).toBe(true)
    expect(countedInPart(period('XXII'), 'petition-bundesrat')).toBe(false)
  })
})

describe('the rows', () => {
  const rows = wegeNutzungRows()

  it('stand in the two groups of /wege, each kind exactly once', () => {
    expect(WEGE_NUTZUNG_GROUPS.map((g) => g.label)).toEqual(['Bund', 'Anliegen an das Parlament'])
    expect(WEGE_NUTZUNG_GROUPS.flatMap((g) => g.kinds).sort()).toEqual([...WEGE_NUTZUNG_KINDS].sort())
  })

  it('scale each row on its own: its highest rate is the whole', () => {
    for (const row of rows) {
      expect(row.maxPerYear).toBe(Math.max(...row.columns.map((c) => c.perYear)))
      expect(row.columns.every((c) => c.perYear <= row.maxPerYear)).toBe(true)
    }
  })

  it('name the period as the label and the rate as the figure, so MeterColumns reads the count once between them', () => {
    const vo = rows.find((row) => row.kind === 'verordnungsentwurf')!
    expect(vo.columns[0]!.label).toBe('20.12.2002 – 29.10.2006 (GP XXII), gezählt ab 17.12.2003')
    expect(vo.columns[0]!.figure).toBe('154 je Jahr')
    expect(vo.columns[0]!.inPart).toBe(true)
    const pet = rows.find((row) => row.kind === 'petition')!
    expect(pet.columns.at(-1)!.label).toBe('seit 24.10.2024 (GP XXVIII)')
    expect(pet.columns.at(-1)!.figure).toBe('13,7 je Jahr')
    for (const row of rows) for (const c of row.columns) expect(c.label).not.toContain(String(c.count) + ',')
  })

  it('stand in their groups as the table draws them', () => {
    expect(wegeNutzungGroups().map((g) => [g.label, g.rows.map((row) => row.kind)])).toEqual(WEGE_NUTZUNG_GROUPS.map((g) => [g.label, [...g.kinds]]))
  })

  it('give the one row with a dashed column its key, and no other row one', () => {
    const rows = wegeNutzungRows()
    expect(rows.filter((row) => row.partLegend).map((row) => [row.kind, row.partLegend])).toEqual([
      ['verordnungsentwurf', 'gezählt ab 17.12.2003, dem ersten Eintrag im RIS'],
    ])
    const none: WegeNutzungRecord = { ...r, coversFrom: {} }
    expect(wegeNutzungRows(none).every((row) => row.partLegend === null)).toBe(true)
  })
})

describe('the words', () => {
  it('name each period by its short years for the eye', () => {
    expect(gpYearsShortDe('XXII')).toBe('2002–06')
    expect(gpYearsShortDe('XXVIII')).toBe('seit 2024')
    expect(gpYearsShortDe('XC')).toBeNull()
  })

  it('start where the Anliegen list starts', () => {
    expect(WEGE_NUTZUNG_FIRST_GP).toBe(ANLIEGEN_FIRST_LIST_GP)
    expect(r.periods[0]!.gp).toBe(WEGE_NUTZUNG_FIRST_GP)
    expect(r.risUnclassified).toBe(35)
  })

  it('caption the whole once and name what is left out with its lead word', () => {
    expect(wegeNutzungCaptionDe()).toBe('Eingebracht im Bund je Gesetzgebungsperiode, XXII. bis XXVIII.')
    // One gap sentence per gap, each with its own lead word (review, 07.12.2026).
    expect(wegeNutzungLeftOutDe()).toEqual([
      'Nicht im Monitor: Zahlen für die Länder. Ihre Landtage haben eigene Perioden, die sich mit denen des Nationalrats nicht decken.',
      'Nicht im Monitor: Gesetzesentwürfe, die nur im RIS stehen. Die Zeile der Ministerialentwürfe zählt die, die das Parlament führt.',
      'Nicht im Monitor: Wege, denen der Monitor nicht folgt, wie Verordnungen ohne Begutachtung.',
      'Nicht lesbar: 35 Entwürfe im RIS, deren Titel weder ein Gesetz noch eine Verordnung nennt. Sie stehen in keiner Zeile.',
    ])
    expect(wegeNutzungLeftOutDe({ ...r, risUnclassified: 0 })).toHaveLength(3)
    expect(wegeNutzungDescriptionDe()).toBe('Dazu, wie oft welcher Weg genutzt wurde, seit der XXII. Gesetzgebungsperiode.')
    expect(WEGE_NUTZUNG_KIND_DE['bundesrat-antrag'].note).toBe('auch Anträge eines Drittels seiner Mitglieder')
    expect(wegeNutzungLedeDe()).toBe('Der letzte Abschnitt zählt seit der XXII. Gesetzgebungsperiode, wie oft welcher Weg genutzt wurde, Verordnungsentwürfe eingeschlossen.')
  })

  it('say the rows are kinds, not the routes of /wege, and that no body sets how often a way should be taken', () => {
    const k = WEGE_NUTZUNG_LEAD_DE
    expect(`${k.before} ${k.link}${k.after}`).toBe('Gezählt ist, was eingebracht wurde, nach seiner Art, nicht nach den Wegen der Gesetzgebung: Ein Entwurf, der später als Regierungsvorlage oder Antrag ins Parlament kommt, steht in zwei Zeilen. Was daraus wurde, sagen die Zahlen nicht, und wie oft ein Weg genutzt werden soll, legt keine Stelle fest.')
  })
})
