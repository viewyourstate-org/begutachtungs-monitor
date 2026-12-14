import { mkdtempSync, readdirSync, rmSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installFetchCache, isBegutSearch, isCached, isLiveQuery, isRisSearch, isStandingLawSearch } from '../scripts/lib/harnessCache'
import { historyPageUrl, searchContradictedByHistory } from '../scripts/lib/harnessCoherence'
import { konsQuery } from '../server/utils/ris/konsLaw'

/**
 * The harness cache and the one request it must not answer from disk
 * (20.11.2026).
 *
 * The cache served every URL it held for ever, and the Begut list is one
 * constant URL per page — so every annex and fault-injection round from
 * 09.09.2026 on measured the list of that day, and the weekly drift alarm,
 * whose CI cache is carried from week to week, could not see a new draft.
 * A fake `fetch` stands in for RIS: no test here reaches the network.
 */

const LIST = 'https://data.bka.gv.at/ris/api/v2.6/Bundesrecht?Applikation=Begut&Begut.Gesetzgebungsperiode=XXVIII&DokumenteProSeite=OneHundred&Seitennummer=1'
const KONS = 'https://data.bka.gv.at/ris/api/v2.6/Bundesrecht?Applikation=BrKons&Gesetzesnummer=10008147&Fassung.FassungVom=2026-09-08&DokumenteProSeite=OneHundred&Seitennummer=1'
const DOCUMENT = 'https://www.ris.bka.gv.at/Dokumente/Begut/BEGUT_COO_2026_100_2_2729371/BEGUT_COO_2026_100_2_2729371.xml'

let dir: string
let answers: string[]
let calls: string[]

/** A fake upstream that answers each request with the next body in `answers`. */
function fakeUpstream(): void {
  calls = []
  vi.stubGlobal('fetch', async (input: unknown) => {
    calls.push(String(input))
    return new Response(answers.shift() ?? 'leer', { status: 200 })
  })
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'harness-cache-'))
  answers = []
})

afterEach(() => {
  vi.unstubAllGlobals()
  rmSync(dir, { recursive: true, force: true })
})

describe('isRisSearch', () => {
  it('is a RIS query that pages, without a document address', () => {
    expect(isRisSearch(LIST)).toBe(true)
    expect(isRisSearch(KONS)).toBe(true)
  })

  it('is not a document, a document page or another host', () => {
    expect(isRisSearch(DOCUMENT)).toBe(false)
    expect(isRisSearch('https://www.ris.bka.gv.at/Dokument.wxe?Abfrage=BgblAuth&Dokumentnummer=BGBLA_2024_I_5&Seitennummer=1')).toBe(false)
    expect(isRisSearch('https://data.bka.gv.at/ris/api/v2.6/Bundesrecht?Applikation=Begut&Dokumentnummer=BEGUT_X&Seitennummer=1')).toBe(false)
    expect(isRisSearch('https://www.parlament.gv.at/Filter/api/json/post?jsMode=EVAL&FBEZ=WFW_002&Seitennummer=1')).toBe(false)
    expect(isRisSearch('not a url')).toBe(false)
  })

  it('needs the page parameter: a query without one is not a list', () => {
    expect(isRisSearch('https://data.bka.gv.at/ris/api/v2.6/Bundesrecht?Applikation=Begut')).toBe(false)
  })
})

describe('isLiveQuery', () => {
  it('is every RIS query and Parliament item, whatever its parameters', () => {
    expect(isLiveQuery(KONS)).toBe(true)
    // No `Seitennummer`: the shape of the bench's Begut and BGBl lookups.
    expect(isLiveQuery('https://data.bka.gv.at/ris/api/v2.6/Bundesrecht?Applikation=Begut&Titel=Gesetz')).toBe(true)
    expect(isLiveQuery('https://www.parlament.gv.at/gegenstand/XXVIII/I/589?json=True')).toBe(true)
  })

  it('is not a document under its own address', () => {
    expect(isLiveQuery(DOCUMENT)).toBe(false)
    expect(isLiveQuery('https://data.bka.gv.at/ris/api/v2.6/Bundesrecht?Applikation=Begut&Dokumentnummer=BEGUT_X')).toBe(false)
    expect(isLiveQuery('https://www.parlament.gv.at/dokument/XXVIII/I/589/fname.pdf')).toBe(false)
    expect(isLiveQuery('not a url')).toBe(false)
  })
})

