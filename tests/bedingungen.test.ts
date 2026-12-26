import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FULL_FRIST_DAYS } from '../app/utils/deadlines'
import { daysDe, spanInDays, weeksDe } from '../shared/utils/format'
import { KLUB_NAMES, deputiesBylineDe, klubsDe, moversNoteDe } from '../shared/utils/clubs'
import { BEDINGUNGEN_MASSSTAB } from '../shared/utils/massstab'
import {
  ACCOUNT_CLASS_DE,
  APA_FRIST_COUNT,
  BEDINGUNGEN,
  FRIST_WEEKS_DE,
  FRIST_WEEKS_SHORT_DE,
  GOVERNMENT_CUT,
  MINISTRY_NOTHING_DE,
  accountExampleView,
  accountMeters,
  accountScopeDe,
  accountsWholeDe,
  apaComparisonDe,
  bedingungenDescriptionDe,
  bedingungenLedeDe,
  countedLineDe,
  draftRefOf,
  earlySplit,
  earlyStatementsTile,
  earlyRowsByMinistry,
  earlyRowView,
  earlySummaryDe,
  earlyWholeDe,
  endDiffersDe,
  entschliessungLeadDe,
  examplesSummaryDe,
  fristChart,
  fristExactDe,
  fristStartDe,
  fristWeekMeters,
  fristWholeDe,
  lawRouteMeters,
  readAndCheckedDe,
  lawsWholeDe,
  leftOutHeadDe,
  leftOutItemView,
  leftOutViews,
  ministriesIntroDe,
  ministryListQuery,
  ministryRowView,
  ministryRowsByShortName,
  ministryShortDe,
  nVonN,
  percentDe,
  percentLabelDe,
  notInListDe,
  REGELFALL_DAYS,
  readingDe,
  shareTenthDe,
  sharedHeadDe,
  sharedItemView,
  sharedViews,
  startComparedDe,
} from '../shared/utils/bedingungen'
import { LAW_ROUTE_DE } from '../shared/utils/lawRoutes'
import {
  BEDINGUNGEN_GESETZE,
  GRECO_YARDSTICK,
  MOVERS_DE,
  PARLIAMENT_TIME_DE,
  grecoLeadDe,
  lawsInDetailDe,
  moverClassesIn,
  moverRows,
  moversUnnamedGapDe,
  moversWholeDe,
  parliamentDecisionComparedDe,
  parliamentDecisionFallbackDe,
  parliamentTimeChart,
  parliamentTimeGapsDe,
  parliamentTimeRowViews,
  parliamentTimeWholeDe,
} from '../shared/utils/bedingungenGesetze'
import {
  KLUBS_ANNOUNCED_FOR,
  KLUBS_HINTS_UNTIL,
  KLUBS_SECTION_LIVE,
  KLUB_PREVIEW_KEYS,
  MINISTRIES_ANNOUNCED_FOR,
  MINISTRIES_HINTS_UNTIL,
  MINISTRIES_SECTION_LIVE,
  MINISTRY_PREVIEW_KEYS,
  alsoByKlubDe,
  alsoByMinistryDe,
  previewKlubNoteDe,
  previewKlubOf,
  previewMinistryOf,
  previewNoteDe,
} from '../shared/utils/bedingungenSections'
import { DATEN_PAGES } from '../shared/utils/daten'

/**
 * The conditions for taking part (28.11.2026): the record holds the count
 * the ministries are sent, so these hold it against that day's count. A
 * regenerated record that moves a number fails here; the expectation is
 * changed only with a new count on purpose, never to make a run pass.
 */

const r = BEDINGUNGEN
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0)

