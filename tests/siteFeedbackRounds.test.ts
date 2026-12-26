import { describe, expect, it } from 'vitest'
import realEntries from '../shared/data/site-feedback-entries.json'
import realGroups from '../shared/data/site-feedback-groups.json'
import realChanges from '../shared/data/site-changes.json'
import { todayIso } from '../shared/utils/format'
import { isSectionClaim } from '../shared/utils/sectionClaims'
import { SITE_FEEDBACK_KEEP_DAYS } from '../shared/utils/siteFeedback'
import { isSitePage } from '../shared/utils/sitePages'
import { SITE_CHANGE_TITLE_MAX, SITE_FEEDBACK_STATUSES, type SiteChangesFile, type SiteFeedbackEntriesFile, type SiteFeedbackGroupsFile } from '../shared/utils/siteFeedbackData'
import {
  isDay,
  lastDayOfMonth,
  SITE_FEEDBACK_ROUND_EARLY_DAYS,
  siteFeedbackAnswerMonths,
  siteFeedbackByStatus,
  siteChangesList,
  siteFeedbackEntriesByMonth,
  siteFeedbackInMonth,
  siteFeedbackProblems,
  siteFeedbackRoundFigures,
  siteFeedbackState,
  siteFeedbackView,
} from '../shared/utils/siteFeedbackRounds'
import { dayMonthLabelDe, monthLabelDe, pageNameDe, SITE_CHANGES_DE, SITE_FEEDBACK_ANSWER_HEADING_DE, SITE_FEEDBACK_FIGURES_DE, SITE_FEEDBACK_LIST_DE, SITE_FEEDBACK_STATUS_DE, siteFeedbackShowsExpired, siteFeedbackStateDe } from '../app/utils/siteFeedbackPage'
// Made up for these tests, not a real round: tests/fixtures/site-feedback/README.md.
import fixtureEntries from './fixtures/site-feedback/entries.json'
import fixtureGroups from './fixtures/site-feedback/groups.json'
import fixtureChanges from './fixtures/site-feedback/changes.json'

/** A fresh copy each time, so a test can break one field without touching the next. */
const entries = (): SiteFeedbackEntriesFile => structuredClone(fixtureEntries) as SiteFeedbackEntriesFile
const groups = (): SiteFeedbackGroupsFile => structuredClone(fixtureGroups) as SiteFeedbackGroupsFile
const changes = (): SiteChangesFile => structuredClone(fixtureChanges) as SiteChangesFile
const NO_CHANGES: SiteChangesFile = { changes: [] }
/** The fixtures' rounds end with October 2026; on this day November's is not due yet. */
const TODAY = '2026-11-30'

describe('the real data files', () => {
  // This test checks every round before it ships: it runs over the files
  // the page reads, against the day it runs.
  it('have no problems today', () => {
    expect(siteFeedbackProblems(realEntries as SiteFeedbackEntriesFile, realGroups as SiteFeedbackGroupsFile, realChanges as SiteChangesFile, todayIso())).toEqual([])
  })

  /* 02.12.2026. A page and a claim are published as sent, so each must be
   * the site's own: the reading tool keeps nothing else (`publishedParts`),
   * and this holds an entry changed by hand to the same rule. If a page or a
   * claim word has since left the site, take the field out of the entry. */
  it('carry no page and no claim but the site\'s own', () => {
    for (const e of (realEntries as SiteFeedbackEntriesFile).entries) {
      if (e.page !== undefined) expect(isSitePage(e.page), `${e.id}: page ${e.page}`).toBe(true)
      if (e.claim !== undefined) expect(isSectionClaim(e.claim), `${e.id}: claim ${e.claim}`).toBe(true)
    }
  })
})

describe('months and days', () => {
  it('knows the last day of a month, leap years included', () => {
    expect(lastDayOfMonth('2026-11')).toBe('2026-11-30')
    expect(lastDayOfMonth('2026-12')).toBe('2026-12-31')
    expect(lastDayOfMonth('2027-02')).toBe('2027-02-28')
    expect(lastDayOfMonth('2028-02')).toBe('2028-02-29')
  })

  it('takes only days that exist', () => {
    expect(isDay('2026-11-30')).toBe(true)
    expect(isDay('2026-02-30')).toBe(false)
    expect(isDay('2026-13-01')).toBe(false)
    expect(isDay('30.11.2026')).toBe(false)
  })
  it('names months in Austrian German', () => {
    expect(monthLabelDe('2027-01')).toBe('Jänner 2027')
    expect(monthLabelDe('2026-11')).toBe('November 2026')
    expect(dayMonthLabelDe('2026-10-31')).toBe('Oktober 2026')
    expect(dayMonthLabelDe('2027-01-01')).toBe('Jänner 2027')
  })
})

