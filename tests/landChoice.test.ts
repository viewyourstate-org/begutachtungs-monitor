import { describe, expect, it } from 'vitest'
import type { LaenderResponse, LandCode, LandSourceState } from '../shared/types'
import { LAND_CODES } from '../shared/utils/laender'
import { draftFiltersFromQuery, draftUrlQuery, SPAN_CLEARED } from '../app/utils/draftFilters'
import { LAND_CHOICE_DE, landChoiceAnswerOf, landChoiceLinks, landChoiceNotes, landOpenRows, landsNamedBelow, openDraftsDe, unreadLaender, type LandChoiceAnswer } from '../app/utils/landChoice'

/** An answer of `/api/laender` without parameters, as the choice keeps it: the running drafts by Land, every source as given or ok. */
function answer(open: Partial<Record<LandCode, number>>, states: Partial<Record<LandCode, LandSourceState['state']>> = {}): LandChoiceAnswer {
  const items = LAND_CODES.flatMap((land) =>
    Array.from({ length: open[land] ?? 0 }, (_, i) => ({ land, id: `${land}-${i}` }))) as unknown as LaenderResponse['items']
  const sources = LAND_CODES.map((land) => ({ land, state: states[land] ?? 'ok', listUrl: `https://land.example/${land}` }))
  return landChoiceAnswerOf({ items, sources })
}

const statusOf = (rows: ReturnType<typeof landOpenRows>, land: LandCode) => rows.find((r) => r.land === land)!.status
const linkOf = (links: ReturnType<typeof landChoiceLinks>, key: LandCode | 'alle') => links.find((l) => l.key === key)!

describe('landChoiceAnswerOf', () => {
  it('keeps of the answer the sources and each Land\'s number, none of the drafts (11.12.2026)', () => {
    const items = [{ land: 'sbg' }, { land: 'w' }, { land: 'sbg' }] as unknown as LaenderResponse['items']
    const sources = LAND_CODES.map((land) => ({ land, state: 'ok' as const, listUrl: '' }))
    expect(landChoiceAnswerOf({ items, sources })).toEqual({ open: { sbg: 2, w: 1 }, sources, withoutNumber: [] })
  })

  it('keeps of the entries a Land\'s list names without a number their count alone (23.12.2026)', () => {
    const entry = { kind: 'gesetz' as const, title: 'Gesetz', startedAt: '2026-12-22', deadline: '2027-01-25', active: true }
    const sources = LAND_CODES.map((land) => ({ land, state: 'ok' as const, listUrl: '', ...(land === 't' ? { withoutNumber: [entry, entry] } : {}) }))
    const kept = landChoiceAnswerOf({ items: [], sources })
    expect(kept.withoutNumber).toEqual([{ land: 't', n: 2 }])
    expect(JSON.stringify(kept)).not.toContain('Gesetz')
  })
})

describe('landOpenRows', () => {
  it('has the nine Länder in their order', () => {
    expect(landOpenRows('ready', answer({})).map((r) => r.land)).toEqual([...LAND_CODES])
  })

  it('counts a Land\'s open drafts where its source answered', () => {
    const rows = landOpenRows('ready', answer({ sbg: 3, t: 1 }))
    expect(statusOf(rows, 'sbg')).toEqual({ kind: 'open', n: 3, text: '3 Entwürfe in Begutachtung' })
    expect(statusOf(rows, 't')).toEqual({ kind: 'open', n: 1, text: '1 Entwurf in Begutachtung' })
  })

  it('says none in words where the source answered with no open draft', () => {
    expect(statusOf(landOpenRows('ready', answer({ sbg: 2 })), 'w')).toEqual({ kind: 'none', text: 'derzeit kein Entwurf in Begutachtung' })
  })

  it('never counts a Land that was not read: its state and its own list instead', () => {
    const rows = landOpenRows('ready', answer({ ktn: 4 }, { ktn: 'unavailable', noe: 'unreadable' }))
    expect(statusOf(rows, 'ktn')).toEqual({ kind: 'gap', gap: 'unavailable', listUrl: 'https://land.example/ktn' })
    expect(statusOf(rows, 'noe')).toEqual({ kind: 'gap', gap: 'unreadable', listUrl: 'https://land.example/noe' })
  })

  it('reads a Land the answer does not name as not read, without a link', () => {
    const a = answer({})
    const rows = landOpenRows('ready', { ...a, sources: a.sources.filter((s) => s.land !== 'vbg') })
    expect(statusOf(rows, 'vbg')).toEqual({ kind: 'gap', gap: 'unavailable', listUrl: null })
  })

  it('says nothing of any Land while the request is on its way or failed as a whole', () => {
    for (const state of ['loading', 'failed'] as const) {
      expect(landOpenRows(state, null).every((r) => r.status.kind === 'pending'), state).toBe(true)
    }
    // A stale answer beside a failure is not shown as the Länder's state.
    expect(landOpenRows('failed', answer({ sbg: 1 })).every((r) => r.status.kind === 'pending')).toBe(true)
  })

  it('words the loading line and the count as the list does', () => {
    expect(LAND_CHOICE_DE.loading).toBe('Die Entwürfe in Begutachtung werden noch geladen.')
    expect(openDraftsDe(1200)).toBe('1.200 Entwürfe in Begutachtung')
  })
})

