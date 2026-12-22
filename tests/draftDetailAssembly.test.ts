import { describe, expect, it } from 'vitest'
import {
  assembleDraftDetail,
  motionReadOf,
  type DraftDetailInputs,
} from '../server/utils/parliament/draftDetailAssembly'
import type { EnactmentInfo, RisMapRow, StatementMeta } from '../shared/types'
import { draftSummary } from './helpers/builders'

/**
 * What a detail page says once every fetch has answered
 * (`server/utils/parliament/draftDetailAssembly.ts`).
 *
 * Four decisions are asserted here, and all four are about what the page
 * may CLAIM when something is missing — the half of this product that has
 * to be careful, because a false accusation is not recoverable and silence
 * is:
 *
 *  1. a failed list 142 degrades to the list-81 count, flagged;
 *  2. „bisher keine Regierungsvorlage" needs a period that links its drafts
 *     at all, so `chainCoverage` is `unknown` without the station map and
 *     `unlinked` only for a finished period in which not one draft moved;
 *  3. the second filing window closes with the Gesetzgebungsperiode,
 *     whatever upstream's flag still says;
 *  4. a Vorlage publishes its text twice and only one link may stand under
 *     the Kundmachung.
 *
 * Synthetic throughout — 88/ME's shape from `helpers/builders.ts`, and
 * organisation names that belong to nobody.
 */

const GP_XXVII_ENDED = { gp: 'XXVII', currentGp: 'XXVIII' }

function statement(over: Partial<StatementMeta> = {}): StatementMeta {
  return {
    citation: '1/SN-88/ME',
    date: '2026-03-20',
    submitterKind: 'organisation',
    submitterName: 'Muster GmbH',
    endorsements: 0,
    parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/SNME/1',
    ...over,
  }
}

function enactment(over: Partial<EnactmentInfo> = {}): EnactmentInfo {
  return {
    rvCitation: '2238 d.B.',
    rvUrl: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/2238',
    rvTextUrl: null,
    rvDate: '2026-06-01',
    furtherRv: [],
    bgblNumber: null,
    bgblRisUrl: null,
    amendedIn: null,
    committeeReport: null,
    plenaryAmendments: null,
    houseStatus: null,
    houseStatusText: null,
    vote: null,
    filingOpen: false,
    rvGpEnded: false,
    notPromulgated: null,
    successor: null,
    ...over,
  }
}

function inputs(over: Partial<DraftDetailInputs> = {}): DraftDetailInputs {
  return {
    gp: 'XXVIII',
    summary: draftSummary(),
    content: {},
    trace: [],
    currentGp: 'XXVIII',
    statements: { items: [], unlisted: 0, staleAsOf: null },
    risMap: null,
    stationMap: null,
    enactment: null,
    related: { predecessor: null, successor: null },
    ...over,
  }
}

