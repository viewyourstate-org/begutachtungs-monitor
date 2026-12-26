/**
 * The words and the views of the debates and the Parlamentskorrespondenz
 * at a step (`app/utils/parliamentRecord.ts`, 08.12.2026): in which
 * sub-section of „Im Parlament" each stands, what a debate's line says, and what
 * the credit line names.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { gapDe } from '../shared/utils/gaps'
import type { CorrespondenceArticle, ParliamentDebate } from '../shared/types'
import { assignArticles } from '../server/utils/parliament/correspondence'
import { readDebates } from '../server/utils/parliament/debates'
import type { RawVerlaufPhase } from '../server/utils/parliament/phases'
import { ARTICLES_SHOWN } from '../shared/utils/articlesShown'
import {
  articlesViewOf,
  debateFoldHeadingDe,
  dayRangeDe,
  debateGroupsOf,
  debateLeadDe,
  sittingDebateLabelDe,
  sittingGapPartsDe,
  sittingSummaryDe,
  debateSummaryDe,
  parliamentPartOf,
  placedByMonitor,
  protocolLabelDe,
  recordByPart,
  recordSources,
  speakerAffiliationDe,
  speakerNameCellDe,
  PARLIAMENT_RECORD_DE,
  recordSubjectDe,
  speechCountDe,
} from '../app/utils/parliamentRecord'

function content(name: string) {
  return (JSON.parse(readFileSync(new URL(`./fixtures/debatte/${name}.json`, import.meta.url), 'utf8')) as { content: { phase: RawVerlaufPhase[]; correspondence: [] } }).content
}

function article(date: string, title = date): CorrespondenceArticle {
  return { date, title, url: `https://www.parlament.gv.at/aktuelles/pk/${date}`, step: 'plenum-nr', placedBy: 'parlament' }
}

describe('the parts of „Im Parlament"', () => {
  // 1042 d.B. XXVII: the arrival and the committee in one part, each chamber's debate with its article.
  it('puts each debate and article in the part of its step (1042 d.B. XXVII)', () => {
    const c = content('XXVII-I-1042')
    const rows = recordByPart(readDebates(c.phase), assignArticles(c))
    expect(Object.keys(rows)).toEqual(['nationalrat', 'bundesrat', 'ausschuss'])
    expect(rows.ausschuss).toMatchObject({ debates: [] })
    expect(rows.ausschuss?.articles.map((a) => a.title)).toEqual(['Neu im Unterrichtsausschuss', 'Unterrichtsausschuss beschließt neue Hochschullehrgänge für Quereinstieg in die Elementarpädagogik'])
    expect([rows.nationalrat?.debates.length, rows.nationalrat?.articles.length]).toEqual([1, 1])
    expect([rows.bundesrat?.debates.length, rows.bundesrat?.articles.length]).toEqual([1, 1])
  })

  // An Antrag's first reading has a part of its own; an unplaced article „Weitere Meldungen".
  it('gives a first reading and an unplaced article parts of their own', () => {
    expect(parliamentPartOf('erste-lesung-nr')).toBe('erste-lesung')
    expect(parliamentPartOf('einlangen-nr')).toBe('ausschuss')
    expect(parliamentPartOf('ausschuss-br')).toBe('bundesrat')
    expect(parliamentPartOf(null)).toBe('meldungen')
    const c = content('XXVIII-I-530')
    expect(recordByPart([], assignArticles(c)).meldungen?.articles.map((a) => a.date)).toEqual(['2026-09-29'])
  })

  // Nothing to say, no part: an item not debated yet has no sentence about it.
  it('makes no part of nothing', () => {
    expect(recordByPart(undefined, undefined)).toEqual({})
    expect(recordByPart([], [])).toEqual({})
  })
})

describe('a debate in words', () => {
  const debate = readDebates(content('XXVII-I-1042').phase)[0]!

  it('says the debate once, counted as a whole', () => {
    expect(debateSummaryDe(debate)).toBe('Debatte am 14.10.2021 in der 127. Sitzung: 10 Wortmeldungen')
    expect(speechCountDe(1)).toBe('1 Wortmeldung')
    expect(debateLeadDe({ date: null, sitting: null })).toBe('Debatte')
  })

  // The Klub as the site names it, the Land in the Bundesrat; an unknown code left out.
  it('names the Klub and the Land, and no bare letter', () => {
    expect(speakerAffiliationDe({ club: 'V', land: null })).toBe('ÖVP')
    expect(speakerAffiliationDe({ club: 'S', land: 'St' })).toBe('SPÖ, Steiermark')
    expect(speakerAffiliationDe({ club: 'L', land: null })).toBe('Liberales Forum')
    expect(speakerAffiliationDe({ club: 'X', land: null })).toBeNull()
    expect(speakerAffiliationDe({ club: null, land: 'W' })).toBe('Wien')
  })

  // The step's fold names what it holds: one debate by its speeches, several by their number.
  it('heads the fold of a step’s debates', () => {
    const speeches = (n: number) => ({ speeches: Array.from({ length: n }, () => ({}) as never) })
    expect(debateFoldHeadingDe([speeches(6)])).toBe('Debatte (6 Wortmeldungen)')
    expect(debateFoldHeadingDe([speeches(1)])).toBe('Debatte (1 Wortmeldung)')
    expect(debateFoldHeadingDe([speeches(0)])).toBe('Debatte')
    expect(debateFoldHeadingDe([speeches(3), speeches(0)])).toBe('Debatten (2)')
  })

  // A name only beside the member's page; a cell that failed the check says so.
  it('names a speaker by the gate and says where the name was not taken', () => {
    expect(speakerNameCellDe({ name: 'Abg. A', personUrl: 'https://www.parlament.gv.at/person/1' })).toEqual({ text: 'Abg. A', href: 'https://www.parlament.gv.at/person/1' })
    expect(speakerNameCellDe({ name: null, personUrl: null })).toEqual({ text: 'Name nicht übernommen', href: null })
  })

  // The item's record not read: one gap under „Stand", in the lead word's convention, the item by its kind.
  it('words the gap of a Vorlage or a motion whose record could not be read', () => {
    expect(gapDe('unavailable', PARLIAMENT_RECORD_DE.recordUnread(recordSubjectDe()))).toBe('Gerade nicht abrufbar: der Verlauf des Parlaments zu dieser Vorlage; Abstimmungen, Debatten, Meldungen und Anhörung fehlen deshalb.')
    expect(recordSubjectDe('rv')).toBe('zu dieser Vorlage')
    for (const item of ['antrag', 'ausschussantrag', 'bundesratsantrag'] as const) {
      expect(gapDe('unavailable', PARLIAMENT_RECORD_DE.recordUnread(recordSubjectDe(item)))).toBe('Gerade nicht abrufbar: der Verlauf des Parlaments zu diesem Antrag; Abstimmungen, Debatten, Meldungen und Anhörung fehlen deshalb.')
    }
  })

  // The Bundesrat's „OF": a member without a Klub is said so, not left blank.
  it('says „ohne Klub" for a member without one', () => {
    expect(speakerAffiliationDe({ club: 'OF', land: 'W' })).toBe('ohne Klub, Wien')
    expect(speakerAffiliationDe({ club: 'OF', land: null })).toBe('ohne Klub')
    // „A": the speakers' tables' code for everyone without a Klub, on the Regierungsbank too.
    expect(speakerAffiliationDe({ club: 'A', land: null })).toBe('ohne Klub')
    expect(speakerAffiliationDe({ club: 'A', land: 'St' })).toBe('ohne Klub, Steiermark')
  })

  it('links the protocol by its page', () => {
    expect(protocolLabelDe({ page: 106 })).toBe('Protokoll, S. 106')
    expect(protocolLabelDe({ page: null })).toBe('Protokoll')
  })
})

describe('the articles of a step', () => {
  // The newest few, oldest first; the rest a link to the item's page at Parliament.
  it(`shows the newest ${ARTICLES_SHOWN} and counts the rest`, () => {
    const view = articlesViewOf(['2025-01-05', '2025-01-01', '2025-01-03', '2025-01-04', '2025-01-02'].map((d) => article(d)))
    expect(view.shown.map((a) => a.date)).toEqual(['2025-01-03', '2025-01-04', '2025-01-05'])
    expect(view.more).toBe(2)
    expect(articlesViewOf([article('2025-01-01')])).toEqual({ shown: [article('2025-01-01')], more: 0 })
  })
})

describe('the credit line', () => {
  // The Korrespondenz CC BY with its text, the protocols free works; the video is linked, no source.
  it('names each source by its terms, and never the videos', () => {
    const c = content('XXVII-I-1042')
    const sources = recordSources({ debates: readDebates(c.phase), articles: assignArticles(c) })
    expect(sources).toEqual([
      { what: 'Parlamentskorrespondenz', publisher: 'parlament', terms: 'cc-by' },
      { what: 'Stenographische Protokolle', publisher: 'parlament', terms: 'freies-werk' },
    ])
    expect(JSON.stringify(sources)).not.toContain('Video')
    expect(recordSources({ debates: [], articles: [] })).toEqual([])
  })

  // „Zuordnung" is claimed only where the monitor placed an article.
  it('claims the placing only where the monitor placed one', () => {
    expect(placedByMonitor(assignArticles(content('XXVII-I-1042')))).toBe(true)
    expect(placedByMonitor([article('2025-01-01')])).toBe(false)
  })
})

describe('several debates of one sitting', () => {
  const speech = { name: 'Abg. A', personUrl: 'https://www.parlament.gv.at/person/1', club: 'V', land: null, kind: 'Pro', protocol: [], videoUrl: null }
  const agenda = { url: 'https://www.parlament.gv.at/dokument/XXVIII/NRSITZ/91/TO_16928813.html', kind: 'tagesordnung' as const }
  function debate(date: string, sitting: number | null, n: number, step: ParliamentDebate['step'] = 'plenum-nr'): ParliamentDebate {
    return { step, date, sitting, speeches: Array.from({ length: n }, () => speech), protocol: [], agenda: sitting ? agenda : null }
  }

  // 495 d.B. XXVIII in small: one fold for the sitting, in Parliament's order.
  it('folds the debates of one sitting into one, and keeps other sittings apart', () => {
    const groups = debateGroupsOf([debate('2026-07-08', 91, 28), debate('2026-07-08', 91, 15), debate('2026-07-10', 91, 21), debate('2026-07-14', 92, 5)])
    expect(groups.map((g) => (g.kind === 'single' ? `single ${g.debate.sitting}` : `sitting ${g.sitting} × ${g.debates.length}`))).toEqual(['sitting 91 × 3', 'single 92'])
    const g = groups[0]!
    if (g.kind !== 'sitting') throw new Error('not a sitting')
    expect(sittingSummaryDe(g)).toBe('3 Debatten in der 91. Sitzung, 08. bis 10.07.2026: 64 Wortmeldungen')
    expect(g.debates.map((d, i) => sittingDebateLabelDe(i, d))).toEqual([
      'Debatte 1 · 08.07.2026 · 28 Wortmeldungen',
      'Debatte 2 · 08.07.2026 · 15 Wortmeldungen',
      'Debatte 3 · 10.07.2026 · 21 Wortmeldungen',
    ])
  })

  // A single debate, two sittings, or a debate without speeches: today's form.
  it('keeps a debate alone where it is alone in its sitting or has no speeches', () => {
    expect(debateGroupsOf([debate('2021-10-14', 127, 10)]).map((g) => g.kind)).toEqual(['single'])
    expect(debateGroupsOf([debate('2020-05-26', 32, 16), debate('2020-07-07', 43, 5)]).map((g) => g.kind)).toEqual(['single', 'single'])
    expect(debateGroupsOf([debate('2021-01-28', 921, 0, 'plenum-br'), debate('2021-01-28', 921, 0, 'plenum-br')]).map((g) => g.kind)).toEqual(['single', 'single'])
    expect(debateGroupsOf([debate('2021-01-28', null, 3), debate('2021-01-28', null, 3)]).map((g) => g.kind)).toEqual(['single', 'single'])
  })

  it('says the days as a range', () => {
    expect(dayRangeDe(['2026-07-08', '2026-07-08'])).toBe('08.07.2026')
    expect(dayRangeDe(['2026-07-10', '2026-07-08'])).toBe('08. bis 10.07.2026')
    expect(dayRangeDe(['2026-06-30', '2026-07-02'])).toBe('30.06. bis 02.07.2026')
    expect(dayRangeDe(['2025-12-30', '2026-01-02'])).toBe('30.12.2025 bis 02.01.2026')
    expect(dayRangeDe([null])).toBe('')
  })

  // The gap names what the monitor does not show and links where it stands.
  it('says the gap and links the agenda', () => {
    const join = (p: ReturnType<typeof sittingGapPartsDe>) => `${p.before}${p.link ?? ''}${p.after}`
    const doc = sittingGapPartsDe(91, agenda)
    expect([doc.link, doc.href]).toEqual(['Tagesordnung', agenda.url])
    expect(join(doc)).toBe('worüber jede dieser Debatten ging. Die Tagesordnung der 91. Sitzung nennt es.')
    const page = sittingGapPartsDe(931, { url: 'https://www.parlament.gv.at/gegenstand/BR/BRSITZ/931', kind: 'sitzung' })
    expect([page.link, join(page)]).toEqual(['931. Sitzung', 'worüber jede dieser Debatten ging. Die Tagesordnung der 931. Sitzung nennt es.'])
    expect(sittingGapPartsDe(91, null)).toMatchObject({ link: null, href: null })
  })
})