describe('bedingungen record, GP XXVIII counted 28.11.2026', () => {
  it('is of the period and the day', () => {
    expect(r.gp).toBe('XXVIII')
    expect(r.countedOn).toBe('2026-11-28')
  })

  it('counts the Frist in whole weeks, from RIS\'s start where RIS has the draft', () => {
    const { drafts, weeks, medianDays, minDays, maxDays, unknown } = r.frist
    expect({ drafts, weeks, medianDays, minDays, maxDays, unknown }).toEqual({ drafts: 165, weeks: [7, 26, 28, 8, 36, 17, 43], medianDays: 28, minDays: 3, maxDays: 62, unknown: 0 })
    expect(sum(r.frist.weeks)).toBe(r.frist.drafts - r.frist.unknown)
    expect(r.frist.weeks[6]).toBe(43)
  })

  it('counts the Frist by day, the same drafts as the week bins', () => {
    const { byDay, weeks, medianDays, minDays, maxDays, drafts, unknown } = r.frist
    const days = Object.entries(byDay).flatMap(([d, n]) => Array.from({ length: n }, () => Number(d))).sort((a, b) => a - b)
    expect(days).toHaveLength(drafts - unknown)
    expect([days[0], days.at(-1), days[Math.floor(days.length / 2)]]).toEqual([minDays, maxDays, medianDays])
    expect(weeks).toEqual(weeks.map((_, i) => days.filter((d) => Math.min(6, Math.floor(d / 7)) === i).length))
  })

  it('says the two lengths that hold the most drafts, exactly four and exactly six weeks', () => {
    const top = Object.entries(r.frist.byDay).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([d]) => Number(d))
    expect(top.sort((a, b) => a - b)).toEqual([28, 42])
    expect(fristExactDe()).toBe('Genau vier Wochen hatten 28 Entwürfe, genau sechs Wochen 30.')
    const one = structuredClone(r)
    one.frist.byDay['28'] = 1
    expect(fristExactDe(one)).toBe('Genau vier Wochen hatte 1 Entwurf, genau sechs Wochen 30.')
  })

  it('says where each start came from', () => {
    expect(r.frist.startFromRis).toBe(164)
    expect(r.frist.startFromParliament).toEqual([{ citation: '60/ME', inr: 60 }])
    expect(r.frist.startFromRis + r.frist.startFromParliament.length).toBe(r.frist.drafts)
  })

  it('compares RIS\'s start with Einlangen', () => {
    expect(r.frist.startCompared).toEqual({ same: 141, risEarlier: 21, risLater: 2 })
    expect(sum(Object.values(r.frist.startCompared))).toBe(r.frist.startFromRis)
  })

  it('names the draft whose end differs between the sources, counted with Parliament\'s', () => {
    expect(r.frist.endDiffers).toEqual([{ citation: '56/ME', inr: 56, parliament: '2025-10-10', ris: '2025-11-10' }])
  })

  it('keeps the count from Einlangen for comparison', () => {
    expect(r.frist.byArrival).toEqual({ weeks: [7, 27, 29, 11, 32, 23, 36], medianDays: 28 })
    expect(sum(r.frist.byArrival.weeks)).toBe(r.frist.drafts - r.frist.unknown)
  })

  it('has seven week bins whose last is the production Regelfall', () => {
    expect(FRIST_WEEKS_DE).toHaveLength(7)
    expect(r.frist.weeks).toHaveLength(FRIST_WEEKS_DE.length)
    expect(FULL_FRIST_DAYS).toBe(6 * 7)
    // The median's bar is full at the Regelfall; shared/ derives it from the week classes and cannot import the app's constant.
    expect(REGELFALL_DAYS).toBe(FULL_FRIST_DAYS)
  })

  it('counts the Vorlagen tabled on or before the end of the Frist', () => {
    expect(r.early.withVorlage).toBe(127)
    expect(r.early.early).toBe(9)
    expect(r.early.withoutVorlage).toBe(38)
    expect(r.early.withVorlage + r.early.withoutVorlage).toBe(r.frist.drafts)
    expect(r.early.items.map((i) => i.inr)).toEqual([33, 45, 46, 92, 115, 116, 117, 162, 164])
    // The Stellungnahmen dated after the Vorlage, of all, up to the day of the count (01.12.2026).
    expect(r.early.items.map((i) => [i.inr, i.statements.after, i.statements.total])).toEqual([
      [33, 9, 9], [45, 6, 11], [46, 20, 31], [92, 15, 15], [115, 20, 20], [116, 45, 45], [117, 28, 37], [162, 14, 14], [164, 20, 20],
    ])
  })

  it('counts the accounts of what a Vorlage took up', () => {
    const a = r.accounts
    expect(a.vorlagen).toBe(119)
    expect(a.fromEarlierPeriod).toBe(4)
    expect(a.withoutDraft).toBe(36)
    expect(a.classes).toEqual([0, 12, 2, 105, 0])
    expect(sum(a.classes)).toBe(a.vorlagen)
    expect(a.singleWithoutNaming).toBe(2)
    // All of class 4, and every one among the early Vorlagen: one section explains the other.
    expect(a.beforeStatements).toEqual(['187 d.B.', '446 d.B.', '523 d.B.', '525 d.B.', '711 d.B.'].map((citation) => ({ citation, class: 4 })))
    const early = r.early.items.map((i) => i.rvCitation)
    for (const v of a.beforeStatements) expect(early).toContain(v.citation)
    expect(a.examples.map((e) => e.inr)).toEqual([80, 129, 135, 136, 294, 403, 410, 448, 621, 624, 625, 715, 731, 732])
    for (const e of a.examples) {
      expect(e.quote.trim(), e.citation).not.toBe('')
      expect(new URL(e.sourceUrl).host, e.citation).toBe('www.parlament.gv.at')
    }
  })

  it('agrees with the classes read by hand', () => {
    const file = JSON.parse(readFileSync(join(process.cwd(), 'data', 'bedingungen-gp28-klassen.json'), 'utf8')) as { rows: { class: number }[] }
    expect(file.rows).toHaveLength(119)
    const counts = [1, 2, 3, 4, 5].map((k) => file.rows.filter((row) => row.class === k).length)
    expect(counts).toEqual(r.accounts.classes)
  })

  /* 60 and 34 until 05.12.2026, on the same lists of 28.11.2026: the motion
   * match stopped counting the frame every Novelle shares (460d1695), and
   * 628/A and 667/A, which share nothing else with 5/ME and 20/ME, left
   * `ANTRAG_PARTIAL` for „ohne Begutachtung" (docs/decisions/framing.md,
   * „The conditions for taking part, GP XXVIII"). */
  it('counts the laws with and without a Begutachtung', () => {
    const l = r.laws
    expect([l.total, l.consulted, l.none, l.committee, l.exempt, l.unknown]).toEqual([205, 96, 62, 8, 7, 32])
    expect(l.consulted + l.none + l.committee + l.exempt + l.unknown).toBe(l.total)
  })

  it('counts the drafts since the cut', () => {
    const { since, drafts, earlier, weeks, medianDays } = r.sinceCut
    expect({ since, drafts, earlier, weeks, medianDays }).toEqual({ since: '2025-03-03', drafts: 158, earlier: 7, weeks: [7, 26, 27, 8, 34, 17, 39], medianDays: 28 })
    expect(r.sinceCut.drafts + r.sinceCut.earlier).toBe(r.frist.drafts)
    expect(sum(r.sinceCut.weeks)).toBe(r.sinceCut.drafts)
  })

  it('keeps the cut\'s count from Einlangen, the figures the APA count of 27.11.2026 is held against', () => {
    expect(r.sinceCut.byArrival).toEqual({ regelfall: 33, under14: 34, upTo14: 44, under28: 73 })
  })

  describe('per ministry', () => {
    const rows = r.ministries.rows
    const byCode = new Map(rows.map((row) => [row.code, row]))

    it('has 13 rows ordered by name, never by a result', () => {
      expect(rows).toHaveLength(13)
      expect(rows.map((row) => row.name)).toEqual([...rows.map((row) => row.name)].sort((a, b) => a.localeCompare(b, 'de')))
      expect(sum(rows.map((row) => row.drafts))).toBe(158)
      for (const row of rows) expect(sum(row.weeks), row.code).toBe(row.drafts)
    })

    it.each([
      ['BKA', 10, [0, 2, 1, 0, 1, 1, 5], 40],
      ['BMASGPK', 27, [2, 7, 4, 2, 2, 2, 8], 21],
      ['BMB', 10, [0, 1, 0, 0, 8, 0, 1], 28],
      ['BMEIF', 4, [0, 0, 2, 0, 0, 1, 1], 28],
      ['BMF', 24, [2, 5, 3, 2, 8, 3, 1], 24.5],
      ['BMFWF', 4, [1, 1, 1, 0, 0, 0, 1], 11.5],
      ['BMI', 3, [0, 0, 1, 0, 1, 0, 1], 28],
      ['BMIMI', 17, [1, 5, 3, 0, 2, 1, 5], 18],
      ['BMJ', 25, [0, 1, 9, 3, 3, 4, 5], 22],
      ['BMLUK', 7, [0, 0, 1, 0, 1, 1, 4], 42],
      ['BMLV', 2, [0, 0, 0, 0, 1, 1, 0], 33.5],
      ['BMWET', 17, [1, 4, 1, 0, 4, 3, 4], 29],
      ['BMWKMS', 8, [0, 0, 1, 1, 3, 0, 3], 28],
    ] as const)('%s: %i drafts, weeks %j, median %d days', (code, drafts, weeks, medianDays) => {
      const row = byCode.get(code)!
      expect(row.drafts).toBe(drafts)
      expect(row.weeks).toEqual(weeks)
      expect(row.medianDays).toBe(medianDays)
    })

    it('adds the ministries\' week bins up to the cut\'s', () => {
      expect([0, 1, 2, 3, 4, 5, 6].map((k) => sum(rows.map((row) => row.weeks[k]!)))).toEqual(r.sinceCut.weeks)
    })

    it.each([
      ['BKA', 7, 1], ['BMASGPK', 24, 5], ['BMB', 8, 0], ['BMF', 20, 0], ['BMFWF', 3, 0], ['BMI', 3, 0], ['BMIMI', 13, 0],
      ['BMJ', 20, 2], ['BMLUK', 2, 0], ['BMLV', 2, 0], ['BMWET', 11, 0], ['BMWKMS', 5, 0], ['BMEIF', 4, 1],
    ] as const)('%s: %i with a Vorlage, %i early', (code, withVorlage, early) => {
      const row = byCode.get(code)!
      expect([row.withVorlage, row.early]).toEqual([withVorlage, early])
    })

    it.each([
      ['BKA', 5, 0, 1, 4], ['BMASGPK', 20, 0, 1, 19], ['BMB', 8, 0, 0, 8], ['BMF', 18, 2, 0, 16], ['BMFWF', 3, 0, 0, 3],
      ['BMI', 3, 1, 0, 2], ['BMIMI', 12, 2, 0, 10], ['BMJ', 18, 4, 0, 14], ['BMLUK', 2, 0, 0, 2], ['BMLV', 0, 0, 0, 0],
      ['BMWET', 11, 0, 0, 11], ['BMWKMS', 4, 1, 0, 3], ['BMEIF', 2, 0, 0, 2],
    ] as const)('%s: %i Vorlagen, %i say, %i mention, %i nothing', (code, vorlagen, says, mentions, nothing) => {
      const row = byCode.get(code)!
      expect([row.vorlagen, row.says, row.mentions, row.nothing]).toEqual([vorlagen, says, mentions, nothing])
    })

    it('lists the Vorlagen of several ministries and those left out', () => {
      expect(r.ministries.shared.map((s) => s.inr)).toEqual([69, 129, 473, 740])
      expect(r.ministries.leftOut).toHaveLength(9)
      expect(r.ministries.leftOut.filter((l) => l.reason === 'earlier-period')).toHaveLength(4)
      expect(r.ministries.leftOut.filter((l) => l.reason === 'before-cut')).toHaveLength(5)
    })
  })
})

describe('bedingungen words', () => {
  it('says „n von N" and a dash for an empty whole', () => {
    expect(nVonN(4, 25)).toBe('4 von 25')
    expect(nVonN(0, 0)).toBe('–')
  })

  it('rounds a share to the nearest tenth with a German comma, as the APA comparison reads', () => {
    expect(shareTenthDe(33, 158)).toBe('20,9')
    expect(shareTenthDe(34, 158)).toBe('21,5')
    expect(shareTenthDe(44, 158)).toBe('27,8')
    expect(shareTenthDe(73, 158)).toBe('46,2')
    expect(shareTenthDe(1, 0)).toBe('–')
  })

  it('writes a meter\'s percentage in whole per cent, never rounding a part to none or to all', () => {
    expect(percentDe(96, 205)).toBe('47\u00a0%')
    expect(percentDe(0, 119)).toBe('0\u00a0%')
    expect(percentDe(1, 1000)).toBe('unter 1\u00a0%')
    expect(percentDe(4, 1000)).toBe('unter 1\u00a0%')
    expect(percentDe(5, 1000)).toBe('1\u00a0%')
    expect(percentDe(999, 1000)).toBe('über 99\u00a0%')
    expect(percentDe(995, 1000)).toBe('über 99\u00a0%')
    expect(percentDe(994, 1000)).toBe('99\u00a0%')
    expect(percentDe(7, 7)).toBe('100\u00a0%')
    expect(percentDe(0, 0)).toBe('')
  })

  it('labels a percentage rounded in a list with the same edges', () => {
    const sign = `${String.fromCharCode(0xa0)}%`
    expect(percentLabelDe(1, 1000, 0)).toBe(`unter 1${sign}`)
    expect(percentLabelDe(0, 1000, 0)).toBe(`0${sign}`)
    expect(percentLabelDe(199, 200, 100)).toBe(`über 99${sign}`)
    expect(percentLabelDe(7, 7, 100)).toBe(`100${sign}`)
    expect(percentLabelDe(3, 9, 34)).toBe(`34${sign}`)
    expect(percentLabelDe(0, 0, 0)).toBe('')
  })

  it('writes a median in days with a German comma, whole numbers without a decimal', () => {
    expect(daysDe(28)).toBe('28')
    expect(daysDe(24.5)).toBe('24,5')
    expect(daysDe(r.frist.medianDays)).toBe('28')
  })

  it('filters the list by the ministry code of the period', () => {
    expect(ministryListQuery('BMJ')).toEqual({ norm: 'gesetz', begutachtung: 'mit', gp: 'XXVIII', ministry: 'BMJ' })
  })
})

/* The sentences of `/zahlen`, each from the record: the words are held
 * here as the page shows them for the count of 28.11.2026, and a few against
 * a changed record, so a singular or an empty list reads right too. */
/*
 * THE SWITCH OF „NACH MINISTERIUM" IS SET ON PURPOSE. Held back from
 * 30.11.2026 while every ministry had its row for the two weeks the mail
 * named; set on 16.12.2026, after every reported error was checked at the
 * document. This test pins its state so that nobody turns it by accident.
 */