describe('assembleDraftDetail — the statements number', () => {
  it('uses list 142 and keeps the list-81 counter beside it', () => {
    const detail = assembleDraftDetail(inputs({
      summary: draftSummary({ statementCount: 707 }),
      statements: { items: [statement(), statement({ submitterKind: 'person', submitterName: null })], unlisted: 0, staleAsOf: null },
    }))
    expect(detail.statements.total).toBe(2)
    expect(detail.statements.overviewTotal).toBe(707)
    expect(detail.statements.degraded).toBeUndefined()
    expect(detail.statements.organisations).toBe(1)
    expect(detail.statements.privatePersons).toBe(1)
  })

  /* The one place where the two upstream counts are allowed to be the same
   * number for different reasons: with list 142 gone, list 81's counter is
   * the only truth left, and it travels FLAGGED, because the breakdown
   * under it is not "all zero" but "unknown". */
  it('degrades to the list-81 count, flagged, when list 142 has nothing', () => {
    const detail = assembleDraftDetail(inputs({
      summary: draftSummary({ statementCount: 707 }),
      statements: null,
    }))
    expect(detail.statements).toEqual({
      total: 707,
      organisations: 0,
      privatePersons: 0,
      nonPublic: 0,
      organisationList: [],
      degraded: true,
    })
  })

  it('passes the staleness of a last-good aggregation through', () => {
    const detail = assembleDraftDetail(inputs({
      statements: { items: [statement()], unlisted: 0, staleAsOf: '2026-09-20T06:00:00.000Z' },
    }))
    expect(detail.statements.staleAsOf).toBe('2026-09-20T06:00:00.000Z')
    expect(detail.statements.degraded).toBeUndefined()
  })

  /* Above STATEMENTS_CAP (22.10.2026): the institutions were read, the rest
   * counted. The detail number is still the whole list's — the bar and the
   * share preview print `total` — and the overview line compares counter
   * with count, never counter with the rows that happened to be read. */
  it('keeps the whole count as the detail number above the cap', () => {
    const detail = assembleDraftDetail(inputs({
      summary: draftSummary({ statementCount: 106_183 }),
      statements: {
        items: [statement(), statement({ citation: '2/SN-88/ME', submitterKind: 'person', submitterName: null })],
        unlisted: 106_181,
        staleAsOf: null,
      },
    }))
    expect(detail.statements.total).toBe(106_183)
    expect(detail.statements.unlisted).toBe(106_181)
    expect(detail.statements.organisations).toBe(1)
    expect(detail.statements.privatePersons).toBe(1)
    expect(detail.statements.overviewTotal).toBe(detail.statements.total)
    expect(detail.statements.degraded).toBeUndefined()
  })

  it('never carries the list-81 counter as the detail number', () => {
    // `statementCount` is destructured away: one response, one statements
    // number, and the other one only ever as `overviewTotal`.
    const detail = assembleDraftDetail(inputs({ summary: draftSummary({ statementCount: 707 }) }))
    expect('statementCount' in detail).toBe(false)
  })
})

describe('assembleDraftDetail — what the page may claim about the chain', () => {
  it('says `unknown` when the station map is missing', () => {
    // Failed fetch or budget: nothing to judge by, so no claim.
    expect(assembleDraftDetail(inputs({ stationMap: null })).chainCoverage).toBe('unknown')
    expect(assembleDraftDetail(inputs({ ...GP_XXVII_ENDED, stationMap: null })).chainCoverage).toBe('unknown')
  })

  it('says `unlinked` only for a finished period in which nothing left the Begutachtung', () => {
    const stuck = {
      1: { station: 'begutachtung' as const, rvCitation: null, rvDate: null, bgblNumber: null, filingOpen: false },
      2: { station: 'begutachtung' as const, rvCitation: null, rvDate: null, bgblNumber: null, filingOpen: false },
    }
    expect(assembleDraftDetail(inputs({ ...GP_XXVII_ENDED, stationMap: stuck })).chainCoverage).toBe('unlinked')
    // The same map in a RUNNING period is not evidence of anything: early in
    // a GP every draft stands at its Begutachtung legitimately.
    expect(assembleDraftDetail(inputs({ stationMap: stuck })).chainCoverage).toBe('linked')
  })

  it('says `linked` as soon as one draft of the period reached a Vorlage', () => {
    const one = {
      1: { station: 'begutachtung' as const, rvCitation: null, rvDate: null, bgblNumber: null, filingOpen: false },
      2: { station: 'rv' as const, rvCitation: '2238 d.B.', rvDate: '2026-06-01', bgblNumber: null, filingOpen: true },
    }
    expect(assembleDraftDetail(inputs({ ...GP_XXVII_ENDED, stationMap: one })).chainCoverage).toBe('linked')
  })

  it('marks a draft of a finished period as such', () => {
    expect(assembleDraftDetail(inputs(GP_XXVII_ENDED)).gpEnded).toBe(true)
    expect(assembleDraftDetail(inputs()).gpEnded).toBe(false)
  })
})