describe('isBegutSearch', () => {
  it('is the Begut list, not the standing-law lookups the gate holds', () => {
    expect(isBegutSearch(LIST)).toBe(true)
    // Pinned to the Beginn by `Fassung.FassungVom` and some 3.300 per run:
    // fetching these afresh would put every run online and change nothing
    // about the window.
    expect(isBegutSearch(KONS)).toBe(false)
    expect(isBegutSearch(DOCUMENT)).toBe(false)
  })
})

describe('isCached', () => {
  it('finds what a GET stored, and asks nothing upstream', async () => {
    answers = ['Dokument']
    fakeUpstream()
    installFetchCache(dir)
    expect(isCached(dir, DOCUMENT)).toBe(false)
    await fetch(DOCUMENT)
    expect(calls).toHaveLength(1)
    expect(isCached(dir, DOCUMENT)).toBe(true)
    expect(calls).toHaveLength(1)
  })

  it('does not take a POST to the same address for its GET', async () => {
    answers = ['Zeilen']
    fakeUpstream()
    installFetchCache(dir)
    await fetch(DOCUMENT, { method: 'POST', body: '{"GP":"XXVIII"}' })
    expect(isCached(dir, DOCUMENT)).toBe(false)
  })
})

describe('installFetchCache', () => {
  it('answers from disk what it holds, by default', async () => {
    answers = ['erste Liste', 'zweite Liste']
    fakeUpstream()
    installFetchCache(dir)
    expect(await (await fetch(LIST)).text()).toBe('erste Liste')
    expect(await (await fetch(LIST)).text()).toBe('erste Liste')
    expect(calls).toHaveLength(1)
  })

  it('fetches a fresh request every time, even when the disk holds it', async () => {
    answers = ['Liste vom 09.09.', 'Liste vom 20.11.']
    fakeUpstream()
    installFetchCache(dir, { fresh: isBegutSearch })
    expect(await (await fetch(LIST)).text()).toBe('Liste vom 09.09.')
    expect(await (await fetch(LIST)).text()).toBe('Liste vom 20.11.')
    expect(calls).toEqual([LIST, LIST])
  })

  // A law's version list: stale until RIS has consolidated the law (24.11.2026).
  it('answers from disk only what it fetched at or after the date it is given', async () => {
    answers = ['Fassungen vom September', 'Fassungen vom November']
    fakeUpstream()
    let after = new Date(0)
    installFetchCache(dir, { fresh: () => after })
    await fetch(KONS)
    const file = readdirSync(dir).map((f) => join(dir, f))[0]!
    utimesSync(file, new Date('2026-09-09'), new Date('2026-09-09'))
    after = new Date('2026-09-01')
    expect(await (await fetch(KONS)).text()).toBe('Fassungen vom September')
    after = new Date('2026-12-15')
    expect(await (await fetch(KONS)).text()).toBe('Fassungen vom November')
    expect(calls).toEqual([KONS, KONS])
  })

  it('still answers everything else from disk', async () => {
    answers = ['Dokument', 'anderes Dokument']
    fakeUpstream()
    installFetchCache(dir, { fresh: isBegutSearch })
    await fetch(DOCUMENT)
    expect(await (await fetch(DOCUMENT)).text()).toBe('Dokument')
    expect(calls).toHaveLength(1)
  })

  it('writes the fresh answer, so an offline replay reads the newest list', async () => {
    answers = ['alt', 'neu']
    fakeUpstream()
    installFetchCache(dir, { fresh: isBegutSearch })
    await fetch(LIST)
    await fetch(LIST)
    expect(readdirSync(dir)).toHaveLength(1)

    vi.unstubAllGlobals()
    fakeUpstream()
    installFetchCache(dir, { fresh: isBegutSearch, replay: true })
    expect(await (await fetch(LIST)).text()).toBe('neu')
    expect(calls).toEqual([])
  })

  it('does not fall back on the disk when the fresh request fails', async () => {
    answers = ['alt']
    fakeUpstream()
    installFetchCache(dir)
    await fetch(LIST)

    vi.unstubAllGlobals()
    vi.stubGlobal('fetch', async () => {
      throw new Error('RIS nicht erreichbar')
    })
    installFetchCache(dir, { fresh: isBegutSearch })
    // An old list served in place of a failed one would be the stale window
    // again, without anyone being told.
    await expect(fetch(LIST)).rejects.toThrow('RIS nicht erreichbar')
  })

  it('says where each fresh-class answer came from, and when it was fetched', async () => {
    answers = ['Liste', 'Dokument']
    fakeUpstream()
    installFetchCache(dir)
    await fetch(LIST)
    const [file] = readdirSync(dir)
    const sept = new Date('2026-09-09T14:49:43.000Z')
    utimesSync(join(dir, file!), sept, sept)

    vi.unstubAllGlobals()
    fakeUpstream()
    const replayed = installFetchCache(dir, { fresh: isBegutSearch, replay: true })
    await fetch(LIST)
    await fetch(DOCUMENT)
    // Only the requests the predicate names are recorded: the list, not the
    // thousands of documents a run reads.
    expect(replayed.served).toEqual([{ url: LIST, fromCache: true, fetchedAt: sept }])

    vi.unstubAllGlobals()
    answers = ['Liste']
    fakeUpstream()
    const live = installFetchCache(dir, { fresh: isBegutSearch })
    const before = Date.now()
    await fetch(LIST)
    expect(live.served).toHaveLength(1)
    expect(live.served[0]!.fromCache).toBe(false)
    expect(live.served[0]!.fetchedAt.getTime()).toBeGreaterThanOrEqual(before)
  })
})

