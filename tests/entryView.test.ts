/**
 * The one anatomy — and precisely the half of it that can be
 * tested: WHAT stands in which zone, per kind.
 *
 * These tests exist because exactly these decisions used to lie spread over
 * six Vue components, where they were checkable only by screenshot. Three of
 * them are claims about the world, not formatting:
 *
 *  - A Verordnungsentwurf row NEVER carries a number. „0" would mean „nobody
 *    is interested" over two thirds of the corpus, where the truth is
 *    „nobody counts".
 *  - „Bisher keine Regierungsvorlage" may only stand where we looked. Without
 *    a chain that was read, the row states the last documented status.
 *  - A station AFTER the Begutachtung does not exist for a
 *    Verordnungsentwurf — its terminus is the Begutachtung itself.
 */
import { describe, expect, it } from 'vitest'
import type { ClosedOutcome, DraftChain, DraftDetail, DraftSummary, LandConsultation, LawWithoutBegutachtung, OpenVorlage, RisConsultation } from '../shared/types'
import { todayIso } from '../shared/utils/format'
import { NEW_ARRIVAL_DAYS } from '../app/utils/deadlines'
import { isVorlageGpEnded } from '../server/utils/parliament/detailJson'
import { procedureStatusDe, stationFacts, stations } from '../app/utils/spine'
import {
  viewOfDraft,
  viewOfLand,
  viewOfLaw,
  viewOfRis,
  viewOfRow,
  viewOfVorlage,
  splitByListed,
} from '../app/utils/entryView'
import { draftRows } from '../shared/utils/draftOrder'
import { DRAFT_ALIASES } from '../shared/utils/draftAliases'
import { antragHaystack, draftHaystack, draftMatches, federalLawHaystack, openVorlageHaystack, risMatches, treatyHaystack } from '../shared/utils/searchHaystack'
import { matchesQuery } from '../shared/utils/textMatch'
import { draftSummary, risConsultation } from './helpers/builders'

/** A deadline far in the past, so `active` never has a say. */
const PAST = '2025-08-31'

/** ISO date N days before the Vienna day — the day `daysUntil` counts by,
 *  as in `deadlines.test.ts`. Negative N is in the future. */