describe('assembleDraftDetail — the second filing window', () => {
  /* A Vorlage that lapsed with its Gesetzgebungsperiode takes nothing,
   * whatever a stale upstream flag says. The flag itself is read in
   * `enactmentOf`; what this file guards is that a finished period is never
   * shown as open. */
  it('is closed once the period has ended', () => {
    const detail = assembleDraftDetail(inputs({
      ...GP_XXVII_ENDED,
      enactment: enactment({ filingOpen: false }),
    }))
    expect(detail.gpEnded).toBe(true)
    expect(detail.enactment?.filingOpen).toBe(false)
  })

  it('stays open in a running period', () => {
    const detail = assembleDraftDetail(inputs({ enactment: enactment({ filingOpen: true }) }))
    expect(detail.gpEnded).toBe(false)
    expect(detail.enactment?.filingOpen).toBe(true)
  })
})

describe('assembleDraftDetail — the Vorlage’s text', () => {
  /** Upstream titles the Vorlage's own text „Gesetzestext"; `mapTextEvolution` renames it. */
  const rvDocuments = (links: string[]) => ({
    statements: {
      documents: [{
        title: 'Gesetzestext',
        documents: links.map((link) => ({ link, type: link.endsWith('.pdf') ? 'PDF' : 'HTML' })),
      }],
    },
  })

  it('prefers the PDF where the Vorlage published both', () => {
    const detail = assembleDraftDetail(inputs({
      content: rvDocuments([
        'https://www.parlament.gv.at/dokument/XXVIII/I/2238/fname_000001.html',
        'https://www.parlament.gv.at/dokument/XXVIII/I/2238/fname_000001.pdf',
      ]),
      enactment: enactment(),
    }))
    expect(detail.enactment?.rvTextUrl).toBe(
      'https://www.parlament.gv.at/dokument/XXVIII/I/2238/fname_000001.pdf')
  })

  it('takes the HTML when that is all there is', () => {
    const detail = assembleDraftDetail(inputs({
      content: rvDocuments(['https://www.parlament.gv.at/dokument/XXVIII/I/2238/fname_000001.html']),
      enactment: enactment(),
    }))
    expect(detail.enactment?.rvTextUrl).toEqual(expect.stringContaining('.html'))
  })

  it('leaves it null where the Vorlage published no text', () => {
    expect(assembleDraftDetail(inputs({ enactment: enactment() })).enactment?.rvTextUrl).toBeNull()
  })

  /* The RV's text is `enactment.rvTextUrl`, where the comparison offers it.
   * Listing it in `textEvolution` too put the same link under two headings. */
  it('keeps the Vorlage out of the later-stations list', () => {
    const detail = assembleDraftDetail(inputs({
      content: {
        statements: {
          documents: [
            { title: 'Gesetzestext', documents: [{ link: 'https://www.parlament.gv.at/a.pdf', type: 'PDF' }] },
            { title: 'Geändert im Ausschuss', documents: [{ link: 'https://www.parlament.gv.at/b.pdf', type: 'PDF' }] },
          ],
        },
      },
      enactment: enactment(),
    }))
    expect(detail.textEvolution.map((d) => d.title)).toEqual(['Geändert im Ausschuss'])
    expect(detail.enactment?.rvTextUrl).toBe('https://www.parlament.gv.at/a.pdf')
  })
})