/**
 * The standing-law search and the law's history come from one state of RIS
 * (13.12.2026).
 *
 * RIS corrected eleven §§ of the Kulturgüterrückgabegesetz on 20.11.2026.
 * The drift alarm's carried cache held the search for the §§ in force on
 * 22.07.2025 from September, which lacks them, and the history fetched after
 * the correction, which no longer shows the gap the bridge closes — so the
 * annex was measured at 0 of 32 §§ checked, a state RIS never served.
 */
describe('searchContradictedByHistory', () => {
  const SEARCH = konsQuery({ Kundmachungsorgannummer: '19/2016', 'Fassung.FassungVom': '2025-07-22', DokumenteProSeite: 'OneHundred', Seitennummer: '1' })
  const SEARCH_2 = SEARCH.replace('Seitennummer=1', 'Seitennummer=2')
  const RUN = new Date('2026-12-13T21:00:00Z')
  const LAW = '20009507'

  interface Rec { nor: string; changed: string; from: string; until?: string; stammnorm?: string; kundmachung?: string }
  /** A BrKons answer of one law; `hits` is the whole query's count, as RIS states it on every page. */
  const answer = (records: Rec[], hits = records.length) =>
    JSON.stringify({
      OgdSearchResult: {
        OgdDocumentResults: {
          Hits: { '#text': String(hits) },
          OgdDocumentReference: records.map((r) => ({
            Data: { Metadaten: { Technisch: { ID: r.nor }, Allgemein: { Geaendert: r.changed }, Bundesrecht: { BrKons: { Gesetzesnummer: LAW, StammnormBgblnummer: r.stammnorm ?? '19/2016', Kundmachungsorgan: r.kundmachung ?? `BGBl. I Nr. ${r.stammnorm ?? '19/2016'}`, Inkrafttretensdatum: r.from, ...(r.until ? { Ausserkrafttretensdatum: r.until } : {}) } } } },
          })),
        },
      },
    })

  /** § 1, standing since 2016 and in the search. */
  const STANDING: Rec = { nor: 'NOR1', changed: '2016-04-13', from: '2016-04-14' }
  /** § 2 as RIS has it since its correction: in force on 22.07.2025, and missing from a September search. */
  const CORRECTED: Rec = { nor: 'NOR2', changed: '2026-11-20', from: '2016-04-14', until: '2026-03-24' }

  /** Puts an answer on disk as fetched at `at`, through the cache itself. */
  async function store(url: string, body: string, at: Date): Promise<void> {
    const before = new Set(readdirSync(dir))
    answers = [body]
    fakeUpstream()
    installFetchCache(dir)
    await fetch(url)
    vi.unstubAllGlobals()
    const file = readdirSync(dir).find((f) => !before.has(f))!
    utimesSync(join(dir, file), at, at)
  }

  async function askAfterwards(): Promise<string[]> {
    answers = [answer([STANDING, CORRECTED])]
    fakeUpstream()
    installFetchCache(dir, { fresh: searchContradictedByHistory(dir, RUN) })
    await fetch(SEARCH)
    return calls
  }

  it('is a BrKons search pinned to a day, not the history, a list or a document', () => {
    expect(isStandingLawSearch(SEARCH)).toBe(true)
    expect(isStandingLawSearch(KONS)).toBe(true)
    expect(isStandingLawSearch(historyPageUrl(LAW, 1))).toBe(false)
    expect(isStandingLawSearch(LIST)).toBe(false)
    expect(isStandingLawSearch(DOCUMENT)).toBe(false)
  })

  it('names the history page by the address `paragraphHistory` asks, so the key is the same', () => {
    expect(historyPageUrl(LAW, 3)).toBe(konsQuery({ Gesetzesnummer: LAW, DokumenteProSeite: 'OneHundred', Seitennummer: '3' }))
  })

  it('asks a search again, once, where a § changed since stood on its day and is missing from it', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, CORRECTED]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([SEARCH])
    // The new answer is on disk, fetched after the change: the next run reads it.
    vi.unstubAllGlobals()
    fakeUpstream()
    installFetchCache(dir, { fresh: searchContradictedByHistory(dir, new Date('2026-12-20T05:00:00Z')) })
    expect(JSON.parse(await (await fetch(SEARCH)).text()).OgdSearchResult.OgdDocumentResults.Hits['#text']).toBe('2')
    expect(calls).toEqual([])
  })

  it('asks again where a § in the search no longer stood on its day', async () => {
    await store(SEARCH, answer([STANDING, { nor: 'NOR3', changed: '2016-04-13', from: '2016-04-14' }]), new Date('2026-09-09T14:52:37Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, { nor: 'NOR3', changed: '2026-11-20', from: '2016-04-14', until: '2024-12-31' }]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([SEARCH])
  })

  it('asks again where an amendment since took effect back to the day', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    await store(historyPageUrl(LAW, 1), answer([{ ...STANDING, changed: '2026-10-16', until: '2025-01-01' }, { nor: 'NOR4', changed: '2026-10-16', from: '2025-01-02' }]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([SEARCH])
  })

  it('reuses a search whose law was only amended later: the version it ends still stood on the day', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    await store(historyPageUrl(LAW, 1), answer([{ ...STANDING, changed: '2026-10-16', until: '2026-10-31' }, { nor: 'NOR5', changed: '2026-10-16', from: '2026-11-01' }]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([])
  })

  it('reuses a search fetched after the change, even where it disagrees', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-11-25T08:00:00Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, CORRECTED]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([])
  })

  it('asks again a search fetched on the day of the change: the day does not say which came first', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-11-20T15:00:00Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, CORRECTED]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([SEARCH])
  })

  it('reads every cached page of the history, not the first alone', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING], 101), new Date('2026-12-13T21:10:31Z'))
    await store(historyPageUrl(LAW, 2), answer([CORRECTED], 101), new Date('2026-12-13T21:10:32Z'))
    expect(await askAfterwards()).toEqual([SEARCH])
  })

  it('counts a § on another cached page of the search as in it', async () => {
    await store(SEARCH, answer([STANDING], 101), new Date('2026-09-09T14:52:37Z'))
    await store(SEARCH_2, answer([{ ...CORRECTED, changed: '2016-04-13' }], 101), new Date('2026-09-09T14:52:38Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, CORRECTED]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([])
  })

  it('dates a paged query by its earliest page: a page fetched later does not shield the earlier one', async () => {
    // Page 2 from a week before page 1 (a half-filled cache filled later),
    // and a § corrected between the two days: only page 2 predates the
    // correction, but the answer they make together does.
    await store(SEARCH, answer([STANDING], 101), new Date('2026-09-15T08:00:00Z'))
    await store(SEARCH_2, answer([{ ...STANDING, nor: 'NOR6' }], 101), new Date('2026-09-09T14:52:38Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, { nor: 'NOR6', changed: '2016-04-13', from: '2016-04-14' }, { ...CORRECTED, changed: '2026-09-10' }]), new Date('2026-12-13T21:10:31Z'))
    answers = [answer([STANDING, CORRECTED], 101), answer([{ ...STANDING, nor: 'NOR6' }], 101)]
    fakeUpstream()
    installFetchCache(dir, { fresh: searchContradictedByHistory(dir, RUN) })
    await fetch(SEARCH)
    await fetch(SEARCH_2)
    expect(calls).toEqual([SEARCH, SEARCH_2])
  })

  it('reads the search only as far as its first page counts: a page left from a longer answer is not in it', async () => {
    const SEARCH_3 = SEARCH.replace('Seitennummer=1', 'Seitennummer=3')
    await store(SEARCH, answer([STANDING], 101), new Date('2026-09-09T14:52:37Z'))
    await store(SEARCH_2, answer([{ ...STANDING, nor: 'NOR6' }], 101), new Date('2026-09-09T14:52:38Z'))
    // From an older answer of three pages; the § on it is not in today's two.
    await store(SEARCH_3, answer([{ ...CORRECTED, changed: '2016-04-13' }], 201), new Date('2026-08-01T10:00:00Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, { nor: 'NOR6', changed: '2016-04-13', from: '2016-04-14' }, CORRECTED]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([SEARCH])
  })

  it('asks again a search by Gesetzesnummer the law\'s history contradicts', async () => {
    const BY_LAW = konsQuery({ Gesetzesnummer: LAW, 'Fassung.FassungVom': '2025-07-22', DokumenteProSeite: 'OneHundred', Seitennummer: '1' })
    await store(BY_LAW, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, CORRECTED]), new Date('2026-12-13T21:10:31Z'))
    answers = [answer([STANDING, CORRECTED])]
    fakeUpstream()
    installFetchCache(dir, { fresh: searchContradictedByHistory(dir, RUN) })
    await fetch(BY_LAW)
    expect(calls).toEqual([BY_LAW])
  })

  it('reuses a search by Gesetzesnummer whose law has no history on disk', async () => {
    const BY_LAW = konsQuery({ Gesetzesnummer: LAW, 'Fassung.FassungVom': '2025-07-22', DokumenteProSeite: 'OneHundred', Seitennummer: '1' })
    await store(BY_LAW, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    await store(historyPageUrl('10008147', 1), answer([STANDING, CORRECTED]), new Date('2026-12-13T21:10:31Z'))
    fakeUpstream()
    installFetchCache(dir, { fresh: searchContradictedByHistory(dir, RUN) })
    await fetch(BY_LAW)
    expect(calls).toEqual([])
  })

  it('compares only the versions the search asks for: a § the BGBl number does not name is missing by design', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    const elsewhere = { ...CORRECTED, stammnorm: '274/2008', kundmachung: 'BGBl. II Nr. 274/2008 zuletzt geändert durch BGBl. II Nr. 119/2016' }
    await store(historyPageUrl(LAW, 1), answer([STANDING, elsewhere]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([])
  })

  it('finds a version by the number its Kundmachung line names', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    const amended = { ...CORRECTED, stammnorm: '274/2008', kundmachung: 'BGBl. II Nr. 274/2008 zuletzt geändert durch BGBl. I Nr. 19/2016' }
    await store(historyPageUrl(LAW, 1), answer([STANDING, amended]), new Date('2026-12-13T21:10:31Z'))
    expect(await askAfterwards()).toEqual([SEARCH])
  })

  it('leaves a search by title alone: what it lists cannot be read off the history', async () => {
    const BY_TITLE = konsQuery({ Titel: 'Kulturgüterrückgabegesetz', 'Fassung.FassungVom': '2025-07-22', DokumenteProSeite: 'OneHundred', Seitennummer: '1' })
    await store(BY_TITLE, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, CORRECTED]), new Date('2026-12-13T21:10:31Z'))
    fakeUpstream()
    installFetchCache(dir, { fresh: searchContradictedByHistory(dir, RUN) })
    await fetch(BY_TITLE)
    expect(calls).toEqual([])
  })

  it('asks again the other pages of a query once one was asked again in this run', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-12-13T21:05:00Z'))
    await store(SEARCH_2, answer([{ ...STANDING, nor: 'NOR6' }]), new Date('2026-09-09T14:52:38Z'))
    answers = ['Seite 2']
    fakeUpstream()
    installFetchCache(dir, { fresh: searchContradictedByHistory(dir, RUN) })
    await fetch(SEARCH)
    await fetch(SEARCH_2)
    expect(calls).toEqual([SEARCH_2])
  })

  it('reuses a search whose law has no history on disk: nothing to be incoherent with', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-09-09T14:52:37Z'))
    expect(await askAfterwards()).toEqual([])
  })

  it('never asks again a search fetched in this run', async () => {
    await store(SEARCH, answer([STANDING]), new Date('2026-12-13T21:05:00Z'))
    await store(historyPageUrl(LAW, 1), answer([STANDING, { ...CORRECTED, changed: '2026-12-13' }]), new Date('2026-12-13T21:06:00Z'))
    expect(await askAfterwards()).toEqual([])
  })
})

describe('the harness cache as the memory harness loads it', () => {
  // `scripts/harness/memory/serve-plain.mjs` imports it with plain node, which
  // strips the types and resolves no extensionless import: one import of a
  // server module stopped the heap measurement before a deploy (14.12.2026).
  // The module is loaded as that harness loads it, not read for its imports.
  it('loads in plain node', () => {
    const href = pathToFileURL(fileURLToPath(new URL('../scripts/lib/harnessCache.ts', import.meta.url))).href
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', `const m = await import(${JSON.stringify(href)}); console.log(typeof m.installFetchCache)`], { encoding: 'utf8' })
    // Node 22 may warn that type stripping is experimental: the exit and the export decide, the error text explains.
    expect({ status: run.status, stdout: run.stdout.trim() }, run.stderr).toEqual({ status: 0, stdout: 'function' })
  })
})