describe('the state line', () => {
  it('names the month of the last round and nothing else', () => {
    const state = siteFeedbackState(groups(), TODAY)
    expect(state).toEqual({ kind: 'current', lastRound: { month: '2026-10', published: '2026-10-31' } })
    expect(siteFeedbackStateDe(state)).toBe('Letzte Auswertung: Oktober 2026')
  })

  it('says the same when a later month has ended without its round', () => {
    expect(siteFeedbackStateDe(siteFeedbackState(groups(), '2026-12-01'))).toBe('Letzte Auswertung: Oktober 2026')
    expect(siteFeedbackStateDe(siteFeedbackState(groups(), '2027-01-05'))).toBe('Letzte Auswertung: Oktober 2026')
  })

  it('names the newest round, whatever the order in the file', () => {
    const g = groups()
    g.rounds = [...g.rounds].reverse()
    expect(siteFeedbackStateDe(siteFeedbackState(g, TODAY))).toBe('Letzte Auswertung: Oktober 2026')
  })

  it('announces the first round only while its month runs', () => {
    const g = groups()
    g.collectingSince = '2026-11-03'
    g.rounds = []
    expect(siteFeedbackState(g, '2026-11-30')).toEqual({ kind: 'first-pending', firstMonth: '2026-11' })
    expect(siteFeedbackStateDe(siteFeedbackState(g, '2026-11-30'))).toBe(
      'Noch ist keine Auswertung erschienen. Die erste erscheint Ende November 2026.',
    )
    expect(siteFeedbackState(g, '2026-12-01')).toEqual({ kind: 'none' })
    expect(siteFeedbackStateDe(siteFeedbackState(g, '2026-12-01'))).toBe(
      'Noch ist keine Auswertung erschienen. Sie erscheint einmal im Monat.',
    )
  })

  it('says no round has appeared before the form is live', () => {
    const empty: SiteFeedbackGroupsFile = { collectingSince: null, rounds: [], groups: [] }
    expect(siteFeedbackState(empty, TODAY)).toEqual({ kind: 'none' })
    expect(siteFeedbackStateDe({ kind: 'none' })).toBe(
      'Noch ist keine Auswertung erschienen. Sie erscheint einmal im Monat.',
    )
  })
})

describe('the figures of each round', () => {
  it('stand newest first, read counting kept and dropped', () => {
    expect(siteFeedbackRoundFigures(entries(), groups())).toEqual([
      { month: '2026-10', published: '2026-10-31', read: 4, dropped: 1, expired: 0 },
      { month: '2026-09', published: '2026-09-30', read: 4, dropped: 0, expired: 1 },
      { month: '2026-08', published: '2026-08-31', read: 5, dropped: 2, expired: 0 },
    ])
  })

  it('read zero for a round whose month has no record', () => {
    const e = entries()
    e.months = e.months.filter((m) => m.month !== '2026-10')
    expect(siteFeedbackRoundFigures(e, groups())[0]).toEqual({ month: '2026-10', published: '2026-10-31', read: 0, dropped: 0, expired: 0 })
  })

  it('show the unread ones once a month had any, for every month', () => {
    const f = { month: '2026-09', published: '2026-09-30', read: 4, dropped: 1 }
    expect(siteFeedbackShowsExpired([{ ...f, expired: 0 }])).toBe(false)
    expect(siteFeedbackShowsExpired([{ ...f, expired: 0 }, { ...f, expired: 1 }])).toBe(true)
    expect(SITE_FEEDBACK_FIGURES_DE.expiredNote).toContain(`${SITE_FEEDBACK_KEEP_DAYS} Tagen`)
  })
})