describe('the section by ministry', () => {
  it('stands on the page since the ministries have had their figures', () => {
    expect(MINISTRIES_SECTION_LIVE).toBe(true)
  })

  it('takes the clause „auch je Ministerium" with it, on the page and on /daten', () => {
    expect(alsoByMinistryDe(true)).toBe(', auch je Ministerium')
    expect(alsoByMinistryDe(false)).toBe('')
    const zahlen = DATEN_PAGES.find((p) => p.path === '/zahlen')!
    expect(zahlen.answers.includes('je Ministerium')).toBe(MINISTRIES_SECTION_LIVE)
    expect(zahlen.answers.endsWith('Gesetzgebungsperiode.') || zahlen.answers.endsWith('je Ministerium.')).toBe(true)
  })

  /* A MINISTRY'S PREVIEW OF ITS OWN ROW (30.11.2026): `/zahlen?vorschau=<key>`,
   * the address in the mail to the ministry. The keys are no secret (the
   * rows stand in the record); they keep one ministry's address from being
   * another's by changing a word. */
  it('gives every ministry of the record one key, and none that its name gives away', () => {
    const codes = r.ministries.rows.map((row) => row.code).sort()
    expect(Object.values(MINISTRY_PREVIEW_KEYS).sort()).toEqual(codes)
    const keys = Object.keys(MINISTRY_PREVIEW_KEYS)
    expect(keys).toHaveLength(codes.length)
    for (const key of keys) {
      expect(key).toMatch(/^[a-z0-9]{8}$/)
      expect(codes.map((code) => code.toLowerCase())).not.toContain(key)
    }
  })

  it('reads a key only while the section is held back, and nothing else as a key', () => {
    expect(previewMinistryOf('7q87h9kd', false)).toBe('BMF')
    // Live, the address a ministry was sent opens the whole section.
    expect(previewMinistryOf('7q87h9kd', true)).toBeNull()
    for (const value of ['bmf', 'BMF', '', 'constructor', 'toString', ['7q87h9kd'], undefined, null, 1]) {
      expect(previewMinistryOf(value, false)).toBeNull()
    }
  })

  it('says above a preview whose row it is, and the two days the mail names', () => {
    expect(previewNoteDe('Bundesministerium für Finanzen')).toEqual({
      lead: 'Vorschau',
      rest: 'für das Bundesministerium für Finanzen, noch nicht veröffentlicht. Ab 16.12.2026 stehen hier alle Ministerien, nach dem Namen geordnet. Fehler bitte bis 14.12.2026 melden.',
    })
    // „für das …" holds for every name of the record.
    for (const row of r.ministries.rows) expect(row.name).toMatch(/^(Bundesministerium für |Bundeskanzleramt$|Büro der )/)
    expect(MINISTRIES_HINTS_UNTIL < MINISTRIES_ANNOUNCED_FOR).toBe(true)
  })

  it('shows a ministry, of the Vorlagen of several ministries, only those it had a part in', () => {
    // The filter matches on the record's full names: every name a shared Vorlage carries is a row's.
    const names = new Set(r.ministries.rows.map((row) => row.name))
    for (const s of r.ministries.shared) for (const m of s.ministries) expect(names.has(m)).toBe(true)

    const bmf = 'Bundesministerium für Finanzen'
    expect(sharedViews(r, bmf).map((v) => v.citation)).toEqual(['69 und Zu 69 d.B.', '129 d.B.', '473 d.B.'])
    expect(sharedHeadDe(r, bmf)).toBe('Von mehreren Ministerien: 3')
    // The Vorlagen left out name no ministry and stay whole: 3 and 9.
    expect(notInListDe(r, bmf)).toBe('Nicht in der Liste: 12 Regierungsvorlagen')

    const bmfwf = 'Bundesministerium für Frauen, Wissenschaft und Forschung'
    expect(sharedViews(r, bmfwf)).toEqual([])
    expect(notInListDe(r, bmfwf)).toBe('Nicht in der Liste: 9 Regierungsvorlagen')
    // Without a ministry, all of them, as the section shows once it is live.
    expect(sharedViews(r)).toHaveLength(4)
  })
})