describe('assembleDraftDetail — the enrichments that may simply be absent', () => {
  it('carries no RIS row when the join failed or ran past its budget', () => {
    expect(assembleDraftDetail(inputs({ risMap: null })).risDraft).toBeNull()
  })

  it('picks this draft’s row out of the period’s map', () => {
    const rows = [{ inr: 1, citation: '1/ME' }, { inr: 88, citation: '88/ME' }] as RisMapRow[]
    expect(assembleDraftDetail(inputs({ risMap: { rows } })).risDraft?.citation).toBe('88/ME')
    // A period whose map holds no row for this draft claims no RIS record.
    expect(assembleDraftDetail(inputs({ risMap: { rows: [rows[0]!] } })).risDraft).toBeNull()
  })

  /* 28.11.2026: the Frist counts from the ministry's start in RIS, taken from
     the same map row as `risDraft`. */
  it('sets `fristStart` from the map row, and leaves it absent without one', () => {
    const rows = [{ inr: 1, citation: '1/ME', risBeginn: '2025-01-01' }, { inr: 88, citation: '88/ME', risBeginn: '2025-06-18' }] as RisMapRow[]
    const withRis = assembleDraftDetail(inputs({ risMap: { rows } }))
    expect(withRis.fristStart).toBe('2025-06-18')
    expect(withRis.arrivedAt).toBe(draftSummary().arrivedAt)
    // The join failed or ran past its budget.
    expect('fristStart' in assembleDraftDetail(inputs({ risMap: null }))).toBe(false)
    // No row for this draft, or a row without a start.
    expect('fristStart' in assembleDraftDetail(inputs({ risMap: { rows: [rows[0]!] } }))).toBe(false)
    expect('fristStart' in assembleDraftDetail(inputs({ risMap: { rows: [{ ...rows[1]!, risBeginn: null }] } }))).toBe(false)
  })

  it('keeps the list row it was handed', () => {
    const detail = assembleDraftDetail(inputs())
    expect(detail.citation).toBe('88/ME')
    expect(detail.ministryCode).toBe('BMF')
    // No parenthesised or comma-suffixed Kurztitel in 88/ME's title, so
    // there is no speaking name to derive — null, never the full title.
    expect(detail.shortTitle).toBeNull()
    expect(assembleDraftDetail(inputs({
      summary: draftSummary({ title: 'Bundesgesetz, mit dem das Ökostromgesetz geändert wird (Ökostromgesetz-Novelle)' }),
    })).shortTitle).toBe('Ökostromgesetz-Novelle')
  })
})