function daysAgo(n: number): string {
  const d = new Date(`${todayIso()}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - n)
  return d.toISOString().slice(0, 10)
}

/** 126/ME Bundesstaatsanwaltschaft — 846 Stellungnahmen, the row with the number. */
const draft = (overrides: Partial<DraftSummary> = {}): DraftSummary => draftSummary({
  inr: 126,
  citation: '126/ME',
  title: 'Bundesgesetz über die Bundesstaatsanwaltschaft',
  ministryCode: 'BMJ',
  ministryName: 'Bundesministerium für Justiz',
  arrivedAt: '2025-06-30',
  deadline: PAST,
  statementCount: 846,
  parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/ME/126',
  ...overrides,
})

/** A Verordnungsentwurf, the case with no parliamentary Gegenstand. */
const ris = (overrides: Partial<RisConsultation> = {}): RisConsultation => risConsultation({
  id: 'BEGUT_COO_2026_100_2_1836568',
  title: 'Abwasseremissionsverordnung Tierkörperverwertung',
  ministryCode: 'BMLUK',
  ministryName: 'Bundesministerium für Land- und Forstwirtschaft',
  startedAt: '2026-08-27',
  deadline: '2026-10-08',
  ...overrides,
})

function vorlage(overrides: Partial<OpenVorlage> = {}): OpenVorlage {
  return {
    kind: 'regierungsvorlage',
    citation: '594 d.B.',
    title: 'Glücksspielgesetz, Änderung',
    date: '2026-08-05',
    parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/594',
    statementCount: 1,
    consultation: { kind: 'none' },
    ...overrides,
  }
}

/** A closed draft with its outcome, as the enacted rows were drawn (`viewOfDraft`). */
const outcomeView = (o: ClosedOutcome) => viewOfDraft(o, o)

describe('Zone 3 — Stellungnahmen', () => {
  it('gives a Ministerialentwurf its count, and 0 is a real count', () => {
    expect(viewOfDraft(draft()).participation).toEqual({ kind: 'count', count: 846, whose: 'in der Begutachtung' })
    expect(viewOfDraft(draft({ statementCount: 0 })).participation).toEqual({
      kind: 'count',
      count: 0,
      whose: 'in der Begutachtung',
    })
  })

  /* The core: there is no state in which this row carries a number — open
   * or closed. A „0" here would be a false statement. */
  it('never gives a record without a Gegenstand a number, in either state', () => {
    expect(viewOfRis(ris({ active: true })).participation).toEqual({ kind: 'unpublished' })
    expect(viewOfRis(ris({ active: false })).participation).toEqual({ kind: 'unpublished' })
  })

  /* „Nicht gezählt" and „we could not look" are two statements, and only one
   * of them is permanent. */
  it('separates a failed count from one that structurally cannot exist', () => {
    expect(viewOfVorlage(vorlage({ statementCount: null })).participation).toEqual({
      kind: 'unavailable',
    })
    expect(viewOfVorlage(vorlage({ statementCount: 0 })).participation).toEqual({
      kind: 'count',
      count: 0,
      whose: 'an den Nationalrat',
    })
  })
})

describe('Zone 4 — Stand', () => {
  it('counts down while the Frist runs, and dates it by weekday', () => {
    const state = viewOfDraft(draft({ active: true, deadline: '2099-10-16' })).state
    expect(state.actionable).toBe(true)
    expect(state.label).toMatch(/^Noch /)
    expect(state.detail).toMatch(/^bis \w+\., 16\.10\.2099$/)
  })

  /* 28.11.2026: the class counts from the Frist's start the server attached
     (RIS's start), else from Einlangen; the „Neu" mark keeps Einlangen. */
  it('counts the open window\'s class from `fristStart` where present', () => {
    const open = (over: Partial<DraftSummary>) => viewOfDraft(draft({ active: true, deadline: '2099-10-16', ...over })).note
    // 30/ME's shape: 40 days by Einlangen, 42 by RIS → „Volle Frist".
    expect(open({ arrivedAt: '2099-09-06' })).toBe('Frist 40 Tage')
    expect(open({ arrivedAt: '2099-09-06', fristStart: '2099-09-04' })).toBe('Volle Frist: 6 Wochen')
    // 84/ME's shape: 20 days by Einlangen, 21 by RIS → under the Regelfall, no longer „Kurze Frist".
    expect(open({ arrivedAt: '2099-09-26' })).toBe('Kurze Frist: 20 Tage')
    expect(open({ arrivedAt: '2099-09-26', fristStart: '2099-09-25' })).toBe('Frist 3 Wochen')
    // `fristStart: null` is the same as absent.
    expect(open({ arrivedAt: '2099-09-26', fristStart: null })).toBe('Kurze Frist: 20 Tage')
  })

  it('names every level of the window in zone 2, on an open entry only', () => {
    const open = (arrivedAt: string, deadline: string) =>
      viewOfDraft(draft({ active: true, arrivedAt, deadline })).note
    expect(open('2099-10-02', '2099-10-16')).toBe('Kurze Frist: 2 Wochen')
    expect(open('2099-09-04', '2099-10-16')).toBe('Volle Frist: 6 Wochen')
    expect(open('2099-09-18', '2099-10-16')).toBe('Frist 4 Wochen')
    // Closed: the archive carries no level, the detail page says it.
    expect(viewOfDraft(draft({ active: false, arrivedAt: '2025-08-17', deadline: PAST })).note).toBeNull()
    // And never in the Stand box, whose height every row shares.
    expect(viewOfDraft(draft({ active: true, arrivedAt: '2099-10-02', deadline: '2099-10-16' })).state)
      .not.toHaveProperty('span')
  })

  /* 29.11.2026: the Regelfall is the Bund's. A federal RIS record carries the
     level; a Land's row carries none, whatever its length. */
  it('marks a federal RIS record, and never a Land\'s row', () => {
    expect(viewOfRis(ris({ active: true, startedAt: '2099-09-18', deadline: '2099-10-16' })).note)
      .toBe('Frist 4 Wochen')
    const land: LandConsultation = {
      id: 'ooe-2026-16120', land: 'ooe', kind: 'gesetz', title: 'Oö. Gleichbehandlungsgesetz', startedAt: '2099-09-18',
      deadline: '2099-10-16', url: 'https://www.land-oberoesterreich.gv.at/', documents: [], active: true,
    }
    expect(viewOfLand(land).note).toBeNull()
    expect(viewOfLand({ ...land, startedAt: '2099-10-06' }).note).toBeNull()
    expect(viewOfLand({ ...land, startedAt: '2099-08-01' }).note).toBeNull()
  })

  it('names a Land row\'s Kundmachung day under its number, and without a number alone (18.12.2026)', () => {
    const land: LandConsultation = {
      id: 'ooe-1', land: 'ooe', kind: 'gesetz', title: 'Tiroler Gesetz', startedAt: '2026-09-01',
      deadline: '2026-10-01', url: 'https://example.org', documents: [], active: false,
      stage: { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 97/2026', date: '2026-12-18', url: null },
    }
    expect(viewOfLand(land).state).toMatchObject({ label: 'Kundgemacht', detail: 'LGBl. Nr. 97/2026', day: '18.12.2026' })
    expect(viewOfLand({ ...land, stage: { ...land.stage as object, detail: null } as LandConsultation['stage'] }).state).toMatchObject({ detail: null, day: '18.12.2026' })
    expect(viewOfLand({ ...land, stage: { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: '2026-12-01', url: null } }).state.day).toBeNull()
  })

  it('names both laws of one Land draft in its row, without the first one\'s day (26.12.2026)', () => {
    const lgbl = (nr: string, date: string) => ({ station: 'bgbl' as const, label: 'Kundgemacht', detail: `LGBl. Nr. ${nr}`, date, url: null })
    const land: LandConsultation = {
      id: 'vbg-1', land: 'vbg', kind: 'gesetz', title: 'Sammelnovelle', startedAt: null, deadline: '2025-04-10', url: 'https://example.org', documents: [], active: false,
      stage: lgbl('44/2025', '2025-09-04'),
      furtherLaws: [{ title: 'Gesetz', url: 'https://example.org/2', vorlage: '108/2025', stage: lgbl('73/2025', '2025-12-04') }],
    }
    expect(viewOfLand(land).state).toMatchObject({ label: 'Kundgemacht', detail: 'LGBl. Nr. 44/2025 und Nr. 73/2025', day: null })
  })

  it.each<[string, Partial<LandConsultation>, string]>([
    ['nothing came of the first yet', { stage: null }, 'Frist endete am 10.04.2025; ein weiteres Gesetz: LGBl. Nr. 73/2025'],
    ['the first is in the Landtag', { stage: { station: 'rv', label: 'Im Landtag', detail: 'Nr. 93/2025', date: null } }, 'Nr. 93/2025; ein weiteres Gesetz: LGBl. Nr. 73/2025'],
    ['the first is beschlossen', { stage: { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: null } }, 'ein weiteres Gesetz: LGBl. Nr. 73/2025'],
    ['nobody can say, a source failed', { stage: 'unknown' }, 'weiterer Weg: gerade nicht abrufbar; ein weiteres Gesetz: LGBl. Nr. 73/2025'],
    ['nobody can say, the Land names no law', { stage: 'unknown', stageGap: 'noLaw' }, 'weiterer Weg: nicht veröffentlicht; ein weiteres Gesetz: LGBl. Nr. 73/2025'],
    ['nobody can say, the page does not read', { stage: 'unknown', stageGap: 'unreadable', furtherLaws: undefined }, 'weiterer Weg: nicht lesbar'],
  ])('names a second law of a draft at any stage of the first: %s', (_, over, detail) => {
    const land: LandConsultation = {
      id: 'vbg-1', land: 'vbg', kind: 'gesetz', title: 'Sammelnovelle', startedAt: null, deadline: '2025-04-10', url: 'https://example.org', documents: [], active: false,
      furtherLaws: [{ title: 'Gesetz', url: 'https://example.org/2', vorlage: '108/2025', stage: { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 73/2025', date: '2025-12-04' } }],
      ...over,
    }
    expect(viewOfLand(land).state).toMatchObject({ detail })
  })

  /* A status reached is evidenced by its citation, not by the deadline's end
   * — two facts in one slot was the old conflation. */
  it('pins a reached station with its citation', () => {
    expect(outcomeView({
      ...draft(),
      rvCitation: '594 d.B.',
      bgblNumber: 'Bundesgesetzblatt I Nr. 37/2026',
    } as ClosedOutcome).state).toMatchObject({
      label: 'Kundgemacht',
      detail: 'BGBl. I Nr. 37/2026',
      actionable: false,
    })

    expect(outcomeView({
      ...draft(),
      rvCitation: '594 d.B.',
      bgblNumber: null,
    } as ClosedOutcome).state).toMatchObject({
      label: 'Regierungsvorlage liegt vor',
      detail: '594 d.B.',
    })
  })

  /* The window runs to the end of the procedure (03.10.2026): at
   * the Bundesrat the form is still open, dated by the step the text is at. */
  it('keeps the window open at the Bundesrat, dated by its arrival there', () => {
    const atBundesrat = (over: Partial<DraftChain>) => viewOfDraft(draft({
      chain: { station: 'parlament', rvCitation: '592 d.B.', rvDate: '2026-07-10', bgblNumber: null, filingOpen: true, decidedAt: '2026-09-23', ...over },
    })).state
    expect(atBundesrat({ bundesratArrivedAt: '2026-09-24' })).toEqual({
      label: 'Stellungnahme möglich',
      detail: 'im Bundesrat seit 24.09.2026',
      tone: 'neutral',
      actionable: true,
    })
    expect(atBundesrat({}).detail).toBe('Nationalrat hat beschlossen am 23.09.2026')
  })

  /* Decided and not promulgated: dated, never explained on the row. */
  it('says a Beschluss was not promulgated, by the stage or by the calendar', () => {
    const atParliament = (over: Partial<DraftChain>) => viewOfDraft(draft({
      chain: { station: 'parlament', rvCitation: '80 d.B.', rvDate: '2025-05-07', bgblNumber: null, filingOpen: false, ...over },
    })).state
    expect(atParliament({
      decidedAt: '2025-07-10',
      bundesratDecidedAt: '2025-07-17',
      notPromulgated: { date: '2025-09-24', reason: 'formalfehler', successorAntrag: null },
    })).toEqual({ label: 'Beschlossen, nicht kundgemacht', detail: '24.09.2025', tone: 'inactive', actionable: false })
    // XXVII/1435 d.B.: no stage, past every measured Kundmachung — from the Bundesrat.
    expect(atParliament({ decidedAt: '2022-06-15', bundesratDecidedAt: '2022-06-29' }).detail).toBe('29.06.2022')
  })

  /* 80 d.B. → 416/A → BGBl. I Nr. 65/2025: Kundgemacht, with the route in zone 2. */
  it('renders the stated successor route like the Antrag route', () => {
    const v = viewOfDraft(draft({
      chain: {
        station: 'bgbl',
        rvCitation: '80 d.B.',
        rvDate: '2025-05-07',
        bgblNumber: 'Bundesgesetzblatt I Nr. 65/2025',
        filingOpen: false,
        motionCitation: '416/A',
        notPromulgated: { date: '2025-09-24', reason: 'formalfehler', successorAntrag: { gp: 'XXVIII', inr: 416, citation: '416/A' } },
      },
    }))
    expect(v.state).toMatchObject({ label: 'Kundgemacht', detail: 'BGBl. I Nr. 65/2025' })
    expect(v.note).toBe('als Initiativantrag 416/A')
  })

  /* The Beschluss pins the Parlament station by its day: it has no
   * Fundstelle on the row. Without a readable Beschluss the old words stand. */
  it('dates a Nationalrat Beschluss, and keeps the old words without one', () => {
    const atParliament = (decidedAt?: string | null) => viewOfDraft(draft({
      chain: { station: 'parlament', rvCitation: '592 d.B.', rvDate: '2026-07-10', bgblNumber: null, filingOpen: false, decidedAt },
    })).state
    expect(atParliament('2026-09-23')).toMatchObject({
      label: 'Im Nationalrat beschlossen',
      detail: '23.09.2026',
      tone: 'inactive',
      actionable: false,
    })
    expect(atParliament(null)).toMatchObject({ label: 'Im Parlament behandelt', detail: '592 d.B.' })
    expect(atParliament(undefined)).toMatchObject({ label: 'Im Parlament behandelt', detail: '592 d.B.' })
  })

  /* Here the deadline's end is the statement: the time that has passed IS
   * the finding, and „bisher" holds it as a status rather than a verdict. */
  it('dates the no-Vorlage state by the Frist that ended', () => {
    expect(outcomeView({ ...draft(), rvCitation: null, bgblNumber: null } as ClosedOutcome).state)
      .toMatchObject({
        label: 'Bisher keine Regierungsvorlage',
        detail: 'Frist endete am 31.08.2025',
      })
  })

  /* 44/ME XXVIII (14.11.2026): no Vorlage of its own, and 298 d.B. names it.
   * The list row reads it off the chain, the homepage's off the outcome. */
  it('says „In 298 d.B. genannt" where another draft\'s Vorlage names the draft', () => {
    const chain = { station: 'begutachtung' as const, rvCitation: null, rvDate: null, bgblNumber: null, filingOpen: false, namedInRvCitation: '298 d.B.' }
    expect(viewOfDraft(draft({ chain })).state).toMatchObject({ label: 'In 298 d.B. genannt', detail: 'Frist endete am 31.08.2025', actionable: false })
    expect(outcomeView({ ...draft(), rvCitation: null, bgblNumber: null, namedInRvCitation: '298 d.B.' } as ClosedOutcome).state)
      .toMatchObject({ label: 'In 298 d.B. genannt' })
  })

  /* Without a chain that was read, the row says what it can evidence — not
   * that no Vorlage exists. */
  it('claims no missing Vorlage when the chain was never read', () => {
    expect(viewOfDraft(draft()).state).toMatchObject({
      label: 'Begutachtung abgeschlossen',
      detail: 'Frist endete am 31.08.2025',
      actionable: false,
    })
  })

  /* The second open window, named as what somebody can do TODAY. „Zweite
   * Runde" stays a heading and a filter. */
  it('calls the open Vorlage form what it is, dated by the RV', () => {
    const state = viewOfDraft(
      draft({
        chain: {
          station: 'rv',
          rvCitation: '594 d.B.',
          rvDate: '2026-07-08',
          bgblNumber: null,
          filingOpen: true,
        },
      }),
    ).state
    expect(state).toMatchObject({
      label: 'Stellungnahme möglich',
      detail: 'zur Vorlage seit 08.07.2026',
      actionable: true,
      tone: 'neutral',
    })
  })

  /* The archive row (30.09.2026): a Vorlage whose period is over
   * and that the house never decided does not „liegen vor". A carry-over
   * Vorlage in the running period still does — the flag is the Vorlage's
   * period, not the draft's. */
  it('does not say „liegt vor" about a Vorlage of a closed period', () => {
    const chain = { station: 'rv' as const, rvCitation: '2704 d.B.', rvDate: '2024-09-18', bgblNumber: null, filingOpen: false }
    expect(viewOfDraft(draft({ gp: 'XXVII', chain: { ...chain, rvGpEnded: true } })).state).toMatchObject({
      label: 'Ohne Beschluss – GP beendet',
      detail: '2704 d.B.',
      actionable: false,
    })
    expect(viewOfDraft(draft({ chain: { ...chain, rvGpEnded: false } })).state.label).toBe('Regierungsvorlage liegt vor')
    expect(viewOfDraft(draft({ chain })).state.label).toBe('Regierungsvorlage liegt vor')
  })

  /* Row and page for the SAME Vorlage, each built from its own payload by
   * the one function both payloads are filled with (`isVorlageGpEnded`).
   * Until 02.10.2026 the page judged by the draft's period, and a carry-over
   * the house still had read „liegt vor" here and „Ohne Beschluss –
   * Gesetzgebungsperiode beendet" there. */
  it('says the same as the detail page about a carried-over Vorlage', () => {
    const both = (rvGp: string, currentGp: string) => {
      const rvGpEnded = isVorlageGpEnded(rvGp, currentGp)
      const row = viewOfDraft(draft({
        gp: 'XXVIII',
        chain: { station: 'rv', rvCitation: '127 d.B.', rvDate: '2026-03-04', bgblNumber: null, filingOpen: false, rvGpEnded },
      })).state.label
      // Only what the headline and the Parlament row read; the draft's own
      // period is over in every case — XXVIII under a running XXIX.
      const page = {
        active: false,
        gpEnded: true,
        textEvolution: [],
        statements: { total: 0 },
        enactment: {
          rvCitation: '127 d.B.',
          rvDate: '2026-03-04',
          bgblNumber: null,
          amendedIn: [],
          houseStatus: '2',
          houseStatusText: 'Zugewiesen an den Verfassungsausschuss',
          vote: null,
          filingOpen: false,
          rvGpEnded,
        },
      } as unknown as DraftDetail
      const parlament = stationFacts(stations(page).find((s) => s.id === 'parlament')!)
      return { row, headline: procedureStatusDe(page), parlament }
    }
    // Draft XXVIII, Vorlage carried into XXIX, XXIX running: still before the house.
    expect(both('XXIX', 'XXIX')).toEqual({
      row: 'Regierungsvorlage liegt vor',
      headline: 'Im Parlament',
      parlament: ['in Behandlung'],
    })
    // The same Vorlage once XXIX is over too: one word on both surfaces.
    expect(both('XXIX', 'XXX')).toEqual({
      row: 'Ohne Beschluss – GP beendet',
      headline: 'Ohne Beschluss – Gesetzgebungsperiode beendet',
      parlament: ['GP beendet'],
    })
    // A Vorlage of the draft's own, ended period: unchanged since 30.09.2026.
    expect(both('XXVIII', 'XXIX')).toMatchObject({ row: 'Ohne Beschluss – GP beendet', parlament: ['GP beendet'] })
  })

  /* A Verordnungsentwurf has no station after the Begutachtung, and that is
   * not a missing value: its road ends there. */
  it('ends a record without a Gegenstand at its own Begutachtung', () => {
    expect(viewOfRis(ris({ active: false, deadline: '2026-09-14' })).state).toMatchObject({
      label: 'Begutachtung abgeschlossen',
      detail: 'Frist endete am 14.09.2026',
      actionable: false,
    })
  })

  /* A Vorlage without a Begutachtung has no deadline by nature — its window
   * closes with the end of the parliamentary procedure, not on a date. */
  it('gives the Vorlage an open window without inventing a Frist', () => {
    expect(viewOfVorlage(vorlage()).state).toMatchObject({
      label: 'Stellungnahme möglich',
      detail: 'zur Vorlage seit 05.08.2026',
      actionable: true,
    })
    expect(viewOfVorlage(vorlage({ date: '' })).state.detail).toBeNull()
  })
})

describe('Zone 2 — Kennung', () => {
  it('leads every kind with its type word', () => {
    expect(viewOfDraft(draft()).kindLabel).toBe('Ministerialentwurf')
    expect(viewOfRis(ris()).kindLabel).toBe('Verordnungsentwurf')
    expect(viewOfVorlage(vorlage()).kindLabel).toBe('Regierungsvorlage')
  })

  /* No ressort in the data means: no token. As a column of its own that was
   * a visible hole and read like a defect. */
  it('carries no ministry where the data has none', () => {
    expect(viewOfVorlage(vorlage()).ministry).toBeNull()
    expect(viewOfDraft(draft()).ministry).toEqual({
      code: 'BMJ',
      name: 'Bundesministerium für Justiz',
    })
  })

  /* A draft two ressorts sent jointly names both — one token each, so zone 2
   * keeps its single separator and every code keeps its own full name. Three
   * drafts of GP XXVII (`server/utils/parliament/draftList.ts`); on every
   * other kind of row the list is empty, which renders as nothing at all. */
  it('names every ressort of a jointly issued Entwurf, and none elsewhere', () => {
    const joint = viewOfDraft(
      draft({
        ministryCode: 'BMFFIM',
        ministryName: 'Bundesministerium für Finanzen',
        coMinistries: [{ code: 'BMJ', name: 'Bundesministerium für Justiz' }],
      }),
    )
    expect(joint.ministry).toEqual({ code: 'BMFFIM', name: 'Bundesministerium für Finanzen' })
    expect(joint.coMinistries).toEqual([{ code: 'BMJ', name: 'Bundesministerium für Justiz' }])

    expect(viewOfDraft(draft()).coMinistries).toEqual([])
    expect(viewOfRis(ris()).coMinistries).toEqual([])
    expect(viewOfVorlage(vorlage()).coMinistries).toEqual([])
  })

  /* The procedural fact, never as an accusation. Since 10.11.2026 the
   * Vorlage has a page of its own. */
  it('sends a Vorlage without a Begutachtung to its own page, and says so', () => {
    const v = viewOfVorlage(vorlage())
    expect(v.to).toBe('/bund/vorlagen/XXVIII/594')
    expect(v.href).toBeNull()
    expect(v.note).toBe('ohne Begutachtung')

    const withDraft = viewOfVorlage(
      vorlage({ consultation: { kind: 'draft', gp: 'XXVIII', inr: 125 } }),
    )
    expect(withDraft.to).toBe('/bund/entwuerfe/XXVIII/125')
    expect(withDraft.note).toBeNull()
  })

  /* The third possibility, and the reason for the whole state: no pointer in
   * the Gegenstand, but a draft that might fit it. The row leads to the
   * same page — but claims nothing. */
  it('withholds the claim where the Vorgeschichte is only unverified', () => {
    const v = viewOfVorlage(vorlage({ consultation: { kind: 'unknown' } }))
    expect(v.to).toBe('/bund/vorlagen/XXVIII/594')
    expect(v.href).toBeNull()
    expect(v.note).toBeNull()
    // An address that names no Vorlage keeps the outside link.
    const odd = viewOfVorlage(vorlage({ consultation: { kind: 'unknown' }, parliamentUrl: 'https://www.parlament.gv.at/' }))
    expect(odd.to).toBeNull()
    expect(odd.href).toBe('https://www.parlament.gv.at/')
  })

  /* The EU fact's own lead words, plain text in zone
   * 2. An absent `eu` is a list that did not consult the map — no token,
   * never a „kein EU-Bezug". */
  it('names what the draft does with EU law in the fact\'s own words, and nothing without a marker', () => {
    expect(viewOfDraft(draft({ eu: 'umsetzung' })).eu).toBe('Setzt EU-Recht um')
    expect(viewOfDraft(draft({ eu: 'ueber-umsetzung' })).eu).toBe('Setzt EU-Recht um')
    expect(viewOfRis(ris({ eu: 'flankierend-vo' })).eu).toBe('Begleitet EU-Verordnungen')
    expect(viewOfRis(ris({ eu: 'flankierend-rl' })).eu).toBe('Begleitet eine EU-Richtlinie')
    const land: LandConsultation = {
      id: 'ooe-2026-16120', land: 'ooe', kind: 'gesetz', title: 'Oö. Gleichbehandlungsgesetz', startedAt: '2026-10-01',
      deadline: '2026-11-12', url: 'https://www.land-oberoesterreich.gv.at/', documents: [], active: true, eu: 'umsetzung',
    }
    expect(viewOfLand(land).eu).toBe('Setzt EU-Recht um')
    expect(viewOfLand({ ...land, eu: null }).eu).toBeNull()
    expect(viewOfDraft(draft({ eu: null })).eu).toBeNull()
    expect(viewOfDraft(draft()).eu).toBeNull()
    expect(viewOfVorlage(vorlage()).eu).toBeNull()
  })

  /* The search reads every debate name (`draftHaystack`), so the row prints
   * every one — until 12.11.2026 it printed only the first, and
   * „Staatstrojaner" found an 8/ME row that did not say it. */
  it('prints every debate name, one or none as before', () => {
    expect(viewOfDraft(draft({ inr: 8, citation: '8/ME' })).aliases).toEqual(['Bundestrojaner', 'Staatstrojaner'])
    expect(viewOfDraft(draft({ inr: 125, citation: '125/ME' })).aliases).toEqual(['Netzsperren'])
    expect(viewOfDraft(draft()).aliases).toEqual([])
    expect(viewOfRis(ris()).aliases).toEqual([])
    expect(viewOfVorlage(vorlage()).aliases).toEqual([])
  })

  it('prints every alias the search reads, for every curated draft', () => {
    for (const key of Object.keys(DRAFT_ALIASES)) {
      const [gp, inr] = key.split('/') as [string, string]
      const summary = draft({ gp, inr: Number(inr), citation: `${inr}/ME` })
      const haystack = draftHaystack(summary).toLowerCase()
      const printed = viewOfDraft(summary).aliases
      for (const alias of DRAFT_ALIASES[key]!) {
        expect(haystack).toContain(alias.toLowerCase())
        expect(printed).toContain(alias)
      }
    }
  })

  /* Parliament's topics (03.12.2026): a Ministerialentwurf's, in its order;
   * nothing on an untagged or unknown one, nothing on any other kind. The
   * search reads them, so the row prints them. */
  it('prints a Ministerialentwurf\'s topics, and none where it has none or they are unknown', () => {
    expect(viewOfDraft(draft({ topics: ['Bildung', 'Klima, Umwelt und Energie'] })).topics).toEqual(['Bildung', 'Klima, Umwelt und Energie'])
    expect(viewOfDraft(draft({ topics: [] })).topics).toEqual([])
    expect(viewOfDraft(draft()).topics).toEqual([])
    expect(viewOfRis(ris()).topics).toEqual([])
    expect(viewOfVorlage(vorlage()).topics).toEqual([])
  })

  it('finds by a topic only the rows that print it', () => {
    const tagged = draft({ topics: ['Klima, Umwelt und Energie'] })
    expect(draftHaystack(tagged).toLowerCase()).toContain('umwelt')
    expect(viewOfDraft(tagged).topics.join(' ').toLowerCase()).toContain('umwelt')
    expect(draftHaystack(draft())).toBe(draftHaystack(draft({ topics: [] })))
  })

  /* The Kundmachung (10.12.2026): a row that reached the Bundesgesetzblatt
   * prints its number, so „22/2026" and „BGBl. I Nr. 22/2026" find it — in
   * the printed form, and only where the row prints it. */
  it('finds a row by the Kundmachung it prints, and only then', () => {
    const chain = { station: 'bgbl' as const, rvCitation: '405 d.B.', rvDate: '2026-02-24', bgblNumber: 'Bundesgesetzblatt I Nr. 22/2026', filingOpen: false }
    const promulgated = draft({ active: false, chain })
    expect(viewOfDraft(promulgated).state.detail).toBe('BGBl. I Nr. 22/2026')
    // With its issue day read, the day stands on a line of its own under the citation (18.12.2026).
    expect(viewOfDraft(draft({ active: false, chain: { ...chain, bgblDate: '2026-04-02' } })).state).toMatchObject({ detail: 'BGBl. I Nr. 22/2026', day: '02.04.2026' })
    expect(draftMatches(promulgated, '22/2026')).toBe(true)
    expect(draftMatches(promulgated, 'bgbl. i nr. 22/2026')).toBe(true)
    expect(draftMatches(draft({ active: false, chain: { ...chain, station: 'parlament', bgblNumber: null } }), '22/2026')).toBe(false)

    const verordnung = ris({ active: false, outcome: { state: 'kundgemacht', nummer: 'BGBl. II Nr. 113/2026', datum: '2026-05-01', url: null, days: 30 } })
    expect(viewOfRis(verordnung).state).toMatchObject({ detail: 'BGBl. II Nr. 113/2026', day: '01.05.2026' })
    expect(risMatches(verordnung, '113/2026', [])).toBe(true)
    expect(risMatches({ ...verordnung, outcome: { ...verordnung.outcome!, state: 'ausstehend' } }, '113/2026', [])).toBe(false)

    // An Antrag and a treaty only once promulgated; a law row always (it is one).
    const bgbl = { number: 'BGBl. I Nr. 14/2026', date: '2026-03-31' }
    expect(matchesQuery(antragHaystack({ kind: 'initiativantrag', title: 'ASVG', citation: '667/A', state: 'promulgated', bgbl }), '14/2026')).toBe(true)
    expect(matchesQuery(antragHaystack({ kind: 'initiativantrag', title: 'ASVG', citation: '667/A', state: 'decided', bgbl }), '14/2026')).toBe(false)
    expect(matchesQuery(treatyHaystack({ title: 'Abkommen', citation: '300 d.B.', state: 'promulgated', bgbl: { ...bgbl, number: 'BGBl. III Nr. 9/2026' } }), 'bgbl. iii nr. 9/2026')).toBe(true)
    expect(matchesQuery(treatyHaystack({ title: 'Abkommen', citation: '300 d.B.', state: 'promulgated', bgbl: null }), '9/2026')).toBe(false)
    expect(matchesQuery(federalLawHaystack(law({ bgblNumber: 'BGBl. I Nr. 22/2026' })), 'BGBl. I Nr. 22/2026')).toBe(true)
  })

  /* The motion a draft's text came as (18.12.2026): the row prints „als
   * Initiativantrag 1162/A", so „1162/A" finds it; until then it found none. */
  it('finds a draft by the motion its row prints, and only where it prints it', () => {
    const chain = { station: 'bgbl' as const, rvCitation: null, rvDate: null, bgblNumber: 'Bundesgesetzblatt I Nr. 104/2026', filingOpen: false, motionCitation: '1162/A' }
    const carried = draft({ active: false, chain })
    expect(viewOfDraft(carried).note).toBe('als Initiativantrag 1162/A')
    expect(draftMatches(carried, '1162/a')).toBe(true)
    expect(draftMatches(carried, 'initiativantrag 1162/a')).toBe(true)
    const committee = draft({ active: false, chain: { ...chain, motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' as const } })
    expect(viewOfDraft(committee).note).toBe('als Ausschussantrag 684 d.B.')
    expect(draftMatches(committee, '684 d.b.')).toBe(true)
    // An open draft's row names no route, so the search reads none.
    expect(draftMatches(draft({ active: true, chain }), '1162/a')).toBe(false)
  })

  /* The committee of a committee's motion (18.12.2026): a draft's token, a law's row and an open motion's search. */
  it('names the committee of a committee\'s motion on the draft\'s token and the law\'s row, and finds both by it', () => {
    const chain = { station: 'bgbl' as const, rvCitation: null, rvDate: null, bgblNumber: 'Bundesgesetzblatt I Nr. 1/2026', filingOpen: false, motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' as const, motionCommittee: 'Budgetausschuss' }
    const viaCommittee = draft({ active: false, chain })
    expect(viewOfDraft(viaCommittee).note).toBe('als Ausschussantrag 684 d.B., eingebracht vom Budgetausschuss')
    expect(draftMatches(viaCommittee, 'budgetausschuss')).toBe(true)
    expect(viewOfDraft(draft({ active: false, chain: { ...chain, motionCommittee: null } })).note).toBe('als Ausschussantrag 684 d.B.')
    const bua = law({ bgblNumber: 'BGBl. I Nr. 22/2026' })
    const withCommittee = { ...bua, item: { ...bua.item, kind: 'ausschussantrag' as const, citation: '683 d.B.', committee: 'Verfassungsausschuss' } }
    expect(viewOfLaw(withCommittee).movers).toBe('eingebracht vom Verfassungsausschuss')
    expect(matchesQuery(federalLawHaystack(withCommittee), 'verfassungsausschuss')).toBe(true)
    expect(viewOfLaw({ ...withCommittee, item: { ...withCommittee.item, committee: undefined } }).movers).toBeNull()
    expect(matchesQuery(openVorlageHaystack({ title: 'X', citation: '683 d.B.', kind: 'ausschussantrag', committee: 'Verfassungsausschuss' }), 'verfassungsausschuss')).toBe(true)
  })

  /* Who moved the Antrag (18.12.2026): the row adds it to the token, in the
   * house's phrase for the act, and the search reads it as printed. */
  it('names the Klubs of the Antrag a draft\'s text came as, and finds the row by them', () => {
    const chain = { station: 'bgbl' as const, rvCitation: null, rvDate: null, bgblNumber: 'Bundesgesetzblatt I Nr. 104/2026', filingOpen: false, motionCitation: '1162/A', motionClubs: ['NEOS', 'ÖVP', 'SPÖ'] }
    const carried = draft({ active: false, chain })
    expect(viewOfDraft(carried).note).toBe('als Initiativantrag 1162/A, eingebracht von NEOS, ÖVP und SPÖ')
    expect(draftMatches(carried, 'eingebracht von neos')).toBe(true)
    expect(draftMatches(carried, 'spö 1162/a')).toBe(true)
    // Without known Klubs the token stays as it was.
    expect(viewOfDraft(draft({ active: false, chain: { ...chain, motionClubs: null } })).note).toBe('als Initiativantrag 1162/A')
    expect(draftMatches(draft({ active: false, chain: { ...chain, motionClubs: null } }), 'neos')).toBe(false)
  })

  /* „Neu" is tied to a running procedure: on a closed one it would mark the
   * one thing nobody can change any more. */
  it('never marks a closed entry as new', () => {
    // The Vienna day, as `isNewArrival` measures it — the UTC day this used to
    // take is tomorrow's date in Austria between 22:00 and 24:00 UTC, and the
    // first expectation then failed for two hours a night.
    const today = todayIso()
    expect(viewOfRis(ris({ startedAt: today, active: true })).newLabel).toBe('Neu: Begutachtung')
    expect(viewOfRis(ris({ startedAt: today, active: false })).newLabel).toBeNull()
  })

  /* The tab says „Parlament / Landtag"; a row knows its source and names one. */
  it('names the Landtag on a Land row whose draft reached it this week', () => {
    const land: LandConsultation = {
      id: 'ooe-2026-16120', land: 'ooe', kind: 'gesetz', title: 'Oö. Gleichbehandlungsgesetz', startedAt: '2026-10-01',
      deadline: '2026-11-12', url: 'https://www.land-oberoesterreich.gv.at/', documents: [], active: false,
      stage: { station: 'parlament', label: 'Im Landtag beschlossen', detail: null, date: todayIso() },
    }
    expect(viewOfLand(land).newLabel).toBe('Neu: Landtag')
  })

  it('names the Landesgesetzblatt on a Land row whose law was published this week, as its list\'s tab does', () => {
    const land: LandConsultation = {
      id: 'ooe-2026-16120', land: 'ooe', kind: 'gesetz', title: 'Oö. Gleichbehandlungsgesetz', startedAt: '2026-10-01',
      deadline: '2026-11-12', url: 'https://www.land-oberoesterreich.gv.at/', documents: [], active: false,
      stage: { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 45/2026', date: todayIso() },
    }
    expect(viewOfLand(land).newLabel).toBe('Neu: Landesgesetzblatt')
  })
})

/* „Neu" at every station (03.10.2026): the mark names the station the row
 * reached this week — the current one, never an earlier one. */
describe('The „Neu" mark', () => {
  const chain = (overrides: Partial<DraftChain>): DraftChain => ({
    station: 'rv',
    rvCitation: '594 d.B.',
    rvDate: null,
    bgblNumber: null,
    filingOpen: false,
    ...overrides,
  })
  const closed = (c: DraftChain) => viewOfDraft(draft({ active: false, chain: c })).newLabel

  it('names the Begutachtung too, on one that began this week', () => {
    expect(viewOfDraft(draft({ active: true, arrivedAt: daysAgo(0), deadline: daysAgo(-30) })).newLabel).toBe('Neu: Begutachtung')
  })

  it('names the station a chain reached inside the window', () => {
    expect(closed(chain({ rvDate: daysAgo(3) }))).toBe('Neu: Regierungsvorlage')
    expect(closed(chain({ station: 'parlament', rvDate: daysAgo(30), decidedAt: daysAgo(0) }))).toBe('Neu: Parlament')
    expect(closed(chain({ station: 'bgbl', bgblNumber: 'Bundesgesetzblatt I Nr. 69/2026', bgblDate: daysAgo(NEW_ARRIVAL_DAYS) })))
      .toBe('Neu: Bundesgesetzblatt')
  })

  it('stops at the window, and says nothing where the date was not read', () => {
    const bgbl = { station: 'bgbl' as const, bgblNumber: 'Bundesgesetzblatt I Nr. 69/2026' }
    expect(closed(chain({ ...bgbl, bgblDate: daysAgo(NEW_ARRIVAL_DAYS + 1) }))).toBeNull()
    expect(closed(chain(bgbl))).toBeNull()
  })

  // Its event was the start, and „neu" on what nobody can act on stays wrong.
  it('never marks a closed Begutachtung', () => {
    expect(closed(chain({ station: 'begutachtung', rvCitation: null }))).toBeNull()
    expect(viewOfDraft(draft({ active: false, arrivedAt: daysAgo(0) })).newLabel).toBeNull()
  })

  it('marks the homepage’s enacted row by its Kundmachung', () => {
    expect(outcomeView({
      ...draft(),
      rvCitation: '594 d.B.',
      bgblNumber: 'Bundesgesetzblatt I Nr. 69/2026',
      bgblDate: daysAgo(0),
    } as ClosedOutcome).newLabel).toBe('Neu: Bundesgesetzblatt')
  })

  it('marks a Verordnung promulgated this week', () => {
    const outcome = { state: 'kundgemacht' as const, nummer: 'BGBl. II Nr. 50/2026', datum: daysAgo(0), url: null, days: 12 }
    expect(viewOfRis(ris({ active: false, outcome })).newLabel).toBe('Neu: Bundesgesetzblatt')
  })

  // The chip names the station even where zone 2 already names the
  // document — one rule, no exception, and the repetition is its price.
  it('names the station on a Vorlage that arrived this week, too', () => {
    expect(viewOfVorlage(vorlage({ date: daysAgo(0) })).newLabel).toBe('Neu: Regierungsvorlage')
    expect(viewOfVorlage(vorlage({ date: daysAgo(NEW_ARRIVAL_DAYS + 1) })).newLabel).toBeNull()
  })
})

describe('viewOfRow', () => {
  it('sends each row kind through its own adapter', () => {
    const [me, r, rv] = draftRows([draft()], [ris()], [vorlage()])
    expect(viewOfRow(me!)).toEqual(viewOfDraft(draft()))
    expect(viewOfRow(r!)).toEqual(viewOfRis(ris()))
    expect(viewOfRow(rv!)).toEqual(viewOfVorlage(vorlage()))
  })

  it('keeps the row key and the entry key one key', () => {
    // The full-text hits are matched to list rows by this key (`hitByKey`).
    for (const row of draftRows([draft()], [ris()], [vorlage()])) {
      expect(viewOfRow(row).key).toBe(row.key)
    }
  })
})

/* 12.11.2026: the list is cut under a query too, so „stehen schon in der
 * Liste oben" must test against every matching row, not the cut. */
describe('splitByListed', () => {
  const listed = Array.from({ length: 80 }, (_, i) => viewOfDraft(draft({ inr: 100 + i })))
  const hit = (inr: number) => ({ view: viewOfDraft(draft({ inr })) })

  it('counts a hit whose row waits behind the pager as in the list', () => {
    const cut = listed.slice(0, 50)
    const behindPager = hit(170) // row 71 of 80
    expect(cut.some((e) => e.key === behindPager.view.key)).toBe(false)
    const { extra, inList } = splitByListed([behindPager, hit(101)], listed)
    expect(extra).toEqual([])
    expect(inList).toBe(2)
  })

  it('counts a hit as listed where a row leads to the same page, and names that row (10.12.2026)', () => {
    const vorlageHit = { view: { key: 'rv-405 d.B.', to: '/bund/vorlagen/XXVIII/405' } }
    const { extra, inList, listedKeyOf } = splitByListed([vorlageHit], [{ key: 'law-BGBl. I Nr. 22/2026', to: '/bund/vorlagen/XXVIII/405' }])
    expect(extra).toEqual([])
    expect(inList).toBe(1)
    expect(listedKeyOf.get(vorlageHit)).toBe('law-BGBl. I Nr. 22/2026')
    expect(splitByListed([vorlageHit], [{ key: 'x', to: '/bund/vorlagen/XXVIII/406' }]).extra).toEqual([vorlageHit])
  })

  it('keeps a hit no row carries as a row of its own', () => {
    const outside = hit(999)
    const { extra, inList } = splitByListed([outside, hit(101)], listed)
    expect(extra).toEqual([outside])
    expect(inList).toBe(1)
  })
})

/** BGBl. I Nr. 14/2026 from Initiativantrag 667/A (RIS, read 09.11.2026). */
function law(overrides: Partial<LawWithoutBegutachtung> = {}): LawWithoutBegutachtung {
  return {
    bgblNumber: 'BGBl. I Nr. 14/2026',
    bgblDate: '2026-03-31',
    item: { kind: 'antrag', gp: 'XXVIII', inr: 667, citation: '667/A', parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/A/667' },
    title: 'Allgemeines Sozialversicherungsgesetz u.a., Änderung',
    consultation: 'none',
    committee: null,
    decidedAt: '2026-02-25',
    ...overrides,
  }
}

describe('viewOfLaw — a law without a Begutachtung', () => {
  it('names the item it came as, the procedural fact, and no Ressort', () => {
    const v = viewOfLaw(law())
    expect(v).toMatchObject({
      key: 'antrag-XXVIII-667',
      kindLabel: 'Initiativantrag',
      citation: '667/A',
      note: 'ohne Begutachtung',
      ministry: null,
      coMinistries: [],
      eu: null,
    })
    const rv = viewOfLaw(law({ item: { kind: 'rv', gp: 'XXVIII', inr: 253, citation: '253 d.B.', parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/253' } }))
    expect(rv.kindLabel).toBe('Regierungsvorlage')
    expect(rv.citation).toBe('253 d.B.')
  })

  it('says „Ausschussbegutachtung" where the committee consulted, never „ohne Begutachtung" (10.11.2026)', () => {
    const v = viewOfLaw(law({ consultation: 'committee', committee: { committee: 'Ausschuss für innere Angelegenheiten', date: '2025-09-04', invited: 58 } }))
    expect(v.note).toBe('Ausschussbegutachtung')
    expect(v.to).toBe('/bund/antraege/XXVIII/667')
    expect(viewOfLaw(law()).note).toBe('ohne Begutachtung')
    const open = viewOfVorlage(vorlage({ consultation: { kind: 'committee' } }))
    expect(open.note).toBe('Ausschussbegutachtung')
    expect(open.to).toBe('/bund/vorlagen/XXVIII/594')
  })

  it('states the class of a law no draft row holds, in /zahlen\'s words, and links its item (10.12.2026)', () => {
    const { consultation: _c, committee: _m, ...rest } = law({ item: { kind: 'rv', gp: 'XXVIII', inr: 405, citation: '405 d.B.', parliamentUrl: '' } })
    const unknown = viewOfLaw({ ...rest, consultation: 'unknown', committee: null })
    expect(unknown.note).toBe('Begutachtung nicht feststellbar')
    expect(unknown.to).toBe('/bund/vorlagen/XXVIII/405')
    expect(viewOfLaw({ ...rest, consultation: 'exempt', committee: null }).note).toBe('Budgetverfahren')
  })

  it('links to the item’s own page (10.11.2026)', () => {
    const v = viewOfLaw(law())
    expect(v.to).toBe('/bund/antraege/XXVIII/667')
    expect(v.href).toBeNull()
    expect(viewOfLaw(law({ item: { kind: 'rv', gp: 'XXVIII', inr: 253, citation: '253 d.B.', parliamentUrl: '' } })).to).toBe('/bund/vorlagen/XXVIII/253')
  })

  it('names and links a law from a committee\'s motion as an Ausschussantrag (14.11.2026)', () => {
    const v = viewOfLaw(law({ item: { kind: 'ausschussantrag', gp: 'XXVIII', inr: 14, citation: '14 d.B.', parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/14' } }))
    expect(v).toMatchObject({ to: '/bund/ausschussantraege/XXVIII/14', href: null, kindLabel: 'Ausschussantrag', citation: '14 d.B.', note: 'ohne Begutachtung', ministry: null })
  })

  it('names and links an open committee\'s motion as what it is', () => {
    const v = viewOfVorlage(vorlage({ kind: 'ausschussantrag', citation: '365 d.B.', parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/365', consultation: { kind: 'unknown' }, date: '2025-12-09' }))
    expect(v).toMatchObject({ to: '/bund/ausschussantraege/XXVIII/365', kindLabel: 'Ausschussantrag', note: null, newLabel: null })
    expect(viewOfVorlage(vorlage({ kind: 'ausschussantrag', date: daysAgo(0) })).newLabel).toBe('Neu: Ausschussantrag')
  })

  it('states the Kundmachung the way an enacted draft does', () => {
    expect(viewOfLaw(law()).state).toEqual({ label: 'Kundgemacht', detail: 'BGBl. I Nr. 14/2026', day: '31.03.2026', tone: 'inactive', actionable: false })
    // The same words as a Ministerialentwurf at the station Bundesgesetzblatt.
    expect(viewOfLaw(law()).state).toEqual(outcomeView({ ...draft(), rvCitation: '1 d.B.', bgblNumber: 'Bundesgesetzblatt I Nr. 14/2026', bgblDate: law().bgblDate } as ClosedOutcome).state)
  })

  it('counts nothing, and claims neither „nicht gezählt" nor „nicht abrufbar"', () => {
    expect(viewOfLaw(law()).participation).toEqual({ kind: 'unasked' })
  })

  it('marks a Kundmachung of this week by the Bundesgesetzblatt\'s rule, and only then', () => {
    expect(viewOfLaw(law({ bgblDate: daysAgo(0) })).newLabel).toBe('Neu: Bundesgesetzblatt')
    expect(viewOfLaw(law({ bgblDate: daysAgo(NEW_ARRIVAL_DAYS + 1) })).newLabel).toBeNull()
  })

  it('goes through viewOfRow with its own key', () => {
    const [row] = draftRows([], [], [], [], [law()])
    expect(viewOfRow(row!)).toEqual(viewOfLaw(law()))
    expect(viewOfRow(row!).key).toBe(row!.key)
  })
})