describe('bedingungen page sentences', () => {
  const clone = (): typeof r => JSON.parse(JSON.stringify(r)) as typeof r

  it('names the period in the head and dates the count', () => {
    // „auch je Ministerium" only while the page shows that section.
    expect(bedingungenDescriptionDe(r, false)).toBe('Gab es eine Begutachtung, wie viel Zeit blieb Gesetzen ohne sie im Parlament, wie lang war die Begutachtungsfrist, kam die Regierungsvorlage vor ihrem Ende, sagt sie, was sie übernommen hat, und was wurde aus den Entwürfen: gezählt für die XXVIII. Gesetzgebungsperiode.')
    expect(bedingungenDescriptionDe(r, true)).toBe('Gab es eine Begutachtung, wie viel Zeit blieb Gesetzen ohne sie im Parlament, wie lang war die Begutachtungsfrist, kam die Regierungsvorlage vor ihrem Ende, sagt sie, was sie übernommen hat, und was wurde aus den Entwürfen: gezählt für die XXVIII. Gesetzgebungsperiode, auch je Ministerium.')
    expect(bedingungenDescriptionDe()).toBe(bedingungenDescriptionDe(r, MINISTRIES_SECTION_LIVE))
    expect(bedingungenLedeDe()).toBe('Wer zu einem Gesetzesentwurf Stellung nehmen will, bevor er ins Parlament kommt, braucht eine Begutachtung und Zeit dafür. Gab es keine, bleibt nur das Parlament selbst. Diese Seite zählt für die XXVIII. Gesetzgebungsperiode, wie es darum stand: gegen Maßstäbe amtlicher Stellen oder als schlichte Tatsache. Gezählt sind die Ministerialentwürfe, also die Gesetzesentwürfe der Ministerien, die das Parlament führt, und die Bundesgesetze der Periode; Verordnungsentwürfe und Entwürfe, die nur im RIS stehen, sind dafür nicht gezählt. Warum etwas so war und was eine Stellungnahme bewirkt hat, steht nicht in den Quellen.')
    expect(countedLineDe()).toBe('Gezählt ab dem 28.11.2026 aus den Listen des Parlaments und dem RIS; jeder Abschnitt nennt den Tag seiner Zählung.')
  })

  it('counts the laws by way as rows of one whole, in the site\'s words for each', () => {
    expect(lawsWholeDe()).toBe('205 Bundesgesetze der XXVIII. Gesetzgebungsperiode im Bundesgesetzblatt')
    expect(lawRouteMeters().map((x) => [x.label, x.figure, x.count, x.part, x.whole])).toEqual([
      ['mit Begutachtung', '47\u00a0%', '96', 96, 205],
      ['Ausschussbegutachtung', '4\u00a0%', '8', 8, 205],
      ['Budgetverfahren', '3\u00a0%', '7', 7, 205],
      ['ohne Begutachtung', '30\u00a0%', '62', 62, 205],
      ['nicht feststellbar', '16\u00a0%', '32', 32, 205],
    ])
    expect(sum(lawRouteMeters().map((x) => x.part))).toBe(r.laws.total)
    expect(Object.keys(LAW_ROUTE_DE)).toHaveLength(5)
  })

  it('draws the Frist as columns with both sides of the Regelfall named, the median on the axis and the spread at its ends', () => {
    expect(fristWholeDe()).toBe('165 Ministerialentwürfe der XXVIII. Gesetzgebungsperiode, nach der Frist in Wochen')
    const c = fristChart()
    expect(c.under).toEqual({ label: 'unter 6 Wochen', count: '122', figure: '74\u00a0%', part: 122 })
    expect(c.regelfall).toEqual({ label: '6 Wochen und mehr (Regelfall)', count: '43', figure: '26\u00a0%', part: 43 })
    expect([c.shortest, c.longest]).toEqual(['kürzeste Frist 3 Tage', 'längste 62 Tage'])
    expect(c.columns.map((x) => x.count)).toEqual(['7', '26', '28', '8', '36', '17', '37', '2', '4'])
    expect(c.edges).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'])
    expect(sum(c.columns.slice(6).map((x) => x.part))).toBe(c.regelfall.part)
    // 28 days stand on the edge „4"; the weeks run to the longest Frist, 62 days.
    expect(c.median.at).toBeCloseTo((100 * 4) / 9)
    const long = clone()
    long.frist.medianDays = 50
    expect(fristChart(long).median.at).toBeCloseTo((100 * 50) / 63)
  })

  it('marks the Regelfall in the words of its weeks, every row of the 165', () => {
    const rows = fristWeekMeters()
    expect(rows.map((x) => x.figure)).toEqual(['4', '16', '17', '5', '22', '10', '23', '1', '2'].map((p) => `${p}\u00a0%`))
    expect(rows.map((x) => x.count)).toEqual(['7', '26', '28', '8', '36', '17', '37', '2', '4'])
    expect(rows.at(-1)).toMatchObject({ label: '8 bis unter 9 Wochen (Regelfall)', part: 4, whole: 165 })
    expect(rows.slice(0, 6).map((x) => x.label)).toEqual(FRIST_WEEKS_DE.slice(0, 6))
    expect(rows.filter((x) => x.label.includes('Regelfall'))).toHaveLength(3)
  })

  it('rounds the percentages of each list by largest remainder, so they add up to 100, with the edges said', () => {
    const percents = (rows: { figure: string }[]) => rows.map((x) => Number.parseInt(x.figure, 10))
    for (const rows of [lawRouteMeters(), fristWeekMeters(), accountMeters()]) {
      expect(sum(percents(rows))).toBe(100)
    }
    const sign = `${String.fromCharCode(0xa0)}%`
    const edge = clone()
    edge.accounts.vorlagen = 201
    edge.accounts.classes = [1, 0, 0, 200, 0]
    expect(accountMeters(edge).map((x) => x.figure)).toEqual([`unter 1${sign}`, `0${sign}`, `0${sign}`, `über 99${sign}`])
  })

  it('says where the Frist starts, linking the drafts RIS lacks, and drops that sentence when it has all', () => {
    expect(fristStartDe()).toEqual({
      ris: 'Für 164 der 165 Entwürfe gibt es diesen Eintrag.',
      parliament: { drafts: [{ citation: '60/ME', path: '/bund/entwuerfe/XXVIII/60' }], rest: 'steht nicht im RIS; dort zählt der Tag, an dem der Entwurf im Parlament eingelangt ist.' },
    })
    const all = clone()
    all.frist.startFromParliament = []
    expect(fristStartDe(all).parliament).toBeNull()
  })

  it('holds the APA\'s one typed figure beside the cut counted here both ways', () => {
    expect(APA_FRIST_COUNT).toMatchObject({ publishedOn: '2026-11-27', regelfallPercent: 21 })
    expect(apaComparisonDe()).toBe('Die APA hat am 27.11.2026 für die 158 Entwürfe seit dem 03.03.2025 gemeldet, dass 21 % eine Frist von sechs Wochen oder mehr hatten. Vom Einlangen im Parlament gezählt, sind es hier 33 von 158 (20,9 %); vom Beginn laut RIS 39 von 158 (24,7 %).')
  })

  it('quotes the two yardsticks from one place', () => {
    expect(BEDINGUNGEN_MASSSTAB.frist.source).toBe('§ 9 Abs. 3 WFA-Grundsatz-Verordnung')
    expect(new URL(BEDINGUNGEN_MASSSTAB.frist.href).host).toBe('www.ris.bka.gv.at')
    expect(new URL(BEDINGUNGEN_MASSSTAB.uebernommen.href).host).toBe('www.parlament.gv.at')
    expect(entschliessungLeadDe()).toBe('Der Nationalrat hat die Mitglieder der Bundesregierung am 16.05.2017 ersucht,')
  })

  it('counts the Vorlagen before the end of the Frist with the remainder named', () => {
    expect(earlyWholeDe()).toEqual(['127 von 165 Ministerialentwürfen der XXVIII. Gesetzgebungsperiode mit Regierungsvorlage', '38 bisher ohne'])
    // One bar, both ends named (29.11.2026); the ink is the side the ministries' „nach Fristende" column shows.
    expect(earlySplit()).toEqual({
      after: { label: 'nach Fristende im Parlament', count: '118', figure: '93\u00a0%' },
      early: { label: 'vor Fristende im Parlament', count: '9', figure: '7\u00a0%' },
      part: 118,
      whole: 127,
    })
    // A tile of its own (01.12.2026): the count is the message; the note names the nine.
    expect(earlyStatementsTile()).toEqual({
      key: 'statements-after',
      value: '177',
      label: 'Stellungnahmen mit einem Datum nach der Einbringung der Regierungsvorlage',
      note: 'zu den 9 Entwürfen, deren Regierungsvorlage eingebracht wurde, bevor die Frist abgelaufen war',
    })
    const noStatements = clone()
    for (const i of noStatements.early.items) i.statements = { total: 0, after: 0 }
    expect(earlyStatementsTile(noStatements)).toBeUndefined()
    expect(earlySummaryDe()).toBe('Die 9 Entwürfe im Einzelnen')
    // Not „während die Begutachtung noch lief": three of the nine were tabled before their draft reached Parliament.
    expect(r.early.items.filter((i) => i.rvDate < i.arrivedAt).map((i) => i.citation)).toEqual(['33/ME', '92/ME', '116/ME'])
    const lastDay = clone()
    lastDay.early.items = [{ ...lastDay.early.items[0]!, rvDate: lastDay.early.items[0]!.deadline }]
    expect(earlySplit(lastDay).early.label).toBe('bis Fristende im Parlament')
    expect(earlySummaryDe(lastDay)).toBe('Der Entwurf im Einzelnen')
    expect(earlyStatementsTile(lastDay)!.note).toContain('zu dem Entwurf, dessen Regierungsvorlage eingebracht wurde, bevor die Frist abgelaufen war, oder an ihrem letzten Tag')
    // Grouped by ministry for the fold, the record's order kept within one.
    expect(earlyRowsByMinistry().map((e) => e.ministry)).toEqual([...r.early.items.map((i) => earlyRowView(i).ministry)].sort((a, b) => a.localeCompare(b, 'de')))
    expect(earlyRowView(r.early.items[0]!)).toEqual({
      key: 33,
      citation: '33/ME',
      title: 'Allgemeines bürgerliches Gesetzbuch, Arbeitsvertragsrechts-Anpassungsgesetz u.a., Änderung',
      path: '/bund/entwuerfe/XXVIII/33',
      ministry: 'Arbeit, Soziales, Gesundheit, Pflege und Konsumentenschutz',
      ministryName: 'Bundesministerium für Arbeit, Soziales, Gesundheit, Pflege und Konsumentenschutz',
      ministryCode: 'BMASGPK',
      fristEnd: '22.08.2025',
      rvDate: '09.07.2025',
      statements: 9,
    })
    // The column adds up to the tile.
    expect(earlyRowsByMinistry().every((e) => e.ministryCode)).toBe(true)
    expect(String(sum(earlyRowsByMinistry().map((e) => e.statements)))).toBe(earlyStatementsTile()!.value)
    // The start the count reckons from, RIS's for all nine (28.11.2026): 33/ME and 92/ME start a day after Einlangen in RIS.
    expect(r.early.items.map((i) => [i.citation, i.fristStart])).toEqual([
      ['33/ME', '2025-07-11'],
      ['45/ME', '2025-09-15'],
      ['46/ME', '2025-09-15'],
      ['92/ME', '2026-03-26'],
      ['115/ME', '2026-06-10'],
      ['116/ME', '2026-06-11'],
      ['117/ME', '2026-06-12'],
      ['162/ME', '2026-11-11'],
      ['164/ME', '2026-11-18'],
    ])
  })

  it('counts the accounts by class as rows of the 119, a 0 kept as its row', () => {
    expect(ACCOUNT_CLASS_DE).toHaveLength(r.accounts.classes.length)
    expect(accountsWholeDe()).toBe('119 Regierungsvorlagen der XXVIII. Gesetzgebungsperiode mit Ministerialentwurf, ihre Erläuterungen gelesen')
    const rows = accountMeters()
    expect(rows.map((x) => x.figure)).toEqual(['0', '10', '2', '88'].map((p) => `${p}\u00a0%`))
    expect(rows.map((x) => x.count)).toEqual(['0', '12', '2', '105'])
    // „nicht lesbar" is a row only where there is one; „sagt im Ganzen" stays at 0.
    expect(rows.map((x) => x.label)).not.toContain('nicht lesbar')
    expect(rows[0]).toMatchObject({ label: ACCOUNT_CLASS_DE[0], part: 0 })
    const unreadable = clone()
    unreadable.accounts.classes = [0, 12, 2, 104, 1]
    expect(accountMeters(unreadable).map((x) => x.label)).toEqual([...ACCOUNT_CLASS_DE])
    expect(accountScopeDe(unreadable)).not.toContain('lesbar')
    expect(rows[0]).toMatchObject({ part: 0, whole: 119 })
    // An empty whole has no percentage: the row shows the count alone.
    const empty = clone()
    empty.accounts.vorlagen = 0
    empty.accounts.classes = [0, 0, 0, 0, 0]
    expect(accountMeters(empty)[0]).toMatchObject({ figure: '–', part: 0, whole: 0 })
    expect(accountMeters(empty)[0]).not.toHaveProperty('count')
    expect(rows[1]!.note).toBe('2 davon nennen eine Anregung und wer sie gemacht hat, ohne die Begutachtung zu nennen.')
    expect(rows[3]!.note).toBe('5 davon wurden eingebracht, bevor das Parlament eine Stellungnahme zum Entwurf verzeichnete.')
    expect(rows.filter((x) => x.note)).toHaveLength(2)
    const none = clone()
    none.accounts.singleWithoutNaming = 0
    none.accounts.beforeStatements = []
    expect(accountMeters(none).filter((x) => x.note)).toHaveLength(0)
    expect(accountScopeDe()).toBe('4 der 119 Vorlagen gehen auf Entwürfe einer früheren Gesetzgebungsperiode zurück. Alle 119 waren lesbar. 36 weitere Regierungsvorlagen sind mit keinem Ministerialentwurf verknüpft und nicht gezählt.')
    expect(examplesSummaryDe()).toBe('Die 14 Stellen im Wortlaut')
  })

  it('links each passage to the page of its first draft and its Erläuterungen', () => {
    const v = accountExampleView(r.accounts.examples[0]!)
    expect(v).toMatchObject({ citation: '80 d.B.', path: '/bund/entwuerfe/XXVIII/2', ministries: [{ code: 'BMJ', name: 'Bundesministerium für Justiz' }], note: 'sagt es bei einzelnen Bestimmungen', sourceLabel: 'Erläuterungen zu 80 d.B.' })
    const notes = Object.fromEntries(r.accounts.examples.map((e) => [e.citation, accountExampleView(e).note]))
    expect(notes['129 d.B.']).toBe('zu 12 Entwürfen ·\u00a0sagt es bei einzelnen Bestimmungen')
    expect(notes['294 d.B.']).toBe('sagt es bei einzelnen Bestimmungen ·\u00a0nennt die Begutachtung nicht')
    expect(r.accounts.examples.map((e) => accountExampleView(e).path).every(Boolean)).toBe(true)
    expect(r.accounts.examples.filter((e) => !e.begutachtungNamed).map((e) => e.citation)).toEqual(['294 d.B.', '621 d.B.'])
    expect(draftRefOf('209/ME XXVII')).toEqual({ citation: '209/ME XXVII', gp: 'XXVII', inr: 209, path: '/bund/entwuerfe/XXVII/209' })
    expect(draftRefOf('69 d.B.')).toBeNull()
  })

  it('cuts the ministries by the day the government took office, and says so only for that day', () => {
    expect(r.sinceCut.since).toBe(GOVERNMENT_CUT)
    expect(r.ministries.since).toBe(GOVERNMENT_CUT)
    expect(ministriesIntroDe()).toBe('Die beiden Listen zählen die 158 Ministerialentwürfe, die seit dem 03.03.2025 im Parlament eingelangt sind, dem Tag, an dem die Bundesregierung ihr Amt angetreten hat; 7 frühere der Periode stehen nicht darin. Sie sind nach dem Namen geordnet und keine Ranglisten. Eine Zeile führt zu allen Gesetzesentwürfen des Ministeriums in der Periode, auch zu früheren und zu denen, die nur im RIS stehen.')
    const other = clone()
    other.sinceCut.since = '2025-06-01'
    expect(ministriesIntroDe(other)).not.toContain('Bundesregierung')
  })

  it('writes a length in days as weeks with one decimal, rounded half up', () => {
    expect([40, 42, 28, 24.5, 11.5, 33.5, 41].map(weeksDe)).toEqual(['5,7', '6,0', '4,0', '3,5', '1,6', '4,8', '5,9'])
  })

  it('states the period\'s median in weeks, whole weeks without a decimal, the days in brackets', () => {
    expect(fristChart().median.text).toBe('Median 4 Wochen (28 Tage)')
    const odd = clone()
    odd.frist.medianDays = 26
    expect(fristChart(odd).median.text).toBe('Median 3,7 Wochen (26 Tage)')
    odd.frist.medianDays = 7
    expect(fristChart(odd).median.text).toBe('Median 1 Woche (7 Tage)')
  })

  it('names each ministry of the record short, without „Bundesministerium für" or the Büro\'s prefix', () => {
    expect(r.ministries.rows.map((row) => ministryShortDe(row.name))).toEqual([
      'Bundeskanzleramt',
      'Arbeit, Soziales, Gesundheit, Pflege und Konsumentenschutz',
      'Bildung',
      'Finanzen',
      'Frauen, Wissenschaft und Forschung',
      'Inneres',
      'Innovation, Mobilität und Infrastruktur',
      'Justiz',
      'Land- und Forstwirtschaft, Klima- und Umweltschutz, Regionen und Wasserwirtschaft',
      'Landesverteidigung',
      'Wirtschaft, Energie und Tourismus',
      'Wohnen, Kunst, Kultur, Medien und Sport',
      'Europa, Integration und Familie',
    ])
    expect(ministryShortDe('Büro des Bundesministers für Europa, Integration und Familie')).toBe('Europa, Integration und Familie')
    expect(ministryShortDe('Bundesministerium für')).toBe('Bundesministerium für')
  })

  it('orders the ministry rows by the displayed name in German collation, never by a figure', () => {
    const rows = ministryRowsByShortName()
    expect(rows.map((m) => m.code)).toEqual(['BMASGPK', 'BMB', 'BKA', 'BMEIF', 'BMF', 'BMFWF', 'BMI', 'BMIMI', 'BMJ', 'BMLUK', 'BMLV', 'BMWET', 'BMWKMS'])
    expect(rows.map((m) => m.name)).toEqual([...rows.map((m) => m.name)].sort((a, b) => a.localeCompare(b, 'de')))
    expect(rows[0]!.query).toEqual({ norm: 'gesetz', begutachtung: 'mit', gp: 'XXVIII', ministry: 'BMASGPK' })
  })

  it.each([
    ['BKA', '5,7'], ['BMASGPK', '3,0'], ['BMB', '4,0'], ['BMF', '3,5'], ['BMFWF', '1,6'], ['BMI', '4,0'], ['BMIMI', '2,6'],
    ['BMJ', '3,1'], ['BMLUK', '6,0'], ['BMLV', '4,8'], ['BMWET', '4,1'], ['BMWKMS', '4,0'], ['BMEIF', '4,0'],
  ] as const)('%s: median of the Frist %s weeks', (code, median) => {
    expect(ministryRowView(r.ministries.rows.find((x) => x.code === code)!).median.text).toBe(`${median} Wochen`)
  })

  describe('a ministry\'s row: the median, the week classes as counts, two Vorlage shares', () => {
    const source = (code: string) => r.ministries.rows.find((x) => x.code === code)!
    const row = (code: string) => ministryRowView(source(code))
    const sign = `${String.fromCharCode(0xa0)}%`
    const weekLabels = [...FRIST_WEEKS_DE.slice(0, -1), `${FRIST_WEEKS_DE.at(-1)} (Regelfall)`]
    const weeks = (counts: number[], whole: number) => counts.map((n, i) => ({ label: weekLabels[i], tick: FRIST_WEEKS_SHORT_DE[i]!, part: n, whole, count: String(n) }))

    it('Soziales: the median at half the Regelfall, two shares, seven classes', () => {
      expect(row('BMASGPK')).toMatchObject({
        name: 'Arbeit, Soziales, Gesundheit, Pflege und Konsumentenschutz',
        drafts: '27 Ministerialentwürfe',
        median: { text: '3,0 Wochen', days: 21, part: 21, whole: 42 },
        // The side after the Frist: 24 with a Vorlage, 5 of them early.
        afterFrist: { count: '19 von 24', percent: `79${sign}`, part: 19, whole: 24 },
        says: { count: '0 von 20', percent: `0${sign}`, part: 0, whole: 20 },
        query: { norm: 'gesetz', begutachtung: 'mit', gp: 'XXVIII', ministry: 'BMASGPK' },
      })
      expect(row('BMASGPK').weeks).toEqual(weeks([2, 7, 4, 2, 2, 2, 8], 27))
    })

    it('Inneres: each share rounded on its own', () => {
      expect(row('BMI')).toMatchObject({
        drafts: '3 Ministerialentwürfe',
        median: { text: '4,0 Wochen', days: 28, part: 28, whole: 42 },
        afterFrist: { count: '3 von 3', percent: `100${sign}` },
        says: { count: '1 von 3', percent: `33${sign}` },
      })
      expect(row('BMI').weeks).toEqual(weeks([0, 0, 1, 0, 1, 0, 1], 3))
    })

    it('says in words where a share has nothing to count, never a dash that needs a legend', () => {
      expect(MINISTRY_NOTHING_DE.says).toBe('keine eigene Vorlage')
      expect(MINISTRY_NOTHING_DE.afterFrist).toBe('bisher keine Vorlage')
    })

    it('Landesverteidigung: a base of 0 is null, no figure and no bar', () => {
      expect(row('BMLV')).toMatchObject({
        drafts: '2 Ministerialentwürfe',
        median: { text: '4,8 Wochen', part: source('BMLV').medianDays, whole: 42 },
        afterFrist: { count: '2 von 2', percent: `100${sign}`, part: 2, whole: 2 },
        says: null,
      })
      expect(row('BMLV').weeks).toEqual(weeks([0, 0, 0, 0, 1, 1, 0], 2))
    })

    it('caps the median\'s bar at the Regelfall, and writes one draft in the singular', () => {
      const long = { ...source('BMLUK'), medianDays: 62, drafts: 1 }
      expect(ministryRowView(long).median).toEqual({ text: '8,9 Wochen', days: 62, part: 42, whole: 42 })
      expect(ministryRowView(long).drafts).toBe('1 Ministerialentwurf')
      expect(row('BMLUK').median).toMatchObject({ text: '6,0 Wochen', part: 42, whole: 42 })
    })
  })

  it('lists the shared Vorlagen and those left out, with the reason in words', () => {
    expect(notInListDe()).toBe('Nicht in der Liste: 13 Regierungsvorlagen')
    expect(sharedHeadDe()).toBe('Von mehreren Ministerien: 4')
    // The citation leads where it leads among the passages, to the first linked draft; the ministries by their displayed name, each with the code the drafts list writes (06.12.2026).
    expect(sharedItemView(r.ministries.shared[0]!)).toMatchObject({
      path: '/bund/entwuerfe/XXVIII/15',
      classLabel: 'sagt dazu nichts',
      ministries: [
        { code: 'BMASGPK', name: 'Bundesministerium für Arbeit, Soziales, Gesundheit, Pflege und Konsumentenschutz' },
        { code: 'BMF', name: 'Bundesministerium für Finanzen' },
      ],
    })
    expect(sharedViews().find((v) => v.citation === '129 d.B.')!.ministries.map((m) => m.code)).toEqual(['BMASGPK', 'BMB', 'BKA', 'BMEIF', 'BMF', 'BMI', 'BMIMI', 'BMJ', 'BMLV', 'BMWET', 'BMWKMS'])
    expect(sharedItemView({ ...r.ministries.shared[0]!, drafts: [] }).path).toBe('/bund/vorlagen/XXVIII/69')
    // 129 d.B. stands among the passages too: one citation, one address.
    const passage = r.accounts.examples.map((e) => accountExampleView(e)).find((e) => e.citation === '129 d.B.')!
    expect(sharedViews().find((v) => v.citation === '129 d.B.')!.path).toBe(passage.path)
    expect(sharedViews().map((v) => v.citation)).toEqual(['69 und Zu 69 d.B.', '129 d.B.', '473 d.B.', '740 d.B.'])
    // By number, whatever order the record holds them in.
    expect(leftOutViews().map((v) => v.citation)).toEqual(['80 d.B.', '89 d.B.', '90 d.B.', '127 d.B.', '186 d.B.', '255 d.B.', '300 d.B.', '308 d.B.', '367 d.B.'])
    expect(leftOutHeadDe()).toBe('Mit einem Entwurf vor dem 03.03.2025 oder aus einer früheren Periode: 9')
    expect(leftOutItemView(r.ministries.leftOut[0]!)).toEqual({ citation: '255 d.B.', reason: 'Entwurf aus einer früheren Gesetzgebungsperiode', drafts: [{ citation: '209/ME XXVII', path: '/bund/entwuerfe/XXVII/209' }] })
    expect(leftOutItemView(r.ministries.leftOut[2]!).reason).toBe('Entwurf vor dem 03.03.2025')
  })

  it('compares the two starts in the method text', () => {
    expect(startComparedDe()).toBe('Bei 141 von 164 Entwürfen nennen RIS und Parlament denselben Tag. Bei 21 liegt der Beginn im RIS früher, bei 2 später: Das Parlament verzeichnet den Tag, an dem ein Entwurf dort einlangt. Vom Einlangen gezählt, hätten 36 statt 43 Entwürfe sechs Wochen oder mehr.')
  })

  it('names each draft whose end differs between the sources, and falls away when none does', () => {
    expect(r.frist.endDiffers.map((d) => d.citation)).toEqual(['56/ME'])
    expect(endDiffersDe()).toEqual(['Bei 56/ME nennt das RIS ein anderes Ende (10.11.2025) als das Parlament (10.10.2025); gezählt ist das Ende laut Parlament.'])
    const none = clone()
    none.frist.endDiffers = []
    expect(endDiffersDe(none)).toEqual([])
  })

  it('says what the hand reading covered', () => {
    expect(readingDe()).toBe('Eine Suche nach Wörtern wie „Begutachtung“, „Stellungnahme“ und „Anregung“ hat 165 Stellen in 45 Regierungsvorlagen gefunden. Jede wurde gelesen und mit den Erläuterungen des Entwurfs verglichen (136 Dokumente): Eine Stelle zählt, wenn sie im Entwurf noch nicht stand, denn der Entwurf kann über seine Begutachtung nichts berichten. In 11 der Vorlagen, die dazu nichts sagen, wurde jeder neue Satz gelesen (934 Sätze), in allen jeder neue Satz, der vom Übernehmen spricht oder eine Stelle nennt, die Stellungnahmen abgibt (297). Das hat 1 Vorlage in eine andere Zeile gebracht.')
  })
})