describe('assembleDraftDetail — „genannt" (14.11.2026)', () => {
  const named = {
    rv: { gp: 'XXVIII', inr: 298, citation: '298 d.B.', url: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/298', date: '2025-11-18' },
    explanationsUrl: 'https://www.parlament.gv.at/dokument/XXVIII/I/298/fnameorig_1722549.html',
    quote: 'Stärkung der Selbstbestimmung von unmündigen Mädchen an Schulen mittels Einführung eines Kopftuchverbots.',
    daysAfterFrist: 26,
    linkedDrafts: [{ gp: 'XXVIII', inr: 54, citation: '54/ME', title: 'Schulunterrichtsgesetz, Pflichtschulerhaltungs-Grundsatzgesetz u.a., Änderung' }],
  }
  const linkedMap = { 1: { station: 'rv' as const, rvCitation: '1 d.B.', rvDate: null, bgblNumber: null, filingOpen: false } }

  it('passes the index entry through for a closed draft without Vorlage in a period whose links exist', () => {
    const d = assembleDraftDetail(inputs({ summary: draftSummary({ active: false }), stationMap: linkedMap, namedIndex: { [draftSummary().inr]: named } }))
    expect(d.namedInRv).toBe(named)
  })

  it('withholds it beside a successor, without the period\'s links, and without the index', () => {
    const base = { summary: draftSummary({ active: false }), stationMap: linkedMap, namedIndex: { [draftSummary().inr]: named } }
    const successor = { gp: 'XXVIII', inr: 99, citation: '99/ME', title: 't', arrivedAt: '2026-01-01', deadline: null, hasRv: null }
    expect(assembleDraftDetail(inputs({ ...base, related: { predecessor: null, successor } })).namedInRv).toBeNull()
    expect(assembleDraftDetail(inputs({ ...base, stationMap: null })).namedInRv).toBeNull()
    expect(assembleDraftDetail(inputs({ ...base, namedIndex: null })).namedInRv).toBeNull()
  })
})

describe('assembleDraftDetail — the topics (03.12.2026)', () => {
  it('reads them from the draft\'s own record: the labels, or `[]` before Parliament tags it', () => {
    const tagged = { topics: { rendertype: 'bubbles', data: { bubbles: [{ label: 'Bildung', link: '/suche?thema=Bildung' }] } } }
    expect(assembleDraftDetail(inputs({ content: tagged })).topics).toEqual(['Bildung'])
    expect(assembleDraftDetail(inputs({ content: {} })).topics).toEqual([])
  })

  it('leaves them out where the record\'s `topics` cannot be read: unknown, never untagged', () => {
    expect(assembleDraftDetail(inputs({ content: { topics: ['Bildung'] } }))).not.toHaveProperty('topics')
  })
})

describe('assembleDraftDetail — the other drafts the same motion carries (05.12.2026)', () => {
  const motion = { citation: '970/A', inr: 970, title: 'Gewaltschutzgesetz 2019', einlangen: '2019-07-03', bgblNumber: 'Bundesgesetzblatt I Nr. 105/2019' }
  const path = (draftShare: number) => ({ motion, draftShare, motionShare: 0.4, duringFrist: false })
  const routes = (paths: Record<number, ReturnType<typeof path>>) => ({
    paths,
    checkedThrough: null,
    unreadable: { drafts: new Set<number>(), motions: { initiativantrag: new Set<number>(), ausschussantrag: new Set<number>() } },
  })
  const of = (inr: number, paths: Record<number, ReturnType<typeof path>>, over: Partial<DraftDetailInputs> = {}) =>
    assembleDraftDetail(inputs({ gp: 'XXVI', summary: draftSummary({ gp: 'XXVI', inr }), routes: routes(paths), ...over })).motionAlsoCarries

  it('carries the issue day of the motion\'s Kundmachung onto its path (18.12.2026)', () => {
    const detail = (over: Partial<DraftDetailInputs>) =>
      assembleDraftDetail(inputs({ gp: 'XXVI', summary: draftSummary({ gp: 'XXVI', inr: 158 }), routes: routes({ 158: path(0.95) }), ...over }))
    expect(detail({ motionBgblDate: '2019-10-29' }).motionPath?.motion.bgblDate).toBe('2019-10-29')
    expect(detail({}).motionPath?.motion.bgblDate).toBeNull()
  })

  it('names the others, by number, not the draft itself', () => {
    expect(of(158, { 155: path(0.94), 158: path(0.95), 159: path(1) })).toEqual([{ gp: 'XXVI', inr: 155 }, { gp: 'XXVI', inr: 159 }])
  })
  it('leaves out a draft the motion carries only a part of: „enthält auch" would claim too much', () => {
    expect(of(158, { 146: path(0.1), 158: path(0.95) })).toEqual([])
  })
  it('names none beside a Regierungsvorlage, where the draft has no motion route', () => {
    expect(of(158, { 155: path(0.94), 158: path(0.95) }, { enactment: enactment() })).toEqual([])
  })
})

/* The record of the motion that carries a draft whole (22.12.2026,
 * `motionRecordOf`): the page follows it into „Im Parlament" and „Im
 * Bundesgesetzblatt" only where the rail moves the draft's stations. */
describe('assembleDraftDetail — the motion\'s record (22.12.2026)', () => {
  const motion = { citation: '2173/A', inr: 2173, title: 'Muster-Gesetz', einlangen: '2022-01-20', bgblNumber: 'Bundesgesetzblatt I Nr. 22/2022' }
  const path = (draftShare: number, route?: 'ausschussantrag') => ({ motion, draftShare, motionShare: 0.9, duringFrist: false, ...(route ? { route } : {}) })
  const routes = (p: ReturnType<typeof path>) => ({
    paths: { 164: p },
    checkedThrough: null,
    unreadable: { drafts: new Set<number>(), motions: { initiativantrag: new Set<number>(), ausschussantrag: new Set<number>() } },
  })
  const versions = {
    statements: {
      documents: [
        { title: 'Gesetzestext (Arbeitsdokument ParlDion)', documents: [{ link: '/dokument/XXVII/A/2173/a.pdf', type: 'PDF' }] },
        { title: 'Geändert im Ausschuss', documents: [{ link: '/dokument/XXVII/I/1300/b.pdf', type: 'PDF' }] },
      ],
    },
  }
  const read = (over: Partial<EnactmentInfo> = {}, content: object | null = versions) => ({
    kind: 'initiativantrag' as const,
    enactment: enactment({ rvCitation: '2173/A', rvUrl: 'https://www.parlament.gv.at/gegenstand/XXVII/A/2173', bgblNumber: 'Bundesgesetzblatt I Nr. 22/2022', bgblRisUrl: 'https://www.ris.bka.gv.at/x', ...over }),
    content,
  })
  const of = (over: Partial<DraftDetailInputs>) =>
    assembleDraftDetail(inputs({ gp: 'XXVII', summary: draftSummary({ gp: 'XXVII', inr: 164, active: false }), routes: routes(path(0.9)), ...over })).motionRecord

  it('keeps the motion\'s record with Parliament\'s versions after its own text, as its page lists them', () => {
    const r = of({ motionRead: read() })
    expect(r?.kind).toBe('initiativantrag')
    expect(r?.enactment.bgblRisUrl).toBe('https://www.ris.bka.gv.at/x')
    expect(r?.textEvolution.map((d) => d.title)).toEqual(['Geändert im Ausschuss'])
  })

  it('has none for a partial match, beside a Vorlage, while the Frist runs, or for a motion of the other kind', () => {
    expect(of({ routes: routes(path(0.25)), motionRead: read() })).toBeNull()
    expect(of({ enactment: enactment(), motionRead: read() })).toBeNull()
    expect(assembleDraftDetail(inputs({ gp: 'XXVII', summary: draftSummary({ gp: 'XXVII', inr: 164, active: true }), routes: routes(path(0.9)), motionRead: read() })).motionRecord).toBeNull()
    expect(of({ routes: routes(path(0.9, 'ausschussantrag')), motionRead: read() })).toBeNull()
    expect(of({})).toBeNull()
  })

  /* A record not readable just now: „Im Parlament" says so, and the
   * Kundmachung the route proved (RIS's record of the law) still stands. */
  it('keeps the route\'s Kundmachung, without RIS\'s link, where the record could not be read', () => {
    const r = of({ motionRead: read({ rvRecordUnread: true, bgblNumber: null, bgblRisUrl: null }, null), motionBgblDate: '2022-03-01' })
    expect(r?.enactment).toMatchObject({ rvRecordUnread: true, bgblNumber: 'Bundesgesetzblatt I Nr. 22/2022', bgblRisUrl: null, bgblDate: '2022-03-01' })
    expect(r?.textEvolution).toEqual([])
  })

  /* The record read for the text list failed and the enactment's own read
   * did not: no empty list of versions without a word (`motionReadOf`). */
  it('calls the record unread where the read for its text list failed, whatever the enactment\'s own read did', () => {
    const own = read()
    const m = motionReadOf('initiativantrag', own.enactment, null)
    expect(m.enactment.rvRecordUnread).toBe(true)
    expect(m.content).toBeNull()
    expect(motionReadOf('initiativantrag', own.enactment, versions).enactment.rvRecordUnread).toBeFalsy()
    expect(motionReadOf('initiativantrag', { ...own.enactment, rvRecordUnread: true }, versions).content).toBeNull()
  })

  /* An Antrag that is this one draft (22.12.2026, `soleCarriedDraft`): its
   * page leads here, so its own things come along; for a bundle or a motion
   * mostly of other laws they stay on its page. */
  it('brings the Antrag\'s own things only where the Antrag is this one draft', () => {
    const own = { parliamentUrl: 'https://www.parlament.gv.at/gegenstand/XXVII/A/2173', moverClubs: ['ÖVP', 'GRÜNE'], documents: [] }
    const withOwn = { ...read(), own }
    expect(of({ motionRead: withOwn })?.folded).toEqual(own)
    // Another draft in the same motion, even in part: a bundle keeps its page.
    const bundle = { ...routes(path(0.9)), paths: { 164: path(0.9), 165: path(0.3) } }
    expect(of({ routes: bundle, motionRead: withOwn })?.folded).toBeNull()
    // Most of the motion is other law (983/A XXVI: 0,39).
    const mostlyOther = { ...routes(path(0.9)), paths: { 164: { ...path(0.9), motionShare: 0.39 } } }
    expect(of({ routes: mostlyOther, motionRead: withOwn })?.folded).toBeNull()
    // A record that could not be read brings nothing (and its page stays).
    expect(motionReadOf('initiativantrag', withOwn.enactment, null, own).own).toBeNull()
  })
})