describe('pageNameDe', () => {
  it('names a page of the site and keeps the address of one without a name', () => {
    expect(pageNameDe('/zahlen')).toBe('„Begutachtung im Bund in Zahlen“')
    expect(pageNameDe('/zahlen/')).toBe('„Begutachtung im Bund in Zahlen“')
    expect(pageNameDe('/zahlen#frist')).toBe('„Begutachtung im Bund in Zahlen“')
    expect(pageNameDe('/')).toBe('„Startseite“')
    expect(pageNameDe('/bund/entwuerfe/XXVIII/166')).toBe('/bund/entwuerfe/XXVIII/166')
    expect(pageNameDe('/constructor')).toBe('/constructor')
  })

  it('knows the lists by their addresses of today; `formerPaths.test.ts` keeps an old one out of the data', () => {
    expect(pageNameDe('/bund/entwuerfe')).toBe('„Entwürfe des Bundes“')
    expect(pageNameDe('/eu-recht')).toBe('„EU-Recht in Österreich“')
    // A Land's list by its H1 (26.12.2026): until then the bare address stood there.
    expect(pageNameDe('/laender/burgenland')).toBe('„Entwürfe des Landes Burgenland“')
    expect(pageNameDe('/laender/atlantis')).toBe('/laender/atlantis')
  })
})

describe('concerns by status', () => {
  it('know three answers, in this order, under these headings', () => {
    expect(SITE_FEEDBACK_STATUSES).toEqual(['umgesetzt', 'offen', 'nicht-geplant'])
    expect(SITE_FEEDBACK_STATUSES.map((s) => SITE_FEEDBACK_STATUS_DE[s])).toEqual(['Umgesetzt', 'Vorgemerkt', 'Derzeit nicht geplant'])
    // The headline over the answer's sentence: none under „Vorgemerkt" (02.12.2026).
    expect(SITE_FEEDBACK_STATUSES.map((s) => SITE_FEEDBACK_ANSWER_HEADING_DE[s])).toEqual(['Was daraus wurde', null, 'Warum nicht'])
    expect(siteFeedbackByStatus(entries(), groups(), changes()).map((b) => b.status)).toEqual(['umgesetzt', 'offen', 'nicht-geplant'])
  })

  it('keep a status without a concern, as a tab that counts none', () => {
    const g = groups()
    g.groups = g.groups.filter((x) => x.status !== 'offen')
    expect(siteFeedbackByStatus(entries(), g, changes()).map((b) => [b.status, b.groups.length])).toEqual([['umgesetzt', 1], ['offen', 0], ['nicht-geplant', 1]])
  })

  it('stand most recently decided first within a status, never by how often they were named', () => {
    const g = groups()
    for (const x of g.groups) { x.status = 'offen'; x.since ??= '2026-10-31' }
    const order = siteFeedbackByStatus(entries(), g, NO_CHANGES)[1]!.groups.map((v) => v.group.id)
    // Two share 2026-10-31; the id breaks the tie so the order never flickers.
    expect(order).toEqual(['abkuerzung-me', 'suche-landesgesetze', 'benachrichtigung-mail', 'spalte-frist'])
  })

  it('carry their rewrites newest first', () => {
    const umgesetzt = siteFeedbackByStatus(entries(), groups(), changes())[0]!
    expect(umgesetzt.groups[0]!.entries.map((e) => e.id)).toEqual(['f-2026-10-001', 'f-2026-09-002', 'f-2026-08-001'])
  })

  it('offer the months an answer on the page was given in, newest first', () => {
    expect(siteFeedbackAnswerMonths(siteFeedbackByStatus(entries(), groups(), changes()))).toEqual(['2026-10', '2026-09', '2026-08'])
    expect(siteFeedbackAnswerMonths([])).toEqual([])
  })

  it('narrow to the month of the answer under every status at once', () => {
    const blocks = siteFeedbackByStatus(entries(), groups(), changes())
    const ids = (month: string) => siteFeedbackInMonth(blocks, month).map((b) => b.groups.map((v) => v.group.id))
    expect(ids('2026-10')).toEqual([['abkuerzung-me'], ['suche-landesgesetze'], []])
    expect(ids('2026-09')).toEqual([[], [], ['benachrichtigung-mail']])
    expect(ids('')).toEqual([['abkuerzung-me'], ['suche-landesgesetze', 'spalte-frist'], ['benachrichtigung-mail']])
  })

  it('say which tab has none, and in which month', () => {
    expect(SITE_FEEDBACK_LIST_DE.empty('offen', '')).toBe('Kein Anliegen unter „Vorgemerkt“')
    expect(SITE_FEEDBACK_LIST_DE.empty('nicht-geplant', '2026-10')).toBe('Kein Anliegen unter „Derzeit nicht geplant“ im Oktober 2026')
  })

  it('group rewrites by month, newest month first, keeping the order within a month', () => {
    const umgesetzt = siteFeedbackByStatus(entries(), groups(), changes())[0]!
    expect(siteFeedbackEntriesByMonth(umgesetzt.groups[0]!.entries).map((m) => [m.month, m.entries.map((e) => e.id)])).toEqual([
      ['2026-10', ['f-2026-10-001']],
      ['2026-09', ['f-2026-09-002']],
      ['2026-08', ['f-2026-08-001']],
    ])
    // Out of order in, newest month first out; within a month the order given.
    const e = entries().entries
    const mixed = [e.find((x) => x.id === 'f-2026-08-002')!, e.find((x) => x.id === 'f-2026-11-002')!, e.find((x) => x.id === 'f-2026-08-001')!, e.find((x) => x.id === 'f-2026-11-001')!]
    expect(siteFeedbackEntriesByMonth(mixed).map((m) => [m.month, m.entries.map((x) => x.id)])).toEqual([
      ['2026-11', ['f-2026-11-002', 'f-2026-11-001']],
      ['2026-08', ['f-2026-08-002', 'f-2026-08-001']],
    ])
    expect(siteFeedbackEntriesByMonth([])).toEqual([])
  })

  it('leave out what no concern gathers', () => {
    const shown = siteFeedbackByStatus(entries(), groups(), changes()).flatMap((b) => b.groups).flatMap((g) => g.entries.map((e) => e.id))
    const all = entries().entries.map((e) => e.id)
    expect(all.filter((id) => !shown.includes(id))).toEqual(['f-2026-11-001', 'f-2026-11-002'])
  })
})