describe('who read and who checked', () => {
  it('says a person checked the classes with a passage, and the others only in samples', () => {
    expect(readAndCheckedDe()).toBe('Gelesen hat ein KI-Assistent. Die Einordnung der 14 Regierungsvorlagen, zu denen hier eine Stelle im Wortlaut steht, hat ein Mensch geprüft, die der 105 Regierungsvorlagen, die dazu nichts sagen, nur in Stichproben.')
    expect(BEDINGUNGEN.accounts.examples).toHaveLength(BEDINGUNGEN.accounts.classes.slice(0, 3).reduce((a, b) => a + b, 0))
  })
})

/*
 * THE LAWS ONE BY ONE (05.12.2026): the time in Parliament of the laws
 * „ohne Begutachtung" and the Antrag laws by their movers' Klubs, from the
 * per-law file of the lists of 28.11.2026 (`scripts/lib/lawFigures.ts`).
 */
describe('the laws one by one, GP XXVIII', () => {
  const g = BEDINGUNGEN_GESETZE
  const t = g.parliamentTime
  const m = g.movers

  it('is of the record\'s period and day, in a file of its own', () => {
    expect([g.gp, g.readOn]).toEqual([r.gp, r.laws.readOn])
    // Not in the record a Regierungsvorlage's page imports (06.12.2026).
    expect(Object.keys(r)).not.toContain('parliamentTime')
    expect(Object.keys(r)).not.toContain('movers')
  })
  const groupLaws = () => [...m.groups.flatMap((g) => g.laws), ...m.unnamed, ...m.ausschussantrag, ...m.bundesratsantrag]

  it('counts every law „ohne Begutachtung", with a length or as unread with its reason', () => {
    expect(t.laws).toBe(r.laws.none)
    expect(t.rows.length + t.unread.length).toBe(r.laws.none)
    expect(new Set([...t.rows, ...t.unread].map((x) => x.nummer)).size).toBe(r.laws.none)
    expect({ rows: t.rows.length, unread: t.unread.length, weeks: t.weeks, medianDays: t.medianDays, minDays: t.minDays, maxDays: t.maxDays })
      .toEqual({ rows: 62, unread: 0, weeks: [4, 7, 4, 30, 3, 1, 3, 0, 2, 1, 3, 1, 0, 2, 0, 0, 0, 0, 1], medianDays: 23, minDays: 2, maxDays: 127 })
    // RIS's day stands for both sources: where both name one, they agree on every law of the period.
    expect(t.decision).toEqual({ both: 203, same: 203 })
  })

  it('takes each length from the two days, and bins it in whole weeks, one per week up to the longest', () => {
    for (const row of t.rows) {
      expect(row.days).toBe(spanInDays(row.arrivedOn, row.decidedOn))
      expect(row.days).toBeGreaterThan(0)
    }
    expect(sum(t.weeks)).toBe(t.rows.length)
    expect(t.weeks).toHaveLength(Math.floor(t.maxDays / 7) + 1)
    expect(t.weeks.at(-1)).toBeGreaterThan(0)
    const days = t.rows.map((x) => x.days).sort((a, b) => a - b)
    const weeks = Array.from({ length: t.weeks.length }, () => 0)
    for (const d of days) weeks[Math.floor(d / 7)]!++
    expect(weeks).toEqual(t.weeks)
    // The median of an even count is the mean of the two middle days, as `median()` takes it.
    const mid = Math.floor(days.length / 2)
    const median = days.length % 2 ? days[mid]! : (days[mid - 1]! + days[mid]!) / 2
    expect([days[0], days.at(-1), median]).toEqual([t.minDays, t.maxDays, t.medianDays])
  })

  it('puts every Antrag law in exactly one group, and the sums add up', () => {
    expect(m.antragLaws).toBe(67)
    expect(sum(m.groups.map((g) => g.laws.length)) + m.unnamed.length).toBe(m.antragLaws)
    for (const g of m.groups) for (const l of g.laws) expect(l.route).toBe('antrag')
    const all = groupLaws()
    expect(new Set(all.map((l) => l.nummer)).size).toBe(all.length)
    expect(m.groups.map((g) => [g.klubs.join(', '), g.laws.length])).toEqual([
      ['FPÖ, GRÜNE, NEOS, ÖVP, SPÖ', 6],
      ['FPÖ, NEOS, ÖVP, SPÖ', 1],
      ['GRÜNE', 1],
      ['GRÜNE, NEOS, ÖVP, SPÖ', 2],
      ['GRÜNE, ÖVP', 5],
      ['GRÜNE, ÖVP, SPÖ', 1],
      ['NEOS, ÖVP, SPÖ', 51],
    ])
    expect([m.unnamed.length, m.ausschussantrag.length, m.bundesratsantrag.length]).toEqual([0, 15, 0])
  })

  it('sorts each group\'s Klubs in German collation, every one a Klub the vote records name', () => {
    for (const g of m.groups) {
      expect(g.klubs).toEqual([...g.klubs].sort((a, b) => a.localeCompare(b, 'de')))
      expect(new Set(g.klubs).size).toBe(g.klubs.length)
      for (const k of g.klubs) expect(KLUB_NAMES.has(k)).toBe(true)
    }
  })

  it('orders the groups by their name, never by size or outcome', () => {
    const names = m.groups.map((g) => g.klubs.join(', '))
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'de')))
    expect(new Set(names).size).toBe(names.length)
  })

  it('keeps each law\'s class as section 1 counts it', () => {
    const all = groupLaws()
    for (const l of all) {
      expect(Object.keys(LAW_ROUTE_DE)).toContain(l.kind)
      expect(l.reason === undefined).toBe(l.kind !== 'unknown')
    }
    // Every law „ohne Begutachtung" from an Antrag or a committee's motion has its length.
    const noneHere = all.filter((l) => l.kind === 'none').map((l) => l.nummer)
    const timed = new Set([...t.rows, ...t.unread].map((x) => x.nummer))
    for (const n of noneHere) expect(timed.has(n)).toBe(true)
  })
})