describe('landChoiceLinks', () => {
  it('is „Alle Länder" and the nine Länder in their order, each to its own list', () => {
    const links = landChoiceLinks(landOpenRows('ready', answer({})), null, {})
    expect(links.map((l) => l.key)).toEqual(['alle', ...LAND_CODES])
    expect(linkOf(links, 'alle')).toMatchObject({ name: 'Alle Länder', to: { path: '/laender/alle' } })
    expect(linkOf(links, 'sbg')).toMatchObject({ name: 'Salzburg', to: { path: '/laender/salzburg' } })
  })

  it('marks the page\'s own link as current, and only that one', () => {
    const rows = landOpenRows('ready', answer({}))
    expect(landChoiceLinks(rows, null, {}).filter((l) => l.current).map((l) => l.key)).toEqual(['alle'])
    expect(landChoiceLinks(rows, 'sbg', {}).filter((l) => l.current).map((l) => l.key)).toEqual(['sbg'])
  })

  it('marks none on the Länder\'s own page, which is none of the ten, and changes nothing else', () => {
    const rows = landOpenRows('ready', answer({ sbg: 5 }))
    const overview = landChoiceLinks(rows, null, {}, true)
    expect(overview.filter((l) => l.current)).toEqual([])
    expect(overview.map((l) => ({ ...l, current: false }))).toEqual(landChoiceLinks(rows, null, {}).map((l) => ({ ...l, current: false })))
    expect(linkOf(overview, 'alle')).toMatchObject({ to: { path: '/laender/alle' }, count: 5 })
  })

  it('counts each Land and sums them under „Alle Länder", so the numbers are the homepage\'s', () => {
    const links = landChoiceLinks(landOpenRows('ready', answer({ sbg: 5, t: 2 })), 'sbg', {})
    expect(linkOf(links, 'sbg')).toMatchObject({ count: 5, spoken: '5 Entwürfe in Begutachtung' })
    expect(linkOf(links, 'w')).toMatchObject({ count: 0, spoken: 'derzeit kein Entwurf in Begutachtung' })
    expect(linkOf(links, 'alle')).toMatchObject({ count: 7, spoken: '7 Entwürfe in Begutachtung' })
  })

  it('gives each link a name a screen reader can read without the line under the choice', () => {
    const link = linkOf(landChoiceLinks(landOpenRows('ready', answer({ sbg: 5 })), null, {}), 'sbg')
    expect(`${link.name}, ${link.spoken}`).toBe('Salzburg, 5 Entwürfe in Begutachtung')
    const none = linkOf(landChoiceLinks(landOpenRows('ready', answer({})), null, {}), 'alle')
    expect(`${none.name}, ${none.spoken}`).toBe('Alle Länder, derzeit kein Entwurf in Begutachtung')
  })

  it('never shows a number for a Land that was not read, and says why to a screen reader', () => {
    const rows = landOpenRows('ready', answer({ sbg: 3, ktn: 4 }, { ktn: 'unavailable', noe: 'unreadable' }))
    const links = landChoiceLinks(rows, null, {})
    expect(linkOf(links, 'ktn')).toMatchObject({ count: null, spoken: 'Entwürfe in Begutachtung: gerade nicht abrufbar' })
    expect(linkOf(links, 'noe')).toMatchObject({ count: null, spoken: 'Entwürfe in Begutachtung: nicht lesbar' })
    // „Alle Länder" counts the Länder that answered, as the homepage's total does.
    expect(linkOf(links, 'alle').count).toBe(3)
    expect(unreadLaender(rows)).toEqual([
      { land: 'ktn', gap: 'unavailable', listUrl: 'https://land.example/ktn' },
      { land: 'noe', gap: 'unreadable', listUrl: 'https://land.example/noe' },
    ])
    expect(landChoiceNotes(rows, null).map((n) => n.text)).toEqual([
      'Gerade nicht abrufbar: die Entwürfe in Begutachtung im Land Kärnten – beim Land nachsehen.',
      'Nicht lesbar: die Entwürfe in Begutachtung im Land Niederösterreich – beim Land nachsehen.',
    ])
  })

  /* 24.12.2026 (`closedSources.ts`). */
  it('says of a Land whose drafts are not read that they are not, and why, without a number and without an outage', () => {
    const read = answer({ sbg: 3 }, { ktn: 'outOfScope' })
    const rows = landOpenRows('ready', read)
    expect(linkOf(landChoiceLinks(rows, null, {}), 'ktn')).toMatchObject({ count: null, spoken: 'Entwürfe in Begutachtung: nicht im Monitor' })
    const [note, ...rest] = landChoiceNotes(rows, read)
    expect(rest).toEqual([])
    expect(note).toMatchObject({ kind: 'outOfScope', text: 'Nicht im Monitor: Entwürfe aus Kärnten. Die Website des Landes Kärnten ist für Programme gesperrt – beim Land nachsehen.' })
    expect(note!.parts).toContainEqual({ text: 'beim Land nachsehen', link: { href: 'https://land.example/ktn', external: true } })
    // The list below the choice names it already: not twice on one page.
    expect(landChoiceNotes(rows, read, ['ktn'])).toEqual([])
    expect(landChoiceNotes(rows, read, ['sbg'])).toHaveLength(1)
  })

  /* 26.12.2026: the list under „Verordnungen" misses nothing of Tirol and says nothing, and the chip still has no number. */
  it('says itself, over a list of Verordnungen, whose Gesetzesentwürfe are not read', () => {
    const read = answer({ sbg: 3 }, { ktn: 'outOfScope', t: 'outOfScope' })
    const rows = landOpenRows('ready', read)
    const landsOf = (current: LandCode | null, norm?: string) => landChoiceNotes(rows, read, landsNamedBelow(current, draftUrlQuery(draftFiltersFromQuery({ norm })))).map((n) => n.text)
    expect(landsOf(null)).toEqual([])
    expect(landsOf(null, 'gesetz')).toEqual([])
    for (const current of [null, 't'] as const) {
      const text = landsOf(current, 'verordnung').join(' ')
      expect(text).toContain('Gesetzesentwürfe aus Tirol')
      expect(text.includes('Kärnten')).toBe(current === 't')
    }
  })

  /* 23.12.2026: a running entry Tirol's list named without its Landtag number is in no count, and the line under the choice says so. */
  it('says how many running entries a Land\'s count leaves out for want of their number', () => {
    const withEntries = (n: number, open: Partial<Record<LandCode, number>> = { t: 2 }): LandChoiceAnswer => ({ ...answer(open), withoutNumber: [{ land: 't', n }] })
    const rows = landOpenRows('ready', withEntries(1))
    expect(linkOf(landChoiceLinks(rows, null, {}), 't').count).toBe(2)
    const [note, ...rest] = landChoiceNotes(rows, withEntries(1))
    expect(rest).toEqual([])
    expect(note).toMatchObject({ kind: 'outOfScope', text: 'Nicht im Monitor: ein laufender Entwurf in Tirol, für den die Liste des Landes noch keine Geschäftszahl des Landtags nennt – beim Land nachsehen.' })
    expect(note!.parts).toContainEqual({ text: 'beim Land nachsehen', link: { href: 'https://land.example/t', external: true } })
    expect(landChoiceNotes(landOpenRows('ready', withEntries(2)), withEntries(2))[0]!.text).toBe('Nicht im Monitor: 2 laufende Entwürfe in Tirol, für die die Liste des Landes noch keine Geschäftszahl des Landtags nennt – beim Land nachsehen.')
    expect(landChoiceNotes(landOpenRows('ready', answer({ t: 2 })), answer({ t: 2 }))).toEqual([])
    expect(landChoiceNotes(landOpenRows('loading', withEntries(1)), withEntries(1))).toEqual([])
  })

  it('never says none is open where a running entry without a number is (23.12.2026)', () => {
    const rows = landOpenRows('ready', { ...answer({}), withoutNumber: [{ land: 't', n: 1 }] })
    expect(statusOf(rows, 't')).toEqual({ kind: 'open', n: 0, text: '0 Entwürfe in Begutachtung' })
    expect(statusOf(rows, 'w')).toEqual({ kind: 'none', text: LAND_CHOICE_DE.none })
    const links = landChoiceLinks(rows, null, {})
    expect(linkOf(links, 't')).toMatchObject({ count: 0, spoken: '0 Entwürfe in Begutachtung' })
    expect(linkOf(links, 'alle')).toMatchObject({ count: 0, spoken: '0 Entwürfe in Begutachtung' })
  })

  it('names the unread Länder before the entries without a number, each with the way to its list', () => {
    const a: LandChoiceAnswer = { ...answer({ t: 1 }, { sbg: 'unavailable' }), withoutNumber: [{ land: 't', n: 1 }] }
    expect(landChoiceNotes(landOpenRows('ready', a), a).map((n) => [n.id, n.kind])).toEqual([['land-sbg', 'unavailable'], ['land-t-ohne-nummer', 'outOfScope']])
  })

  it('says each lead word once: several unread Länder in one line, their names the links, and Kärnten with the entries without a number (25.12.2026)', () => {
    const a: LandChoiceAnswer = { ...answer({ t: 1 }, { sbg: 'unavailable', stmk: 'unavailable', w: 'unavailable', ktn: 'outOfScope' }), withoutNumber: [{ land: 't', n: 1 }] }
    const notes = landChoiceNotes(landOpenRows('ready', a), a)
    expect(notes.map((n) => n.text)).toEqual([
      'Gerade nicht abrufbar: die Entwürfe in Begutachtung in den Ländern Salzburg, Steiermark und Wien.',
      'Nicht im Monitor: Entwürfe aus Kärnten; ein laufender Entwurf in Tirol, für den die Liste des Landes noch keine Geschäftszahl des Landtags nennt – beim Land nachsehen. Die Website des Landes Kärnten ist für Programme gesperrt – beim Land nachsehen.',
    ])
    expect(notes[0]!.parts.flatMap((p) => (p.link ? [p.text] : []))).toEqual(['Salzburg', 'Steiermark', 'Wien'])
  })

  it('carries no number anywhere before the answer, after a failure, or where no Land answered', () => {
    for (const rows of [landOpenRows('loading', null), landOpenRows('failed', null)]) {
      expect(landChoiceLinks(rows, null, {}).every((l) => l.count === null && l.spoken === null)).toBe(true)
    }
    const unread = Object.fromEntries(LAND_CODES.map((land) => [land, 'unavailable'])) as Record<LandCode, 'unavailable'>
    expect(linkOf(landChoiceLinks(landOpenRows('ready', answer({}, unread)), null, {}), 'alle')).toMatchObject({ count: null, spoken: null })
  })

  it('carries the reader\'s narrowing to another Land, but not the span', () => {
    const filters = draftFiltersFromQuery({ status: 'open', station: 'rv', art: 'gesetz', q: 'Jagd', sort: 'stellungnahmen', reverse: '1', eu: 'umsetzung', landtag: 'sbg-17', gp: 'XXVII' })
    const query = draftUrlQuery({ ...filters, ...SPAN_CLEARED })
    expect(query).toEqual({ status: 'open', station: 'rv', norm: 'gesetz', begutachtung: 'mit', q: 'Jagd', sort: 'stellungnahmen', reverse: '1', eu: 'umsetzung' })
    const ranged = draftUrlQuery({ ...draftFiltersFromQuery({ von: '2026-01-01', bis: '2026-06-30', status: 'open' }), ...SPAN_CLEARED })
    expect(ranged).toEqual({ status: 'open' })
    const links = landChoiceLinks(landOpenRows('ready', answer({})), 'sbg', query)
    expect(links.every((l) => l.to.query === query)).toBe(true)
  })
})