describe('the whole section', () => {
  it('is empty, and says so, when nothing is there', () => {
    const view = siteFeedbackView({ entries: [], months: [] }, { collectingSince: null, rounds: [], groups: [] }, NO_CHANGES, TODAY)
    expect(view.empty).toBe(true)
    expect(view.state).toEqual({ kind: 'none' })
  })

  it('is empty while only rewrites no concern gathers are there', () => {
    const view = siteFeedbackView(entries(), { collectingSince: '2026-08-03', rounds: [], groups: [] }, NO_CHANGES, '2026-08-20')
    expect(view.empty).toBe(true)
    expect(view.state).toEqual({ kind: 'first-pending', firstMonth: '2026-08' })
  })
})

describe('siteFeedbackProblems', () => {
  it('finds none in the fixtures', () => {
    expect(siteFeedbackProblems(entries(), groups(), changes(), TODAY)).toEqual([])
  })

  /** Breaks one thing and expects exactly the problem that names it. */
  const finds = (break_: (e: SiteFeedbackEntriesFile, g: SiteFeedbackGroupsFile, c: SiteChangesFile) => void, pattern: RegExp, today = TODAY) => {
    const e = entries()
    const g = groups()
    const c = changes()
    break_(e, g, c)
    const problems = siteFeedbackProblems(e, g, c, today)
    expect(problems.some((p) => pattern.test(p)), problems.join('\n')).toBe(true)
  }

  /** The problems of the fixtures after `break_`, which must find none before it. */
  const problemsAfter = (break_: (e: SiteFeedbackEntriesFile, g: SiteFeedbackGroupsFile, c: SiteChangesFile) => void) => {
    const e = entries()
    const g = groups()
    const c = changes()
    break_(e, g, c)
    return siteFeedbackProblems(e, g, c, TODAY)
  }

  it('finds a malformed or duplicate entry id', () => {
    finds((e) => { e.entries[0]!.id = 'f-2026-8-1' }, /not of the form/)
    finds((e) => { e.entries[1]!.id = 'f-2026-08-001' }, /occurs more than once/)
    finds((e) => { e.entries[0]!.id = 'f-2026-09-099' }, /id names month 2026-09/)
  })

  it('finds a bad month, page or text', () => {
    finds((e) => { e.months[0]!.month = '2026-13' }, /not a valid YYYY-MM/)
    finds((e) => { e.entries[0]!.page = 'entwuerfe' }, /not a plain path/)
    finds((e) => { e.entries[0]!.text = '  ' }, /text is empty/)
    finds((e) => { e.entries[0]!.claim = '' }, /claim is present but empty/)
  })

  it('finds a kept count that does not match its entries, and entries without a month record', () => {
    finds((e) => { e.months[0]!.kept = 4 }, /kept is 4, but 3 entries/)
    finds((e) => { e.months = e.months.filter((m) => m.month !== '2026-11') }, /entries of 2026-11 have no record/)
    finds((e) => { e.months[0]!.dropped = -1 }, /dropped is not a whole number/)
  })

  it('finds a concern that names a missing entry, or an entry in two concerns', () => {
    finds((_, g) => { g.groups[0]!.entries.push('f-2026-07-001') }, /names f-2026-07-001, which no entry carries/)
    finds((_, g) => { g.groups[1]!.entries.push('f-2026-08-001') }, /stands in group abkuerzung-me too/)
    finds((_, g) => { g.groups[0]!.entries = [] }, /gathers no entry/)
  })

  it('finds a bad status, an empty text and a where on a concern', () => {
    finds((_, g) => { (g.groups[1] as { status: string }).status = 'erledigt' }, /status "erledigt" is not one of offen, nicht-geplant/)
    finds((_, g) => { g.groups[1]!.reason = '' }, /reason is empty/)
    finds((_, g) => { g.groups[0]!.title = '' }, /title is empty/)
    finds((_, g) => { g.groups[0]!.summary = '' }, /summary is empty/)
    // `where` went to the change on 22.12.2026.
    finds((_, g) => { (g.groups[1] as { where?: string }).where = '/wege' }, /where is set, but a concern carries none/)
    finds((_, g) => { g.groups[1]!.id = 'Mail Alerts' }, /not a lowercase slug/)
  })

  it('finds dates that do not exist or lie ahead', () => {
    finds((_, g) => { g.groups[1]!.since = '2026-02-30' }, /not a real date/)
    finds((_, g) => { g.groups[1]!.since = '2026-11-15' }, /answer \(2026-11-15\) is later than the last round/)
    finds((_, g) => { g.rounds[2]!.published = '2026-12-01' }, /later than today/)
    finds((_, g) => { g.collectingSince = '2026-12-01' }, /collectingSince 2026-12-01 is later than today/)
    finds((e) => { e.months[3]!.month = '2026-12'; for (const x of e.entries) if (x.month === '2026-11') { x.month = '2026-12'; x.id = x.id.replace('2026-11', '2026-12') } }, /later than today/)
  })

  it('needs a reason for nicht-geplant, and lets an offen answer go without one (02.12.2026)', () => {
    // abkuerzung-me is answered by a change, benachrichtigung-mail nicht-geplant,
    // suche-landesgesetze offen with a sentence, spalte-frist offen without.
    finds((_, g) => { delete g.groups[1]!.reason }, /group benachrichtigung-mail: reason is empty/)
    finds((_, g) => { g.groups[1]!.reason = ' ' }, /group benachrichtigung-mail: reason is empty/)
    expect(problemsAfter((_, g) => { delete g.groups[2]!.reason })).toEqual([])
    finds((_, g) => { g.groups[3]!.reason = '' }, /group spalte-frist: reason is present but empty/)
    finds((_, g) => { (g.groups[3] as { reason: unknown }).reason = 3 }, /group spalte-frist: reason is present but empty/)
  })

  it('refuses geplant, which went on 01.12.2026', () => {
    finds((_, g) => { (g.groups[2] as { status: string }).status = 'geplant' }, /status "geplant" is not one of offen, nicht-geplant/)
  })

  it('holds an offen or nicht-geplant answer to the last round, and lets a change answer one on any day', () => {
    // spalte-frist is offen, benachrichtigung-mail nicht-geplant: both are set in a round.
    finds((_, g) => { g.groups[3]!.since = '2026-11-20' }, /group spalte-frist: its offen answer \(2026-11-20\) is later than the last round \(2026-10-31\)/)
    finds((_, g) => { g.groups[1]!.since = '2026-11-20' }, /group benachrichtigung-mail: its nicht-geplant answer \(2026-11-20\) is later than the last round/)
    // abkuerzung-me is answered by a change: shipped with it, any day up to today.
    expect(problemsAfter((_, __, c) => { c.changes[0]!.day = '2026-11-20' })).toEqual([])
    expect(problemsAfter((_, __, c) => { c.changes[0]!.day = TODAY })).toEqual([])
    // But not after today.
    finds((_, __, c) => { c.changes[0]!.day = '2026-12-01' }, /change abkuerzung-me-erklaert: day 2026-12-01 is later than today/)
  })

  it('finds rounds that cannot be', () => {
    finds((_, g) => { g.rounds.push({ month: '2026-10', published: '2026-10-31' }) }, /more than one round/)
    finds((_, g) => { g.rounds[0]!.published = '2026-07-31' }, /before the month it closes began/)
    finds((_, g) => { g.collectingSince = '2026-09-01' }, /before collectingSince/)
    finds((_, g) => { g.collectingSince = null }, /collectingSince is null/)
    finds((_, g) => { g.rounds = [] }, /concerns, but no round/)
  })

  it('finds an entry no concern gathers although its month\'s round has passed', () => {
    // f-2026-09-004 is of September; the last round closes October.
    finds((_, g) => { g.groups[2]!.entries = ['f-2026-10-002'] }, /f-2026-09-004: stands in no concern, but its month 2026-09 is before the last round \(2026-10\)/)
  })

  it('lets an entry of the last round\'s month, or later, wait for the next round', () => {
    // f-2026-10-002 is of October, the last round's own month: read after it, it waits.
    expect(problemsAfter((_, g) => { g.groups[2]!.entries = ['f-2026-09-004'] })).toEqual([])
    // f-2026-11-001 and -002 stand in no concern in the fixtures already.
    expect(problemsAfter(() => {})).toEqual([])
  })

  it('finds a concern that gathers an entry later than the last round', () => {
    finds((_, g) => { g.groups[3]!.entries.push('f-2026-11-001') }, /gathers f-2026-11-001 of 2026-11, later than the last round \(2026-10\)/)
  })

  it('finds a round published more than seven days before its month ends, and takes one within them', () => {
    finds((_, g) => { g.rounds[2]!.published = '2026-10-02' }, /round 2026-10: published 2026-10-02, more than 7 days before the month ends \(2026-10-31\)/)
    finds((_, g) => { g.rounds[2]!.published = '2026-10-23' }, /more than 7 days before the month ends/)
    // The concerns decided on the 31st are moved with it, or that check would speak instead.
    expect(problemsAfter((_, g) => {
      g.rounds[2]!.published = '2026-10-24'
      for (const x of g.groups) if (x.since && x.since > '2026-10-24') x.since = '2026-10-24'
    })).toEqual([])
    // February: 28 days, so seven before the end is the 21st.
    expect(siteFeedbackProblems(
      { entries: [], months: [] },
      { collectingSince: '2027-02-01', rounds: [{ month: '2027-02', published: '2027-02-20' }], groups: [] },
      NO_CHANGES,
      '2027-03-01',
    ).some((p) => /more than 7 days/.test(p))).toBe(true)
    expect(SITE_FEEDBACK_ROUND_EARLY_DAYS).toBe(7)
  })

  it('finds a where or page that is not a plain path of this site', () => {
    for (const where of ['/\\evil.example', '/a\\b', '/a b', '/a\tb', '/a\nb', '/a\u0007b', '/a\u0085b', '//evil.example', 'entwuerfe']) {
      finds((_, __, c) => { c.changes[0]!.where = where }, /change abkuerzung-me-erklaert: where is not a plain path/)
    }
    finds((e) => { e.entries[0]!.page = '/\\evil.example' }, /is not a plain path on this site/)
    expect(problemsAfter((_, __, c) => { c.changes[0]!.where = '/bund/entwuerfe/XXVIII/88' })).toEqual([])
  })

  it('does not count an owed round as a fault of the files', () => {
    expect(siteFeedbackProblems(entries(), groups(), changes(), '2027-01-05')).toEqual([])
  })

  it('finds a change that is malformed or names a concern that is not there (22.12.2026)', () => {
    finds((_, __, c) => { c.changes[1]!.id = 'Filter Klubs' }, /change Filter Klubs: id is not a lowercase slug/)
    finds((_, __, c) => { c.changes[1]!.id = 'abkuerzung-me-erklaert' }, /change abkuerzung-me-erklaert: id occurs more than once/)
    finds((_, __, c) => { c.changes[1]!.day = '2026-11-31' }, /change filter-klubs: day "2026-11-31" is not a real date/)
    finds((_, __, c) => { c.changes[1]!.text = ' ' }, /change filter-klubs: text is empty/)
    // Its title names it in a few words (26.12.2026).
    finds((_, __, c) => { c.changes[1]!.title = ' ' }, /change filter-klubs: title is empty/)
    finds((_, __, c) => { delete (c.changes[1] as { title?: string }).title }, /change filter-klubs: title is empty/)
    finds((_, __, c) => { c.changes[1]!.title = 'x'.repeat(SITE_CHANGE_TITLE_MAX + 1) }, /change filter-klubs: title is longer than 60 characters/)
    finds((_, __, c) => { c.changes[1]!.title = 'Der Filter nach Klubs kam dazu.' }, /change filter-klubs: title ends in a full stop/)
    finds((_, __, c) => { c.changes[1]!.concerns = ['gibt-es-nicht'] }, /names concern gibt-es-nicht, which no concern carries/)
    finds((_, __, c) => { c.changes[0]!.concerns = ['abkuerzung-me', 'abkuerzung-me'] }, /names concern abkuerzung-me twice/)
  })

  it('refuses a change that shipped before the concern\'s first entry came in', () => {
    // abkuerzung-me's first entry is of August 2026.
    finds((_, __, c) => { c.changes[0]!.day = '2026-07-31' }, /names concern abkuerzung-me, whose first entry came in 2026-08, after the change \(2026-07-31\)/)
    expect(problemsAfter((_, __, c) => { c.changes[0]!.day = '2026-08-01' })).toEqual([])
  })

  it('lets one change answer a concern, and only one', () => {
    finds((_, __, c) => { c.changes[1]!.concerns = ['abkuerzung-me'] }, /concern abkuerzung-me is answered by change abkuerzung-me-erklaert too/)
    // One change may answer several concerns.
    expect(problemsAfter((_, g, c) => {
      const mail = g.groups[1]!
      delete mail.status; delete mail.reason; delete mail.since
      c.changes[0]!.concerns = ['abkuerzung-me', 'benachrichtigung-mail']
    })).toEqual([])
  })

  it('keeps the answer in one place: a concern a change answers carries none of its own', () => {
    finds((_, g) => { g.groups[0]!.status = 'offen' }, /group abkuerzung-me: change abkuerzung-me-erklaert answers it, so it carries no status/)
    finds((_, g) => { g.groups[0]!.reason = 'Erledigt.' }, /answers it, so it carries no reason/)
    finds((_, g) => { g.groups[0]!.since = '2026-10-31' }, /answers it, so it carries no since/)
    // Without the change it needs an answer of its own, and umgesetzt is none a round writes.
    finds((_, __, c) => { delete c.changes[0]!.concerns }, /group abkuerzung-me: status "undefined" is not one of offen, nicht-geplant, and no change answers it/)
    finds((_, g, c) => { delete c.changes[0]!.concerns; (g.groups[0] as { status: string }).status = 'umgesetzt' }, /umgesetzt is not written on a concern/)
  })
})