/*
 * THE SWITCH OF THE KLUBS' FIGURE IS SET ON PURPOSE (05.12.2026), as the
 * ministries' (above): before it is `true`, every Klub has had its rows for
 * the time the mail names, and a reported error is corrected in the record.
 */
describe('the figure by Klub', () => {
  it('is held back until the Klubs have had their rows', () => {
    expect(KLUBS_SECTION_LIVE).toBe(false)
    expect(KLUBS_HINTS_UNTIL).toBeNull()
    expect(KLUBS_ANNOUNCED_FOR).toBeNull()
  })

  it('takes the clause „auch nach Klubs" with it, on the page and on /daten', () => {
    expect(alsoByKlubDe(true)).toBe(', auch nach Klubs')
    expect(alsoByKlubDe(false)).toBe('')
    expect(bedingungenDescriptionDe(r, true, true)).toBe('Gab es eine Begutachtung, wie viel Zeit blieb Gesetzen ohne sie im Parlament, wie lang war die Begutachtungsfrist, kam die Regierungsvorlage vor ihrem Ende, sagt sie, was sie übernommen hat, und was wurde aus den Entwürfen: gezählt für die XXVIII. Gesetzgebungsperiode, auch je Ministerium, auch nach Klubs.')
    expect(bedingungenDescriptionDe()).toBe(bedingungenDescriptionDe(r, MINISTRIES_SECTION_LIVE, KLUBS_SECTION_LIVE))
    const zahlen = DATEN_PAGES.find((p) => p.path === '/zahlen')!
    expect(zahlen.answers.includes('nach Klubs')).toBe(KLUBS_SECTION_LIVE)
  })

  it('gives every Klub of the record one key, none that its name gives away, none a ministry\'s', () => {
    const klubs = [...new Set(BEDINGUNGEN_GESETZE.movers.groups.flatMap((g) => g.klubs))].sort()
    expect(Object.values(KLUB_PREVIEW_KEYS).sort()).toEqual(klubs)
    const keys = Object.keys(KLUB_PREVIEW_KEYS)
    expect(keys).toHaveLength(klubs.length)
    for (const key of keys) {
      expect(key).toMatch(/^[a-z0-9]{8}$/)
      expect(klubs.map((k) => k.toLowerCase())).not.toContain(key)
    }
    // One parameter, `vorschau`, carries both kinds of key: they never meet.
    for (const key of keys) expect(Object.prototype.hasOwnProperty.call(MINISTRY_PREVIEW_KEYS, key)).toBe(false)
    for (const key of Object.keys(MINISTRY_PREVIEW_KEYS)) expect(previewKlubOf(key, false)).toBeNull()
    for (const key of keys) expect(previewMinistryOf(key, false)).toBeNull()
  })

  it('reads a key only while the figure is held back, and nothing else as a key', () => {
    expect(previewKlubOf('g9ep4r4o', false)).toBe('ÖVP')
    expect(previewKlubOf('g9ep4r4o', true)).toBeNull()
    for (const value of ['övp', 'ÖVP', '', 'constructor', 'toString', ['g9ep4r4o'], undefined, null, 1]) {
      expect(previewKlubOf(value, false)).toBeNull()
    }
  })

  it('says above a preview whose rows it is, and the two days only once both are set', () => {
    expect(previewKlubNoteDe('ÖVP')).toEqual({ lead: 'Vorschau', rest: 'für die Zeilen mit ÖVP, noch nicht veröffentlicht.' })
    expect(previewKlubNoteDe('ÖVP', '2027-01-20', null).rest).toBe('für die Zeilen mit ÖVP, noch nicht veröffentlicht.')
    expect(previewKlubNoteDe('ÖVP', '2027-01-20', '2027-01-18')).toEqual({
      lead: 'Vorschau',
      rest: 'für die Zeilen mit ÖVP, noch nicht veröffentlicht. Ab 20.01.2027 stehen hier alle Klubs, nach dem Namen geordnet. Fehler bitte bis 18.01.2027 melden.',
    })
  })

  it('shows a Klub, in its preview, the groups it is in and the rows that name no Klub', () => {
    expect(moverRows(undefined, 'FPÖ').map((x) => x.key)).toEqual(['FPÖ, GRÜNE, NEOS, ÖVP, SPÖ', 'FPÖ, NEOS, ÖVP, SPÖ', 'ausschussantrag'])
    expect(moverRows().map((x) => x.key)).toHaveLength(BEDINGUNGEN_GESETZE.movers.groups.length + 1)
  })

  it('names in the legend only the classes of the rows shown', () => {
    expect(moverClassesIn(moverRows())).toEqual(['consulted', 'committee', 'none', 'unknown'])
    // GRÜNE alone: one law, so its preview's legend names that law's class and no other.
    const only = moverRows(undefined, 'GRÜNE').filter((x) => x.key === 'GRÜNE')
    expect(moverClassesIn(only)).toHaveLength(1)
    expect(moverClassesIn([])).toEqual([])
  })
})