describe('changes', () => {
  it('stand newest first, the id breaking a tie, with the concerns they answered', () => {
    const list = siteChangesList(changes(), groups())
    expect(list.map((v) => v.change.id)).toEqual(['filter-klubs', 'abkuerzung-me-erklaert', 'vergleich-tabellen'])
    expect(list.map((v) => v.concerns.map((g) => g.id))).toEqual([[], ['abkuerzung-me'], []])
    expect(siteChangesList(NO_CHANGES, groups())).toEqual([])
  })

  it('make the concern they name umgesetzt, with their day', () => {
    const [umgesetzt, offen] = siteFeedbackByStatus(entries(), groups(), changes())
    expect(umgesetzt!.groups.map((v) => [v.group.id, v.since, v.change?.id])).toEqual([['abkuerzung-me', '2026-10-31', 'abkuerzung-me-erklaert']])
    expect(offen!.groups.every((v) => v.change === undefined)).toBe(true)
    // Without a change no concern is umgesetzt.
    expect(siteFeedbackByStatus(entries(), groups(), NO_CHANGES)[0]!.groups).toEqual([])
  })

  it('are called changes, never improvements', () => {
    expect(SITE_CHANGES_DE.heading).toBe('Was sich geändert hat')
    expect(SITE_CHANGES_DE.shown(1)).toBe('1 Änderung')
    expect(SITE_CHANGES_DE.shown(12)).toBe('12 Änderungen')
    expect(JSON.stringify(SITE_CHANGES_DE.heading + SITE_CHANGES_DE.doneOn + SITE_CHANGES_DE.none)).not.toMatch(/Verbesserung/)
  })
})