describe('the sentences of the laws one by one', () => {
  const clone = (): typeof BEDINGUNGEN_GESETZE => JSON.parse(JSON.stringify(BEDINGUNGEN_GESETZE)) as typeof BEDINGUNGEN_GESETZE

  it('quotes GRECO\'s recommendation with its lead, from one place', () => {
    expect(grecoLeadDe()).toBe('GRECO, die Staatengruppe des Europarats gegen Korruption, hat Österreich 2016 empfohlen,')
    expect(GRECO_YARDSTICK).toEqual({
      text: BEDINGUNGEN_MASSSTAB.greco.text,
      source: 'GRECO, Vierte Evaluierungsrunde, Empfehlung i',
      href: BEDINGUNGEN_MASSSTAB.greco.href,
      lead: grecoLeadDe(),
    })
    expect(GRECO_YARDSTICK.text).toMatch(/^durch angemessene, vorhersehbare und zuverlässige Vorschriften sicherzustellen, dass sowohl Regierungsvorlagen als auch Gesetzesentwürfe von Abgeordneten /)
  })

  it('names the time figure\'s whole and draws it as week columns, one per week and none open', () => {
    expect(PARLIAMENT_TIME_DE.heading).toBe('Wie viel Zeit blieb im Parlament?')
    expect(parliamentTimeWholeDe()).toBe('62 Gesetze ohne Begutachtung der XXVIII. Gesetzgebungsperiode')
    const c = parliamentTimeChart()
    expect(c.columns.map((x) => [x.label, x.count])).toEqual([
      ['unter 1 Woche', '4'],
      ['1 bis unter 2 Wochen', '7'],
      ['2 bis unter 3 Wochen', '4'],
      ['3 bis unter 4 Wochen', '30'],
      ['4 bis unter 5 Wochen', '3'],
      ['5 bis unter 6 Wochen', '1'],
      ['6 bis unter 7 Wochen', '3'],
      ['7 bis unter 8 Wochen', '0'],
      ['8 bis unter 9 Wochen', '2'],
      ['9 bis unter 10 Wochen', '1'],
      ['10 bis unter 11 Wochen', '3'],
      ['11 bis unter 12 Wochen', '1'],
      ['12 bis unter 13 Wochen', '0'],
      ['13 bis unter 14 Wochen', '2'],
      ['14 bis unter 15 Wochen', '0'],
      ['15 bis unter 16 Wochen', '0'],
      ['16 bis unter 17 Wochen', '0'],
      ['17 bis unter 18 Wochen', '0'],
      ['18 bis unter 19 Wochen', '1'],
    ])
    expect(c.columns.map((x) => x.figure)).toContain('48\u00a0%')
    expect(c.edges).toEqual(Array.from({ length: 20 }, (_, i) => String(i)))
    expect(c.median.text).toBe('Median 3,3 Wochen (23 Tage)')
    expect(c.median.at).toBeCloseTo((100 * 23) / (7 * 19))
    expect([c.shortest, c.longest]).toEqual(['kürzeste Zeit 2 Tage', 'längste 127 Tage'])
    // The chart's order: by the days, two laws of 2 days by their Kundmachung (2024 before 2025).
    const timeRows = parliamentTimeRowViews()
    expect(timeRows[0]).toEqual({ nummer: 'BGBl. I Nr. 156/2024', title: 'Änderung des Bundesbezügegesetzes', item: { kind: 'ausschussantrag', gp: 'XXVIII', inr: 14, citation: '14 d.B.' }, arrived: '09.12.2024', decided: '11.12.2024', days: 2 })
    expect(timeRows.slice(0, 2).map((t) => t.nummer)).toEqual(['BGBl. I Nr. 156/2024', 'BGBl. I Nr. 29/2025'])
    expect(timeRows.at(-1)!.days).toBe(127)
    for (const [a, b] of timeRows.slice(1).map((t, i) => [timeRows[i]!, t] as const)) expect(a.days).toBeLessThanOrEqual(b.days)
    expect(parliamentDecisionComparedDe()).toBe('Beide nennen ihn bei 203 der 205 Bundesgesetze der Periode, bei allen denselben Tag.')
    // The time starts at a committee's report for its own motion, and the reading says so.
    expect(PARLIAMENT_TIME_DE.reading).toContain('vom Einlangen der Regierungsvorlage oder des Antrags im Parlament, beim Antrag eines Ausschusses von seinem Bericht, bis zum Beschluss im Nationalrat.')
    expect(lawsInDetailDe(62)).toBe('Die 62 Gesetze im Einzelnen')
    expect(lawsInDetailDe(1)).toBe('Das Gesetz im Einzelnen')
  })

  it('says a law without a length as a gap, never as a zero', () => {
    expect(parliamentTimeGapsDe()).toEqual([])
    const x = clone()
    const [a, b] = x.parliamentTime.rows
    x.parliamentTime.rows = x.parliamentTime.rows.slice(2)
    x.parliamentTime.unread = [
      { ...a!, reason: 'dates-differ', arrivedOn: a!.arrivedOn, ris: '2024-11-20', parlament: '2024-11-21' },
      { ...b!, reason: 'no-arrival', arrivedOn: null, ris: b!.decidedOn, parlament: null },
    ]
    const [c, d] = x.parliamentTime.rows
    x.parliamentTime.rows = x.parliamentTime.rows.slice(2)
    x.parliamentTime.unread.push({ ...c!, reason: 'no-decision', arrivedOn: c!.arrivedOn, ris: null, parlament: null }, { ...d!, reason: 'no-decision', arrivedOn: d!.arrivedOn, ris: null, parlament: null })
    // A record that names no day proves no absence at the source: „Nicht lesbar", never „Nicht veröffentlicht".
    expect(parliamentTimeGapsDe(x)).toEqual([
      'Nicht lesbar: Für 1 der 62 Gesetze nennen RIS und Parlament verschiedene Tage für den Beschluss im Nationalrat; es ist nicht gezählt.',
      'Nicht lesbar: Für 1 der 62 Gesetze fand der Monitor keinen Tag des Einlangens im Parlament; es ist nicht gezählt.',
      'Nicht lesbar: Für 2 der 62 Gesetze fand der Monitor weder im RIS noch beim Parlament den Tag des Beschlusses im Nationalrat; sie sind nicht gezählt.',
    ])
  })

  it('claims no agreement of RIS and Parliament where no law has a day in both', () => {
    const x = clone()
    x.parliamentTime.decision = { both: 0, same: 0 }
    expect(parliamentDecisionComparedDe(x)).toBe('Bei keinem der 205 Bundesgesetze der Periode nennen ihn beide.')
    x.parliamentTime.decision = { both: 203, same: 201 }
    expect(parliamentDecisionComparedDe(x)).toBe('Beide nennen ihn bei 203 der 205 Bundesgesetze der Periode, bei 201 davon denselben Tag.')
  })

  it('says how many lengths end on Parliament\'s day, and nothing where none does', () => {
    expect(BEDINGUNGEN_GESETZE.parliamentTime.rows.filter((x) => x.decidedFrom === 'parlament')).toHaveLength(0)
    expect(parliamentDecisionFallbackDe()).toBeNull()
    const x = clone()
    x.parliamentTime.rows[0]!.decidedFrom = 'parlament'
    x.parliamentTime.rows[1]!.decidedFrom = 'parlament'
    expect(parliamentDecisionFallbackDe(x)).toBe('Das ist bei 2 der 62 gezählten Gesetze so.')
  })

  it('shows the row of a committee\'s motions only where there are any', () => {
    const x = clone()
    x.movers.ausschussantrag = []
    expect(moverRows(x).map((row) => row.key)).not.toContain('ausschussantrag')
    expect(moverRows(x)).toHaveLength(x.movers.groups.length)
  })

  it('names a group by its Klubs and shows its share „mit Begutachtung oder Ausschussbegutachtung" with the rest by class', () => {
    expect([klubsDe(['GRÜNE']), klubsDe(['GRÜNE', 'ÖVP']), klubsDe(['NEOS', 'ÖVP', 'SPÖ'])]).toEqual(['GRÜNE', 'GRÜNE und ÖVP', 'NEOS, ÖVP und SPÖ'])
    expect(MOVERS_DE.heading).toBe('Anträge im Nationalrat, nach Klubs')
    // Not „mit Begutachtung": section 1 names a draft's Begutachtung alone so.
    expect(MOVERS_DE.share).toBe('mit Begutachtung oder Ausschussbegutachtung')
    expect(MOVERS_DE.share).not.toBe(LAW_ROUTE_DE.consulted)
    expect(moversWholeDe()).toBe('82 Gesetze der XXVIII. Gesetzgebungsperiode aus einem Antrag: 67 von Abgeordneten, 15 eines Ausschusses')
    expect(moversWholeDe(moverRows())).toBe(moversWholeDe())
    const rows = moverRows()
    const big = rows.find((x) => x.key === 'NEOS, ÖVP, SPÖ')!
    expect({ name: big.name, laws: big.laws, share: big.share, within: big.within, rest: big.rest }).toEqual({
      name: 'NEOS, ÖVP und SPÖ',
      laws: '51 Gesetze',
      share: { count: '9 von 51', percent: '18\u00a0%', part: 9, whole: 51 },
      within: '6 mit Begutachtung, 3 Ausschussbegutachtung',
      rest: '31 ohne Begutachtung, 11 nicht feststellbar',
    })
    // The bar's five parts make the row's whole.
    for (const row of rows) expect(row.consulted + row.committee + row.exempt + row.none + row.unknown).toBe(row.items.length)
    const committee = rows.at(-1)!
    expect([committee.key, committee.name, committee.reason, committee.klubs, committee.laws, committee.rest]).toEqual([
      'ausschussantrag',
      'Antrag eines Ausschusses',
      'Ein Ausschuss stellt den Antrag als Ganzes; das Parlament verzeichnet dafür keine Klubs.',
      [],
      '15 Gesetze',
      '3 ohne Begutachtung, 12 nicht feststellbar',
    ])
    expect(big.items[0]).toEqual({ nummer: 'BGBl. I Nr. 6/2025', title: expect.any(String), item: { kind: 'antrag', gp: 'XXVIII', inr: 72, citation: '72/A' }, classLabel: 'mit Begutachtung' })
    expect(committee.items[0]!.item).toEqual({ kind: 'ausschussantrag', gp: 'XXVIII', inr: 14, citation: '14 d.B.' })
  })

  /* 06.12.2026: the caption counted every row of the record above a Klub's preview, which shows some of them. */
  it('counts in the caption the rows the table shows', () => {
    expect(moversWholeDe(moverRows(undefined, 'ÖVP'))).toBe('81 Gesetze der XXVIII. Gesetzgebungsperiode aus einem Antrag: 66 von Abgeordneten, 15 eines Ausschusses')
    expect(moversWholeDe(moverRows(undefined, 'GRÜNE'))).toBe('30 Gesetze der XXVIII. Gesetzgebungsperiode aus einem Antrag: 15 von Abgeordneten, 15 eines Ausschusses')
    // A law in no row is said by its gap sentence, not counted above the table.
    const x = clone()
    x.movers.unnamed = [x.movers.groups[0]!.laws.pop()!]
    expect(moversWholeDe(undefined, x)).toBe('81 Gesetze der XXVIII. Gesetzgebungsperiode aus einem Antrag: 66 von Abgeordneten, 15 eines Ausschusses')
    // Each row without Klubs in its own words: the Bundesrat's by who moved it.
    const y = clone()
    const motion = (inr: number, variant: 'bundesrat' | 'drittel') => ({ nummer: `BGBl. I Nr. ${inr}/2025`, title: 'x', route: 'bundesratsantrag' as const, citation: `${inr} d.B.`, inr, kind: 'none' as const, variant })
    y.movers.bundesratsantrag = [motion(901, 'drittel'), motion(902, 'bundesrat'), motion(903, 'bundesrat')]
    expect(moversWholeDe(moverRows(y), y)).toBe('85 Gesetze der XXVIII. Gesetzgebungsperiode aus einem Antrag: 67 von Abgeordneten, 15 eines Ausschusses, 2 des Bundesrates, 1 von Mitgliedern des Bundesrates')
  })

  it('names the Klubs of a law by their act, and none for a row without them', () => {
    expect(moversNoteDe(['NEOS', 'ÖVP', 'SPÖ'])).toBe('eingebracht von NEOS, ÖVP und SPÖ')
    expect(moversNoteDe([])).toBeNull()
    // A motion's byline, the Bund's and a Landtag's in one wording (20.12.2026).
    expect(deputiesBylineDe(['ÖVP'])).toBe('Eingebracht von Abgeordneten von ÖVP')
    expect(deputiesBylineDe(['NEOS', 'ÖVP', 'SPÖ'])).toBe('Eingebracht von Abgeordneten von NEOS, ÖVP und SPÖ')
    expect(deputiesBylineDe(null)).toBe('Eingebracht von Abgeordneten')
    // The table's two lists each have a name for a screen reader.
    expect([MOVERS_DE.listLabel, MOVERS_DE.otherListLabel]).toEqual(['Gesetze aus Anträgen, nach den Antragstellern, nach dem Namen geordnet', 'Gesetze aus Anträgen ohne Klubs'])
  })

  /* 06.12.2026: the columns are percentages of the laws with a length, and the caption named every law. */
  it('names in the time chart\'s caption the laws its columns count, where some have no length', () => {
    expect(parliamentTimeWholeDe()).toBe('62 Gesetze ohne Begutachtung der XXVIII. Gesetzgebungsperiode')
    const x = clone()
    const [a, b] = x.parliamentTime.rows
    x.parliamentTime.rows = x.parliamentTime.rows.slice(2)
    x.parliamentTime.unread = [
      { ...a!, reason: 'dates-differ', arrivedOn: a!.arrivedOn, ris: '2024-11-20', parlament: '2024-11-21' },
      { ...b!, reason: 'no-decision', arrivedOn: b!.arrivedOn, ris: null, parlament: null },
    ]
    expect(parliamentTimeWholeDe(x)).toBe('60 der 62 Gesetze ohne Begutachtung der XXVIII. Gesetzgebungsperiode')
  })

  it('orders laws of the same length by their Kundmachung, one whose number cannot be read last', () => {
    const x = clone()
    const row = x.parliamentTime.rows[0]!
    x.parliamentTime.rows = [
      { ...row, nummer: 'BGBl. I Nr. 3/2025', days: 9 },
      { ...row, nummer: 'unlesbar', days: 9 },
      { ...row, nummer: 'BGBl. I Nr. 150/2024', days: 9 },
      { ...row, nummer: 'BGBl. I Nr. 12/2025', days: 2 },
    ]
    expect(parliamentTimeRowViews(x).map((t) => t.nummer)).toEqual(['BGBl. I Nr. 12/2025', 'BGBl. I Nr. 150/2024', 'BGBl. I Nr. 3/2025', 'unlesbar'])
  })

  it('says the Antrag laws whose Klubs could not be named, and nothing where all were', () => {
    expect(moversUnnamedGapDe()).toBeNull()
    const x = clone()
    const law = x.movers.groups[0]!.laws.pop()!
    x.movers.unnamed = [law]
    expect(moversUnnamedGapDe(x)).toBe('Nicht lesbar: Bei 1 der 67 Gesetze aus einem Antrag ließen sich die Klubs der Antragsteller nicht feststellen; es steht in keiner Zeile.')
  })
})
