/**
 * The Länder archive keeps no letters and no Stellungnahmen
 * (`deploy/bin/laender-archive.mjs`, 05.12.2026; docs/decisions/legal.md):
 * the rule against every letter title the readers and fixtures show, against
 * every other document title the recorded pages yield, and the prune of what
 * was stored before the rules (titles and robots.txt), its dry run's plan and
 * the removal of exactly that plan, on a temporary directory; robots.txt, for
 * the daily run and the dry run, against a stand-in network.
 */
import { createHash } from 'node:crypto'
import { chmod, mkdtemp, readdir, readFile, rm, writeFile, mkdir } from 'node:fs/promises'
import { chmodSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LandConsultation, LandDocument } from '#shared/types'
import { MISFILED, PRODUCT_TOKEN, PRODUCT_TOKENS, applyRobots, main, parseArgs, parseRobots, pruneApply, prunePlan, readIndex, readRobotsOf, robotsAllows, selectWanted, withheldReason } from '../deploy/bin/laender-archive.mjs'
import { parseBgldPage } from '../server/utils/laender/burgenland'
import { parseKtnList, parseKtnVoDetail, parseKtnVorlagen } from '../server/utils/laender/kaernten'
import { noeDraftUrl, parseNoeDraftPage } from '../server/utils/laender/niederoesterreich'
import { parseOoeDetail } from '../server/utils/laender/oberoesterreich'
import { ooeVerordnungDrafts, parseOoeVerordnungen } from '../server/utils/laender/ooeVerordnungen'
import { parseSalzburgList, parseSalzburgRegister, salzburgDrafts } from '../server/utils/laender/salzburg'
import { parseStmkDraft } from '../server/utils/laender/steiermark'
import { parseTirolRecord, tirolVoOf } from '../server/utils/laender/tirol'
import { parseVbgList } from '../server/utils/laender/vorarlberg'
import { parseWienList } from '../server/utils/laender/wien'

const OOE_PAGE = 'https://www2.land-oberoesterreich.gv.at/internetltgbeilagen/Beilage.jsp'

/** A string as a RegExp that matches exactly it. */
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const fixture = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}`, import.meta.url), 'utf8')

type Draft = Pick<LandConsultation, 'land' | 'id' | 'url' | 'runBy'> & { documents: LandDocument[] }

/** Every draft the recorded pages yield, with the documents a list or a draft's page names. */
function fixtureDrafts(): Draft[] {
  const sbgList = 'https://service.salzburg.gv.at/pub/list/gesetz_entw/landesrecht-list'
  const sbgRegister = 'https://service.salzburg.gv.at/pub/list/gesetz_entw/landesrecht-archiv'
  const asDraft = (land: Draft['land'], id: string, documents: LandDocument[]): Draft => ({ land, id, url: documents[0]?.url ?? '', documents })
  const ktnVo = readdirSync(new URL('./fixtures/laender/', import.meta.url))
    .filter((f) => /^kaernten-verordnung-\d+-/.test(f))
    .flatMap((f) => {
      const vo = parseKtnVoDetail(fixture(f))
      return vo ? [asDraft('ktn', `ktn-v${/(\d+)/.exec(f)![1]}`, vo.documents)] : []
    })
  return [
    ...parseBgldPage(fixture('burgenland-aktuell-2026-10-30.html'), 'https://www.burgenland.at/').map((e) => e.draft),
    ...parseBgldPage(fixture('burgenland-abgeschlossen-gesetz-2026-2026-10-30.html'), 'https://www.burgenland.at/', 'gesetz').map((e) => e.draft),
    ...parseKtnList(fixture('kaernten-aktuell-2026-10-23.html'), { requireFrist: true }).map((e) => e.draft),
    ...['2021-2026-10-23', '2023-2026-10-30', '2025-2026-10-30', '2026-2026-10-23']
      .flatMap((y) => parseKtnList(fixture(`kaernten-abgeschlossen-${y}.html`), { requireFrist: false }).map((e) => e.draft)),
    ...parseKtnVorlagen(fixture('kaernten-vorlagen-2026-2026-10-23.html')).map((s) => asDraft('ktn', `ktn-${s.akt}-${s.stueck}`, s.documents)),
    ...ktnVo,
    asDraft('noe', 'noe-NOe_KJHG_Aenderung1', parseNoeDraftPage(fixture('niederoesterreich-NOe_KJHG_Aenderung1-2026-10-30.html'), noeDraftUrl('NOe_KJHG_Aenderung1'))!.documents),
    ...ooeVerordnungDrafts(parseOoeVerordnungen(fixture('ooe-verordnungen-2026-10-22.html'))).map((v) => v.draft),
    ...['16121', '16124'].map((n) => asDraft('ooe', `ooe-2025-${n}`, parseOoeDetail(fixture(`ooe-detail-${n}-2026-10-22.html`), OOE_PAGE)!.documents)),
    ...salzburgDrafts(parseSalzburgList(fixture('salzburg-gesetze-2026-10-22.html'), sbgList), 'gesetz'),
    ...salzburgDrafts(parseSalzburgList(fixture('salzburg-verordnungen-2026-10-22.html'), sbgList), 'verordnung'),
    ...salzburgDrafts(parseSalzburgRegister(fixture('salzburg-register-gesetze-2026-10-22.html'), sbgRegister), 'gesetz'),
    parseStmkDraft(JSON.parse(fixture('steiermark-api-569af1a4-2026-12-07.json')), '569af1a4-93f5-4285-bef6-4ef9de12a0db')!.draft,
    ...['135', '573', '722'].map((n) => asDraft('t', `t-2026-${n}`, parseTirolRecord(fixture(`tirol-landtag-2026-${n}-2026-10-23.html`), 'https://portal.tirol.gv.at/').documents)),
    ...parseVbgList(fixture('vorarlberg-2026-10-30.html')),
    ...parseWienList(fixture('wien-2026-10-30.html')).map((e) => e.draft),
  ]
}

/* Every letter the recorded pages list among a draft's documents, verbatim. */
const LETTERS_IN_FIXTURES: [string, string][] = [
  ['ktn-v1369', 'Begutachtung - Akt'],
  ['ktn-v1615', 'Anschreiben'],
  ['ktn-v1631', 'Begutachtungsverfahren Europaschutzgebiet Turnersee'],
  ['ktn-14792-2023-12', 'Selbständiger Antrag samt Gesetz und Erläuterungen'],
  ['ktn-lt17-2-33', 'Selbständiger Antrag samt Gesetz und Erläuterungen'],
  ['stmk-569af1a4', 'Versendeschreiben'],
]

describe('withheldReason — the letters the Länder list as documents', () => {
  const drafts = fixtureDrafts()
  const flagged = drafts.flatMap((d) => d.documents.flatMap((doc) => {
    const reason = withheldReason(doc, d)
    return reason ? [[d.id, doc.title, reason] as const] : []
  }))

  it('reads enough of the fixtures to mean something', () => {
    expect(drafts.flatMap((d) => d.documents).length).toBeGreaterThan(800)
    for (const land of ['bgld', 'ktn', 'noe', 'ooe', 'sbg', 'stmk', 't', 'vbg', 'w']) expect(drafts.some((d) => d.land === land && d.documents.length), land).toBe(true)
  })

  it('takes every letter in them and nothing else: no draft, Erläuterungen, Textgegenüberstellung, Vorlage or annex', () => {
    expect(flagged.map(([id, title]) => [id.replace(/^stmk-.*/, 'stmk-569af1a4'), title]).sort()).toEqual([...LETTERS_IN_FIXTURES].sort())
    expect(flagged.every(([, , reason]) => reason === 'letter')).toBe(true)
  })

  it('takes Kärnten\'s cover letter exactly where its reader finds it (`letterUrl`), and no other document of the tile', () => {
    for (const f of readdirSync(new URL('./fixtures/laender/', import.meta.url)).filter((f) => /^kaernten-verordnung-\d+-/.test(f))) {
      const vo = parseKtnVoDetail(fixture(f))
      if (!vo) continue
      const draft = { land: 'ktn', id: `ktn-v${/(\d+)/.exec(f)![1]}` }
      expect(vo.documents.filter((d) => withheldReason(d, draft)).map((d) => d.url), f).toEqual(vo.letterUrl ? [vo.letterUrl] : [])
    }
  })

  it('takes the Landtag president\'s letter by where the reader reads it, and by its title from the index', () => {
    const letter = { title: 'Antrag', url: 'https://www.ktn.gv.at/lt.pdf' }
    expect(withheldReason(letter, { land: 'ktn', id: 'ktn-lt17-2-33', runBy: 'landtag', url: letter.url })).toBe('letter')
    expect(withheldReason(letter, { land: 'ktn', id: 'ktn-lt17-2-33', runBy: 'landtag', url: 'https://www.ktn.gv.at/other.pdf' })).toBeNull()
    expect(withheldReason({ title: 'Selbständiger Antrag samt Gesetz und Erläuterungen', url: letter.url }, { land: 'ktn', id: 'ktn-14792-2023-12' })).toBe('letter')
  })

  it('takes Tirol\'s „Begutachtungsschreiben extern" from the Informationsregister, which its reader keeps as a document', () => {
    const vo = tirolVoOf({
      id: 'cecc1dab0a0a805aec901b31be976527',
      title: { de: 'GSDG-Durchführungsverordnung, Begutachtungsverfahren' },
      keywords: [{ id: 'verordnungsbegutachtungen-tirol' }],
      contact_point: [{ name: 'Amt der Tiroler Landesregierung - Abteilung Gesundheitsrecht und Krankenanstalten' }],
      distributions: [
        { title: { de: 'Begutachtungsschreiben extern' }, access_url: ['https://dokumente.tirol.gv.at/get/aaa'] },
        { title: { de: 'Verordnungsentwurf' }, access_url: ['https://dokumente.tirol.gv.at/get/bbb'] },
        { title: { de: 'Stellungnahmen gesammelt' }, access_url: ['https://dokumente.tirol.gv.at/get/1a57645b-6c76-4550-a4a3-89947f36db57'] },
      ],
    })!
    expect(vo.draft.documents.map((d) => [d.title, withheldReason(d, vo.draft)])).toEqual([
      ['Begutachtungsschreiben extern', 'letter'],
      ['Verordnungsentwurf', null],
    ])
    // The reader keeps such a file among the statements since 05.12.2026; the archive would hold it back all the same.
    expect(vo.statements.map((s) => s.url)).toEqual(['https://dokumente.tirol.gv.at/get/1a57645b-6c76-4550-a4a3-89947f36db57'])
    expect(withheldReason({ title: 'Stellungnahmen gesammelt', url: 'https://dokumente.tirol.gv.at/get/1a57645b-6c76-4550-a4a3-89947f36db57' }, vo.draft)).toBe('stellungnahme')
  })

  it('takes the letter words wherever a Land uses them, and a Stellungnahme by its word', () => {
    const any = { land: 'w', id: 'w-1' }
    for (const title of ['Begleitschreiben', 'Anschreiben Begutachtung', 'Versendeschreiben', 'Begutachtungsschreiben extern']) expect(withheldReason({ title, url: 'https://x/a' }, any), title).toBe('letter')
    for (const title of ['Stellungnahme AK Tirol', 'AK Tirol – Stellungnahme', 'Stellungnahmen']) expect(withheldReason({ title, url: 'https://x/a' }, any), title).toBe('stellungnahme')
  })

  it('does not take a law whose title merely holds a word like them', () => {
    const titles = [
      'Gesetz, mit dem das Kärntner Ausschreibungsgesetz geändert wird',
      'Ausschreibung',
      'Vorschreibung von Abgaben – Erläuterungen',
      'Rundschreiben-Verordnung, Textgegenüberstellung',
      'Durchführungsrundschreiben',
      'Stellungnahmefrist',
      'Begutachtung VOText',
      'Begutachtungsentwurf',
      'Regierungsvorlage, Erläuterungen',
      'Bericht des Ausschusses',
      'Selbständiger Antrag',
    ]
    for (const title of titles) {
      for (const draft of [{ land: 'w', id: 'w-1' }, { land: 't', id: 't-2026-1' }, { land: 'sbg', id: 'sbg-1' }]) {
        expect(withheldReason({ title, url: 'https://x/a' }, draft), `${draft.land}: ${title}`).toBeNull()
      }
    }
    // Kärnten's own patterns hold for its Verordnungen and its Landtag only.
    expect(withheldReason({ title: 'Begutachtungsverfahren Europaschutzgebiet', url: 'https://x/a' }, { land: 'ktn', id: 'ktn-113253-2025-38' })).toBeNull()
  })

  it('keeps out what Salzburg files as the draft and the repo records as none (`notADraft`)', () => {
    expect(MISFILED.map((m) => [m.draft, m.reason])).toEqual([['sbg-23088', 'stellungnahme'], ['sbg-7365', 'letter']])
    for (const m of MISFILED) {
      expect(withheldReason({ title: 'Entwurf', url: m.url }, { land: 'sbg', id: m.draft })).toBe(m.reason)
      // The address its reader gives the document of that number.
      const [draft] = salzburgDrafts([{ title: 'Gesetz X', url: `https://service.salzburg.gv.at/pub/get/${m.draft.slice(4)}`, startedAt: '2020-01-01' }], 'gesetz')
      expect(draft!.documents[0]!.url).toBe(m.url)
    }
    expect(withheldReason({ title: 'Entwurf', url: 'https://service.salzburg.gv.at/pub/get/230880' }, { land: 'sbg', id: 'sbg-230880' })).toBeNull()
  })
})

describe('the daily run skips them before the index is asked', () => {
  const items = [
    { land: 'ktn', id: 'ktn-v1615', url: 'https://www.ktn.gv.at/v', documents: [
      { title: 'Anschreiben', url: 'https://www.ktn.gv.at/brief.pdf' },
      { title: 'Verordnungsentwurf', url: 'https://www.ktn.gv.at/vo.pdf' },
    ] },
    { land: 'sbg', id: 'sbg-23088', url: MISFILED[0]!.url, documents: [{ title: 'Entwurf', url: MISFILED[0]!.url }] },
    { land: 'stmk', id: 'stmk-1', url: 'https://www.landtag.steiermark.at/x', documents: [{ title: 'Entwurf', url: 'https://www.landtag.steiermark.at/x#dok=Entwurf' }, { title: 'Weitere Beilage (Titel auf der Seite des Landes)', url: 'https://www.landtag.steiermark.at/x#beilage-3' }] },
  ]

  it('counts them and wants the rest', () => {
    const r = selectWanted(items, new Map())
    expect(r.wanted.map((w) => w.url)).toEqual(['https://www.ktn.gv.at/vo.pdf'])
    expect([r.seen.size, r.withheld, r.postbackOnly, r.malformed]).toEqual([5, 2, 2, 0])
  })

  it('does not want a pruned URL again, whose last index line has no sha256', () => {
    const known = new Map([['https://www.ktn.gv.at/brief.pdf', { url: 'https://www.ktn.gv.at/brief.pdf', removed: 'letter' }]])
    expect(selectWanted(items, known).wanted.map((w) => w.url)).toEqual(['https://www.ktn.gv.at/vo.pdf'])
  })

  it('wants nothing of a draft the Land keeps in its own archive, unless another draft lists the file too', () => {
    const doc = (name: string) => ({ title: name, url: `https://www.land-oberoesterreich.gv.at/${name}.pdf` })
    const r = selectWanted([
      { land: 'ooe', id: 'ooe-v1', url: doc('a').url, documents: [doc('a'), doc('plan')], fromArchive: true },
      { land: 'ooe', id: 'ooe-v2', url: doc('b').url, documents: [doc('b'), doc('plan')] },
    ], new Map())
    expect(r.wanted.map((w) => [w.url, w.draft])).toEqual([[doc('b').url, 'ooe-v2'], [doc('plan').url, 'ooe-v2']])
    expect([r.seen.size, r.keptByLand]).toEqual([2, 1])
  })

  describe('a URL two drafts list is judged over all its listings', () => {
    const url = 'https://dokumente.tirol.gv.at/get/shared'
    const listed = (...titles: string[]) => titles.map((title, i) => ({ land: 't', id: `t-v${i}`, url: `https://www.data.gv.at/katalog/datasets/${i}`, documents: [{ title, url }] }))

    it('wants it when a later listing names it, recorded under that listing', () => {
      const r = selectWanted(listed('Dokument', 'Entwurf'), new Map())
      expect(r.wanted).toEqual([{ url, host: 'dokumente.tirol.gv.at', land: 't', draft: 't-v1', title: 'Entwurf' }])
      expect([r.seen.size, r.withheld]).toEqual([1, 0])
    })

    it('withholds it when a later listing calls it a letter or a Stellungnahme', () => {
      for (const later of ['Begleitschreiben', 'Stellungnahme AK Tirol']) {
        const r = selectWanted(listed('Entwurf', later), new Map())
        expect(r.wanted, later).toEqual([])
        expect([r.seen.size, r.withheld], later).toEqual([1, 1])
      }
    })

    it('withholds it as unnamed only when no listing names it', () => {
      const r = selectWanted(listed('Dokument', ''), new Map())
      expect([r.wanted.length, r.withheld]).toEqual([0, 1])
    })

    it('wants a URL listed twice under the same title once', () => {
      const r = selectWanted(listed('Entwurf', 'Entwurf'), new Map())
      expect(r.wanted.map((w) => [w.url, w.draft])).toEqual([[url, 't-v0']])
      expect([r.seen.size, r.withheld]).toEqual([1, 0])
    })
  })

  it('counts the withheld URLs the index still holds with a sha256: stored before the rule, not yet pruned', () => {
    const known = new Map<string, object>([
      ['https://www.ktn.gv.at/brief.pdf', { url: 'https://www.ktn.gv.at/brief.pdf', sha256: 'a'.repeat(64) }],
      [MISFILED[0]!.url, { url: MISFILED[0]!.url, removed: 'stellungnahme' }],
    ])
    const r = selectWanted(items, known)
    expect([r.withheld, r.withheldStored]).toEqual([2, 1])
    expect(selectWanted(items, new Map()).withheldStored).toBe(0)
  })
})

/** The plan's id as the head defines it, computed here on its own: every field of every entry. */
const planIdOf = (entries: { reason: string; sha256: string; url: string; land: string; draft: string; title: string; bytes: number }[]) =>
  createHash('sha256').update(entries.map((e) => JSON.stringify([e.reason, e.sha256, e.url, e.land, e.draft, e.title, e.bytes])).sort().join('\n')).digest('hex').slice(0, 12)
const planEntry = (e: { url: string; land: string; draft: string; title: string; sha256: string; bytes: number }, reason: string) =>
  ({ url: e.url, land: e.land, draft: e.draft, title: e.title, sha256: e.sha256, bytes: e.bytes, reason })

describe('prune — what was stored before the rules', () => {
  let dir = ''
  const sha = (c: string) => c.repeat(64)
  const line = (o: object) => JSON.stringify(o) + '\n'
  const LETTER_ONLY = { url: 'https://www.ktn.gv.at/brief.pdf', land: 'ktn', draft: 'ktn-v1615', title: 'Anschreiben', sha256: sha('a'), bytes: 1, contentType: 'application/pdf', fetchedAt: '2026-11-02T05:40:00Z' }
  const LETTER_SHARED = { url: 'https://dokumente.tirol.gv.at/get/brief', land: 't', draft: 't-vcecc', title: 'Begutachtungsschreiben extern', sha256: sha('b'), bytes: 1 }
  const KEPT_SHARED = { url: 'https://dokumente.tirol.gv.at/get/entwurf', land: 't', draft: 't-vcecc', title: 'Verordnungsentwurf', sha256: sha('b'), bytes: 1 }
  const KEPT = { url: 'https://www.ktn.gv.at/vo.pdf', land: 'ktn', draft: 'ktn-v1615', title: 'Verordnungsentwurf', sha256: sha('c'), bytes: 1 }
  const MISFILED_STORED = { url: MISFILED[0]!.url, land: 'sbg', draft: 'sbg-23088', title: 'Entwurf', sha256: sha('d'), bytes: 1 }
  const GONE = { url: 'https://www.ktn.gv.at/weg.pdf', land: 'ktn', draft: 'ktn-v1', title: 'Anschreiben', status: 404 }
  const PLANNED = [planEntry(LETTER_ONLY, 'letter'), planEntry(LETTER_SHARED, 'letter'), planEntry(MISFILED_STORED, 'stellungnahme')]
  const WRITTEN = '2026-12-05T09:00:00.000Z'
  const APPLIED = '2026-12-05T10:00:00.000Z'
  // No host here has a robots.txt: these tests are about the title rules.
  const noRobots = (async () => new Response('', { status: 404 })) as typeof fetch
  const plan = (options: Parameters<typeof prunePlan>[1] = {}) => prunePlan(dir, { fetchImpl: noRobots, pauseMs: 0, log: () => {}, now: () => WRITTEN, ...options })
  const apply = (id: string | undefined, options: Parameters<typeof pruneApply>[2] = {}) => pruneApply(dir, id, { log: () => {}, now: () => APPLIED, ...options })
  const planPath = () => join(dir, 'prune-plan.json')
  const readPlan = async () => JSON.parse(await readFile(planPath(), 'utf8'))
  const entryLines = (lines: string[]) => lines.filter((l) => /^(would remove|removed|finished|skipped) /.test(l))
  const append = (...entries: object[]) => writeFile(join(dir, 'docs', 'index.jsonl'), entries.map(line).join(''), { flag: 'a' })

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'bm-laender-archive-'))
    await mkdir(join(dir, 'docs'))
    await mkdir(join(dir, 'lists'))
    await writeFile(join(dir, 'lists', '2026-12-05.json.gz'), 'list')
    for (const c of ['a', 'b', 'c', 'd']) await writeFile(join(dir, 'docs', `${sha(c)}.pdf`), c)
    // A URL stored once under an older title: the last line wins.
    const stale = { ...LETTER_ONLY, title: 'Dokument', sha256: sha('a') }
    await writeFile(join(dir, 'docs', 'index.jsonl'), [stale, LETTER_ONLY, LETTER_SHARED, KEPT_SHARED, KEPT, MISFILED_STORED, GONE].map(line).join(''))
  })
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  const snapshot = async () => ({
    docs: (await readdir(join(dir, 'docs'))).sort(),
    index: await readFile(join(dir, 'docs', 'index.jsonl'), 'utf8'),
    lists: await readdir(join(dir, 'lists')),
  })

  it('the dry run lists every entry, writes them as the plan, names its id last, and changes neither the store nor the index', async () => {
    const before = await snapshot()
    const lines: string[] = []
    const r = await plan({ log: (l) => lines.push(l) })
    const id = planIdOf(PLANNED)
    expect(r).toEqual({ id, entries: 3, files: 2, bytes: 2, shared: 1 })
    expect(entryLines(lines)).toEqual([
      `would remove letter ktn ktn-v1615 „Anschreiben" https://www.ktn.gv.at/brief.pdf (${sha('a')}.pdf)`,
      `would remove letter t t-vcecc „Begutachtungsschreiben extern" ${LETTER_SHARED.url} (file kept: another URL stores the same content)`,
      `would remove stellungnahme sbg sbg-23088 „Entwurf" ${MISFILED_STORED.url} (${sha('d')}.pdf)`,
    ])
    expect(lines.slice(-2)).toEqual([
      'prune: 3 URLs, 2 files to delete (2 bytes), 1 file kept for a URL that stays; dry run, store and index unchanged',
      `prune: plan ${id} written; read the list above, then remove exactly this with --prune --apply ${id}`,
    ])
    expect(await snapshot()).toEqual(before)
    expect(await readPlan()).toEqual({ id, writtenAt: WRITTEN, entries: PLANNED })
  })

  it('two dry runs over the same store give the same id; each replaces the plan', async () => {
    const first = await plan()
    const second = await plan({ now: () => '2026-12-05T09:30:00.000Z' })
    expect(second.id).toBe(first.id)
    expect(await readPlan()).toMatchObject({ id: first.id, writtenAt: '2026-12-05T09:30:00.000Z' })
    // Any difference in what would go changes it.
    await append({ url: 'https://www.ktn.gv.at/brief2.pdf', land: 'ktn', draft: 'ktn-v1615', title: 'Begleitschreiben', sha256: sha('c'), bytes: 1 })
    expect((await plan()).id).not.toBe(first.id)
  })

  it('with nothing to remove the dry run writes no plan, removes one left from before, and says so', async () => {
    await writeFile(join(dir, 'docs', 'index.jsonl'), [KEPT].map(line).join(''))
    await writeFile(planPath(), JSON.stringify({ id: 'abc123def456', writtenAt: WRITTEN, entries: [] }))
    const lines: string[] = []
    expect(await plan({ log: (l) => lines.push(l) })).toEqual({ id: null, entries: 0, files: 0, bytes: 0, shared: 0 })
    expect(existsSync(planPath())).toBe(false)
    expect(lines.at(-1)).toBe('prune: nothing to remove, so no plan written; the plan of an earlier dry run is removed')
    lines.length = 0
    await plan({ log: (l) => lines.push(l) })
    expect(lines.at(-1)).toBe('prune: nothing to remove, so no plan written')
  })

  it('--apply with the plan\'s id deletes a file no kept URL shares, keeps a shared one, appends a line per URL, and removes the plan', async () => {
    const before = await snapshot()
    const { id } = await plan()
    const lines: string[] = []
    expect(await apply(id!, { log: (l) => lines.push(l) })).toEqual({ removed: 3, finished: 0, skipped: 0, files: 2, bytes: 2, shared: 1 })
    const after = await snapshot()
    expect(after.docs).toEqual([`${sha('b')}.pdf`, `${sha('c')}.pdf`, 'index.jsonl'])
    expect(after.lists).toEqual(before.lists)
    expect(after.index.startsWith(before.index)).toBe(true)
    expect(after.index.slice(before.index.length).trim().split('\n').map((l) => JSON.parse(l))).toEqual([
      { url: LETTER_ONLY.url, land: 'ktn', draft: 'ktn-v1615', title: 'Anschreiben', removed: 'letter', removedAt: APPLIED },
      { url: LETTER_SHARED.url, land: 't', draft: 't-vcecc', title: 'Begutachtungsschreiben extern', removed: 'letter', removedAt: APPLIED },
      { url: MISFILED_STORED.url, land: 'sbg', draft: 'sbg-23088', title: 'Entwurf', removed: 'stellungnahme', removedAt: APPLIED },
    ])
    expect(entryLines(lines)).toEqual([
      `removed letter ktn ktn-v1615 „Anschreiben" https://www.ktn.gv.at/brief.pdf (${sha('a')}.pdf)`,
      `removed letter t t-vcecc „Begutachtungsschreiben extern" ${LETTER_SHARED.url} (file kept: another URL stores the same content)`,
      `removed stellungnahme sbg sbg-23088 „Entwurf" ${MISFILED_STORED.url} (${sha('d')}.pdf)`,
    ])
    expect(lines.slice(-7)).toEqual([
      'prune: URLs by Land and reason',
      '  Land  letter  stellungnahme  unnamed  robots',
      '  ktn        1              0        0       0',
      '  sbg        0              1        0       0',
      '  t          1              0        0       0',
      '  all        2              1        0       0',
      `prune: removed 3 URLs, skipped 0, 2 files deleted (2 bytes), 1 file kept for a URL that stays; plan ${id} applied and removed`,
    ])
    // The plan is gone: the same plan cannot be applied twice.
    expect(existsSync(planPath())).toBe(false)
    const once = await snapshot()
    await expect(apply(id!)).rejects.toThrow(/no plan at /)
    expect(await snapshot()).toEqual(once)
    // The history says what happened, and the next dry run finds nothing left.
    const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
    expect(known.get(LETTER_ONLY.url)).toMatchObject({ removed: 'letter' })
    expect(known.get(KEPT_SHARED.url)).toMatchObject({ sha256: sha('b') })
    expect(await plan()).toEqual({ id: null, entries: 0, files: 0, bytes: 0, shared: 0 })
    // And the daily run does not fetch them again.
    const items = [{ land: 'ktn', id: 'ktn-v1615', url: 'https://www.ktn.gv.at/v', documents: [{ title: 'Anschreiben', url: LETTER_ONLY.url }, { title: 'Verordnungsentwurf', url: KEPT.url }] }]
    expect(selectWanted(items, known).wanted).toEqual([])
  })

  it('removes a stored unnamed file and a stored mail too, each with its reason', async () => {
    const UNNAMED = { url: 'https://dokumente.tirol.gv.at/get/u', land: 't', draft: 't-v9cd5', title: 'Dokument', sha256: sha('e'), bytes: 1 }
    const MAIL = { url: 'https://dokumente.tirol.gv.at/get/m', land: 't', draft: 't-vb2f3', title: 'AW: LW-LR-13/6/12-2026 - Verordnung …; Begutachtungsverfahren', sha256: sha('f'), bytes: 1 }
    for (const c of ['e', 'f']) await writeFile(join(dir, 'docs', `${sha(c)}.pdf`), c)
    await append(UNNAMED, MAIL)
    const { id } = await plan()
    const lines: string[] = []
    expect(await apply(id!, { log: (l) => lines.push(l) })).toEqual({ removed: 5, finished: 0, skipped: 0, files: 4, bytes: 4, shared: 1 })
    expect(entryLines(lines).slice(3, 5)).toEqual([
      `removed unnamed t t-v9cd5 „Dokument" https://dokumente.tirol.gv.at/get/u (${sha('e')}.pdf)`,
      `removed letter t t-vb2f3 „AW: LW-LR-13/6/12-2026 - Verordnung …; Begutachtungsverfahren" https://dokumente.tirol.gv.at/get/m (${sha('f')}.pdf)`,
    ])
    expect(lines.at(-1)).toBe(`prune: removed 5 URLs, skipped 0, 4 files deleted (4 bytes), 1 file kept for a URL that stays; plan ${id} applied and removed`)
    expect((await readdir(join(dir, 'docs'))).sort()).toEqual([`${sha('b')}.pdf`, `${sha('c')}.pdf`, 'index.jsonl'])
    const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
    expect([known.get(UNNAMED.url)?.removed, known.get(MISFILED_STORED.url)?.removed, known.get(MAIL.url)?.removed]).toEqual(['unnamed', 'stellungnahme', 'letter'])
  })

  describe('--apply refuses, and changes nothing', () => {
    // A string is the whole message; a RegExp a part of it.
    const unchanged = async (refusal: () => Promise<unknown>, message: string | RegExp) => {
      const before = { ...(await snapshot()), plan: await readFile(planPath(), 'utf8').catch(() => null) }
      await expect(refusal()).rejects.toThrow(typeof message === 'string' ? new Error(message) : message)
      expect({ ...(await snapshot()), plan: await readFile(planPath(), 'utf8').catch(() => null) }).toEqual(before)
    }

    it('without an id', async () => {
      await plan()
      await unchanged(() => apply(undefined), 'prune --apply: no plan id given; run --prune, read its list, then pass the id its last line names')
      await unchanged(() => apply(''), /no plan id given/)
    })

    it('without a plan file', async () => {
      await unchanged(() => apply('abc123def456'), `prune --apply: no plan at ${planPath()}; run --prune, read its list, then apply the id its last line names`)
    })

    it('with another id than the plan\'s', async () => {
      const { id } = await plan()
      await unchanged(() => apply('000000000000'), `prune --apply: the plan at ${planPath()} is ${id}, not 000000000000; apply the id the last dry run named, or run --prune again`)
    })

    it('for a plan whose entries no longer give its id: an entry added by hand', async () => {
      const { id } = await plan()
      const edited = await readPlan()
      edited.entries.push(planEntry(KEPT, 'letter'))
      await writeFile(planPath(), JSON.stringify(edited))
      await unchanged(() => apply(id!), `prune --apply: the plan at ${planPath()} does not give its own id ${id} (edited or damaged); run --prune again and read its list`)
      // A plan that is no JSON at all is damaged too.
      await writeFile(planPath(), '{"id":')
      await unchanged(() => apply(id!), /\(edited or damaged\)/)
    })

    it('for a plan whose title of an entry was edited by hand: the id covers every field', async () => {
      const { id } = await plan()
      const edited = await readPlan()
      edited.entries[0].title = 'Verordnungsentwurf'
      await writeFile(planPath(), JSON.stringify(edited))
      await unchanged(() => apply(id!), `prune --apply: the plan at ${planPath()} does not give its own id ${id} (edited or damaged); run --prune again and read its list`)
    })

    it('for a plan without its id', async () => {
      await plan()
      const { id, ...withoutId } = await readPlan()
      await writeFile(planPath(), JSON.stringify(withoutId))
      await unchanged(() => apply(id), `prune --apply: the plan at ${planPath()} has no id (edited or damaged); run --prune again and read its list`)
    })

    it('while a daily run is at work: its marker names the pid and the start, and the plan\'s last hour', async () => {
      const { id } = await plan()
      const marker = join(dir, 'daily-run.4242.json')
      await writeFile(marker, JSON.stringify({ pid: 4242, startedAt: APPLIED }))
      const asked: number[] = []
      await unchanged(() => apply(id!, { processExists: (pid: number) => (asked.push(pid), true) }),
        `prune --apply: a daily run is at work: pid 4242, started ${APPLIED} (marker ${marker}); nothing was changed. ` +
        `Apply the same id ${id} again when it has finished; the plan holds until 2026-12-06T09:00:00.000Z, 24 hours after it was written. If no such run exists, remove the marker by hand`)
      expect(asked).toEqual([4242])
      expect(await readFile(marker, 'utf8')).toBe(JSON.stringify({ pid: 4242, startedAt: APPLIED }))
    })

    it.skipIf(process.getuid?.() === 0)('when it cannot look for a daily run\'s marker: the archive\'s directory cannot be listed', async () => {
      const { id } = await plan()
      await chmod(dir, 0o300)
      try {
        await unchanged(() => apply(id!), new RegExp(`^prune --apply: cannot look for a daily run's marker in ${escape(dir)} \\(EACCES[^)]*\\); nothing was changed$`))
      } finally {
        await chmod(dir, 0o700)
      }
    })
    it('for a plan older than 24 hours', async () => {
      const { id } = await plan({ now: () => '2026-12-04T09:59:59.000Z' })
      await unchanged(() => apply(id!), `prune --apply: plan ${id} was written at 2026-12-04T09:59:59.000Z, more than 24 hours ago; run --prune again and read its list`)
      // 23 hours is within the day.
      await plan({ now: () => '2026-12-04T11:00:00.000Z' })
      expect((await apply(id!)).removed).toBe(3)
    })
  })

  describe('--apply against the index as it is then: the daily run may have appended since the plan', () => {
    it('keeps the file a URL stored after the plan shares, and still removes the planned URL', async () => {
      const { id } = await plan()
      const NEW_SAME = { url: 'https://www.ktn.gv.at/vo-neu.pdf', land: 'ktn', draft: 'ktn-v1615', title: 'Verordnungsentwurf Fassung 2', sha256: sha('a'), bytes: 1 }
      await append(NEW_SAME)
      const lines: string[] = []
      expect(await apply(id!, { log: (l) => lines.push(l) })).toEqual({ removed: 3, finished: 0, skipped: 0, files: 1, bytes: 1, shared: 2 })
      expect(entryLines(lines)[0]).toBe(`removed letter ktn ktn-v1615 „Anschreiben" ${LETTER_ONLY.url} (file kept: another URL stores the same content)`)
      expect(existsSync(join(dir, 'docs', `${sha('a')}.pdf`))).toBe(true)
      const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
      expect(known.get(LETTER_ONLY.url)).toMatchObject({ removed: 'letter' })
      expect(known.get(NEW_SAME.url)).toMatchObject({ sha256: sha('a') })
    })

    it('skips and names a planned URL fetched again under another content, and keeps its new file', async () => {
      const { id } = await plan()
      await writeFile(join(dir, 'docs', `${sha('9')}.pdf`), '9')
      await append({ ...MISFILED_STORED, sha256: sha('9') })
      const lines: string[] = []
      expect(await apply(id!, { log: (l) => lines.push(l) })).toEqual({ removed: 2, finished: 0, skipped: 1, files: 1, bytes: 1, shared: 1 })
      expect(lines).toContain(`skipped stellungnahme sbg sbg-23088 „Entwurf" ${MISFILED_STORED.url} (fetched again under another content since the plan)`)
      expect(lines.at(-1)).toBe(`prune: removed 2 URLs, skipped 1, 1 file deleted (1 bytes), 1 file kept for a URL that stays; plan ${id} applied and removed`)
      expect(existsSync(join(dir, 'docs', `${sha('9')}.pdf`))).toBe(true)
      const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
      expect(known.get(MISFILED_STORED.url)).toMatchObject({ sha256: sha('9') })
      expect(known.get(MISFILED_STORED.url)?.removed).toBeUndefined()
    })

    it('skips and names a title-reason entry today\'s rules no longer withhold', async () => {
      const { id } = await plan()
      // A newer line names it: its title says what it is, so it is no letter by its title any more.
      await append({ ...LETTER_ONLY, title: 'Verordnungsentwurf' })
      const lines: string[] = []
      expect(await apply(id!, { log: (l) => lines.push(l) })).toMatchObject({ removed: 2, skipped: 1 })
      expect(lines).toContain(`skipped letter ktn ktn-v1615 „Anschreiben" ${LETTER_ONLY.url} (today's rules no longer withhold it as letter)`)
      expect(existsSync(join(dir, 'docs', `${sha('a')}.pdf`))).toBe(true)
      expect((await readIndex(join(dir, 'docs', 'index.jsonl'))).get(LETTER_ONLY.url)).toMatchObject({ sha256: sha('a'), title: 'Verordnungsentwurf' })
    })

    it('finishes a removal a killed run cut between its `removed` line and the delete: the file goes, logged as finished', async () => {
      const { id } = await plan()
      await append({ url: LETTER_ONLY.url, land: 'ktn', draft: 'ktn-v1615', title: 'Anschreiben', removed: 'letter', removedAt: WRITTEN })
      const lines: string[] = []
      expect(await apply(id!, { log: (l) => lines.push(l) })).toEqual({ removed: 2, finished: 1, skipped: 0, files: 2, bytes: 2, shared: 1 })
      expect(entryLines(lines)[0]).toBe(`finished letter ktn ktn-v1615 „Anschreiben" ${LETTER_ONLY.url} (${sha('a')}.pdf: left by a removal that was cut)`)
      expect(lines.at(-1)).toBe(`prune: removed 2 URLs, finished 1 cut removal, skipped 0, 2 files deleted (2 bytes), 1 file kept for a URL that stays; plan ${id} applied and removed`)
      expect((await readdir(join(dir, 'docs'))).sort()).toEqual([`${sha('b')}.pdf`, `${sha('c')}.pdf`, 'index.jsonl'])
    })

    it('skips a planned URL removed in the meantime for another reason, and leaves its file', async () => {
      const { id } = await plan()
      await append({ url: LETTER_ONLY.url, land: 'ktn', draft: 'ktn-v1615', title: 'Anschreiben', removed: 'unnamed', removedAt: WRITTEN })
      const lines: string[] = []
      expect(await apply(id!, { log: (l) => lines.push(l) })).toMatchObject({ removed: 2, finished: 0, skipped: 1 })
      expect(lines).toContain(`skipped letter ktn ktn-v1615 „Anschreiben" ${LETTER_ONLY.url} (already removed (unnamed))`)
      expect(existsSync(join(dir, 'docs', `${sha('a')}.pdf`))).toBe(true)
    })
  })

  describe('the daily run\'s markers: neither prune command runs beside a daily run (05.12.2026)', () => {
    const markerOf = (pid: number) => join(dir, `daily-run.${pid}.json`)
    const writeMarker = (pid: number, startedAt = APPLIED) => writeFile(markerOf(pid), JSON.stringify({ pid, startedAt }))
    const EXPIRES = '2026-12-06T09:00:00.000Z'
    const tail = (id: string, runs = 1) => `Apply the same id ${id} again when ${runs === 1 ? 'it has' : 'they have'} finished; the plan holds until ${EXPIRES}, 24 hours after it was written. ` +
      `If no such ${runs === 1 ? 'run exists, remove the marker' : 'runs exist, remove the markers'} by hand`

    it('refuses while two runs are at work, naming both, and while the second is still at work after the first has ended', async () => {
      const { id } = await plan()
      await writeMarker(4242)
      // A marker whose content cannot be read is still its pid's: the start is unknown.
      await writeFile(markerOf(4243), '{"pid":')
      await expect(apply(id!, { processExists: () => true })).rejects.toThrow(
        `prune --apply: 2 daily runs are at work: pid 4242, started ${APPLIED} (marker ${markerOf(4242)}); pid 4243, start unknown (marker ${markerOf(4243)}); nothing was changed. ${tail(id!, 2)}`)
      await rm(markerOf(4242))
      await expect(apply(id!, { processExists: () => true })).rejects.toThrow(
        `prune --apply: a daily run is at work: pid 4243, start unknown (marker ${markerOf(4243)}); nothing was changed. ${tail(id!)}`)
      expect(existsSync(planPath())).toBe(true)
    })

    it('refuses for a marker whose process exists whatever its age, and for one that is a directory', async () => {
      const { id } = await plan()
      await writeMarker(4242, '2026-12-03T10:00:00.000Z')
      await expect(apply(id!, { processExists: () => true })).rejects.toThrow(`pid 4242, started 2026-12-03T10:00:00.000Z (marker ${markerOf(4242)}); nothing was changed`)
      await rm(markerOf(4242))
      await mkdir(markerOf(123))
      await expect(apply(id!, { processExists: () => true })).rejects.toThrow(`a daily run is at work: pid 123, start unknown (marker ${markerOf(123)}); nothing was changed`)
    })

    it('passes a marker whose process is gone, names it once, and leaves the file: it is the daily run\'s', async () => {
      const { id } = await plan()
      await writeMarker(4242)
      const lines: string[] = []
      expect((await apply(id!, { processExists: () => false, log: (l) => lines.push(l) })).removed).toBe(3)
      expect(lines.filter((l) => l.includes('daily-run.'))).toEqual([
        `prune: the marker ${markerOf(4242)} of a daily run (pid 4242, started ${APPLIED}) is stale: its process is gone; the removal goes on`,
      ])
      expect(existsSync(markerOf(4242))).toBe(true)
      expect(existsSync(planPath())).toBe(false)
    })

    it('the dry run refuses while a run is at work and asks no host', async () => {
      await writeMarker(4242)
      const asked: string[] = []
      const failing = (async (input: string | URL | Request) => {
        asked.push(String(input))
        throw new Error('the dry run asked a host')
      }) as typeof fetch
      await expect(plan({ fetchImpl: failing, processExists: () => true })).rejects.toThrow(
        `prune: a daily run is at work: pid 4242, started ${APPLIED} (marker ${markerOf(4242)}); the dry run asks the Länder's hosts too and would pace beside it, so it asked none and wrote no plan. ` +
        'Run --prune again when it has finished. If no such run exists, remove the marker by hand')
      expect(asked).toEqual([])
      expect(existsSync(planPath())).toBe(false)
    })

    it('stops before an entry when a run has started, with the table and counts of what was done, and the same id finishes the rest', async () => {
      const { id } = await plan()
      const lines: string[] = []
      const log = (l: string) => {
        lines.push(l)
        // The run starts while the second entry, whose file another URL keeps, is removed: the third entry's check finds it.
        if (l.startsWith(`removed letter t `)) writeFileSync(markerOf(4242), JSON.stringify({ pid: 4242, startedAt: APPLIED }))
      }
      await expect(apply(id!, { processExists: () => true, log })).rejects.toThrow(
        `prune --apply: stopped, a daily run is at work: pid 4242, started ${APPLIED} (marker ${markerOf(4242)}); 2 URLs removed, 1 left. ${tail(id!)}`)
      expect(lines.slice(-7)).toEqual([
        'prune: URLs by Land and reason',
        '  Land  letter  stellungnahme  unnamed  robots',
        '  ktn        1              0        0       0',
        '  t          1              0        0       0',
        '  all        2              0        0       0',
        'prune: 1 file deleted (1 bytes), 1 file kept for a URL that stays',
        `prune: stopped, a daily run started meanwhile: 2 URLs removed, 1 left; plan ${id} kept`,
      ])
      expect((await readdir(join(dir, 'docs'))).sort()).toEqual([`${sha('b')}.pdf`, `${sha('c')}.pdf`, `${sha('d')}.pdf`, 'index.jsonl'])
      expect(existsSync(planPath())).toBe(true)

      await rm(markerOf(4242))
      expect(await apply(id!, { processExists: () => true })).toEqual({ removed: 1, finished: 0, skipped: 2, files: 1, bytes: 1, shared: 0 })
      expect(existsSync(planPath())).toBe(false)
    })

    describe('a run that appears between an entry\'s `removed` line and its delete', () => {
      const cutFirst = async (id: string) => {
        const lines: string[] = []
        const log = (l: string) => {
          lines.push(l)
          if (l.startsWith('removed ') && !existsSync(markerOf(4242))) writeFileSync(markerOf(4242), JSON.stringify({ pid: 4242, startedAt: APPLIED }))
        }
        await expect(apply(id, { processExists: () => true, log })).rejects.toThrow(
          `prune --apply: stopped, a daily run is at work: pid 4242, started ${APPLIED} (marker ${markerOf(4242)}); 1 URL removed, 2 left. ${tail(id)}`)
        return lines
      }

      it('stops with the file not deleted, and the same id later finishes it and removes the rest', async () => {
        const { id } = await plan()
        const lines = await cutFirst(id!)
        expect(lines.slice(-4)).toEqual([
          '  ktn        1              0        0       0',
          '  all        1              0        0       0',
          'prune: 0 files deleted (0 bytes), 0 files kept for a URL that stays',
          `prune: stopped, a daily run started meanwhile: 1 URL removed, 2 left; plan ${id} kept; the file of ${LETTER_ONLY.url} stays until the same id is applied again`,
        ])
        expect((await readIndex(join(dir, 'docs', 'index.jsonl'))).get(LETTER_ONLY.url)).toMatchObject({ removed: 'letter' })
        expect(existsSync(join(dir, 'docs', `${sha('a')}.pdf`))).toBe(true)
        expect(existsSync(planPath())).toBe(true)

        await rm(markerOf(4242))
        const again: string[] = []
        expect(await apply(id!, { processExists: () => true, log: (l) => again.push(l) })).toEqual({ removed: 2, finished: 1, skipped: 0, files: 2, bytes: 2, shared: 1 })
        expect(entryLines(again)[0]).toBe(`finished letter ktn ktn-v1615 „Anschreiben" ${LETTER_ONLY.url} (${sha('a')}.pdf: left by a removal that was cut)`)
        expect((await readdir(join(dir, 'docs'))).sort()).toEqual([`${sha('b')}.pdf`, `${sha('c')}.pdf`, 'index.jsonl'])
        expect(existsSync(planPath())).toBe(false)
      })

      it('keeps the file and skips the entry where the daily run stored a URL of the same content in between', async () => {
        const { id } = await plan()
        await cutFirst(id!)
        await rm(markerOf(4242))
        const NEW_SAME = { url: 'https://www.ktn.gv.at/vo-neu.pdf', land: 'ktn', draft: 'ktn-v1615', title: 'Verordnungsentwurf Fassung 2', sha256: sha('a'), bytes: 1 }
        await append(NEW_SAME)
        const again: string[] = []
        expect(await apply(id!, { processExists: () => true, log: (l) => again.push(l) })).toEqual({ removed: 2, finished: 0, skipped: 1, files: 1, bytes: 1, shared: 1 })
        expect(again).toContain(`skipped letter ktn ktn-v1615 „Anschreiben" ${LETTER_ONLY.url} (already removed (letter))`)
        expect(existsSync(join(dir, 'docs', `${sha('a')}.pdf`))).toBe(true)
      })
    })

    it('a removal stopped before its first entry leaves a cut index byte-identical: the newline is written only before the first append', async () => {
      await writeFile(join(dir, 'docs', 'index.jsonl'), '{"url":"https://www.ktn.gv.at/cut.pdf","land":"k', { flag: 'a' })
      const { id } = await plan()
      await writeMarker(4242)
      const index = await readFile(join(dir, 'docs', 'index.jsonl'), 'utf8')
      // Gone at the first look, back at the entry's: the run started in between.
      let looks = 0
      await expect(apply(id!, { processExists: () => looks++ > 0 })).rejects.toThrow(/^prune --apply: stopped, a daily run is at work: pid 4242.*; 0 URLs removed, 3 left\./)
      expect(await readFile(join(dir, 'docs', 'index.jsonl'), 'utf8')).toBe(index)
      expect(existsSync(planPath())).toBe(true)
    })

    it.skipIf(process.getuid?.() === 0)('stops, with the plan kept, when the markers cannot be looked for mid-removal', async () => {
      const { id } = await plan()
      const log = (l: string) => {
        if (l.startsWith('removed letter t ')) chmodSync(dir, 0o300)
      }
      try {
        await expect(apply(id!, { log })).rejects.toThrow(new RegExp(`^prune --apply: stopped, cannot look for a daily run's marker in ${escape(dir)} \\(EACCES[^)]*\\); 2 URLs removed, 1 left\\. ` +
          `Apply the same id ${id} again; the plan holds until ${escape(EXPIRES)}, 24 hours after it was written$`))
      } finally {
        chmodSync(dir, 0o700)
      }
      expect(existsSync(planPath())).toBe(true)
    })

    it('the plan leaves no temporary file when it cannot be written', async () => {
      await mkdir(join(planPath(), 'x'), { recursive: true })
      await expect(plan()).rejects.toThrow()
      expect(existsSync(`${planPath()}.tmp`)).toBe(false)
    })

    it('the defect, end to end: a removal started while the daily run stores a URL with a planned content refuses, and applied afterwards keeps the shared file', async () => {
      // A letter stored under its real content, which a new named URL of today's list shares.
      const content = 'the same PDF'
      const real = createHash('sha256').update(content).digest('hex')
      const LETTER = { url: 'https://www.ktn.gv.at/brief-2.pdf', land: 'ktn', draft: 'ktn-v1700', title: 'Anschreiben', sha256: real, bytes: content.length }
      const NEW_URL = 'https://www.ktn.gv.at/vo-1700.pdf'
      await writeFile(join(dir, 'docs', `${real}.pdf`), content)
      await append(LETTER)
      const { id } = await plan()

      const list = { sources: [{ land: 'ktn', state: 'ok' }], items: [
        { land: 'ktn', id: 'ktn-v1700', url: 'https://www.ktn.gv.at/v1700', documents: [{ title: 'Verordnungsentwurf', url: NEW_URL }] },
      ] }
      let release = () => {}
      const gate = new Promise<void>((resolve) => { release = resolve })
      let entered = () => {}
      const fetching = new Promise<void>((resolve) => { entered = resolve })
      const fetchImpl = (async (input: string | URL | Request) => {
        const url = String(input)
        if (url.endsWith('/api/laender?status=all')) return new Response(JSON.stringify(list))
        if (url.endsWith('/robots.txt')) return new Response('', { status: 404 })
        if (url === NEW_URL) {
          entered()
          await gate
          return new Response(content, { headers: { 'content-type': 'application/pdf' } })
        }
        throw new Error(`not in the stand-in: ${url}`)
      }) as typeof fetch
      const daily = main({ dir, app: 'http://app.test', fetchImpl, pauseMs: 0, log: () => {} })
      try {
        await fetching
        // The daily run is at work, its process is this one: the removal refuses and changes nothing.
        const before = { ...(await snapshot()), plan: await readFile(planPath(), 'utf8') }
        await expect(apply(id!)).rejects.toThrow(new RegExp(`^prune --apply: a daily run is at work: pid ${process.pid}, started [0-9T:.Z-]+ \\(marker ${escape(markerOf(process.pid))}\\); nothing was changed\\.`))
        expect({ ...(await snapshot()), plan: await readFile(planPath(), 'utf8') }).toEqual(before)
      } finally {
        release()
        await daily
      }
      expect(existsSync(markerOf(process.pid))).toBe(false)
      expect((await readIndex(join(dir, 'docs', 'index.jsonl'))).get(NEW_URL)).toMatchObject({ sha256: real })

      // Applied after the run: the letter's URL goes, its file stays for the new URL.
      const lines: string[] = []
      expect((await apply(id!, { log: (l) => lines.push(l) })).removed).toBe(4)
      expect(lines).toContain(`removed letter ktn ktn-v1700 „Anschreiben" ${LETTER.url} (file kept: another URL stores the same content)`)
      expect(existsSync(join(dir, 'docs', `${real}.pdf`))).toBe(true)
      const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
      expect(known.get(LETTER.url)).toMatchObject({ removed: 'letter' })
      expect(known.get(NEW_URL)).toMatchObject({ sha256: real })
    })
  })
  describe('a removal never goes unrecorded', () => {
    it('after an index whose last line a killed run cut, every planned URL reads as removed', async () => {
      await writeFile(join(dir, 'docs', 'index.jsonl'), '{"url":"https://www.ktn.gv.at/cut.pdf","land":"k', { flag: 'a' })
      const { id } = await plan()
      await apply(id!)
      const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
      expect(PLANNED.map((e) => known.get(e.url)?.removed)).toEqual(['letter', 'letter', 'stellungnahme'])
    })

    it('writes the `removed` line before it deletes the file', async () => {
      const { id } = await plan()
      // The file cannot be deleted: a directory in its place.
      await rm(join(dir, 'docs', `${sha('a')}.pdf`))
      await mkdir(join(dir, 'docs', `${sha('a')}.pdf`))
      await writeFile(join(dir, 'docs', `${sha('a')}.pdf`, 'x'), 'x')
      await expect(apply(id!)).rejects.toThrow()
      expect((await readIndex(join(dir, 'docs', 'index.jsonl'))).get(LETTER_ONLY.url)).toMatchObject({ removed: 'letter' })
    })
  })

  describe('an unreadable store is not an empty one', () => {
    const indexPath = () => join(dir, 'docs', 'index.jsonl')
    const unreadable = async () => {
      await rm(indexPath())
      await mkdir(indexPath())
    }

    it('readIndex: a missing file is an empty index, any other error is thrown', async () => {
      expect((await readIndex(join(dir, 'docs', 'none.jsonl'))).size).toBe(0)
      await unreadable()
      await expect(readIndex(indexPath())).rejects.toThrow(/EISDIR/)
    })

    it('the dry run throws and leaves an earlier plan as it was', async () => {
      await plan()
      const before = await readFile(planPath(), 'utf8')
      await unreadable()
      await expect(plan()).rejects.toThrow(/EISDIR/)
      expect(await readFile(planPath(), 'utf8')).toBe(before)
    })

    it('the removal throws and leaves the plan', async () => {
      const { id } = await plan()
      const before = await readFile(planPath(), 'utf8')
      await unreadable()
      await expect(apply(id!)).rejects.toThrow(/EISDIR/)
      expect(await readFile(planPath(), 'utf8')).toBe(before)
      expect((await readdir(join(dir, 'docs'))).sort()).toEqual([`${sha('a')}.pdf`, `${sha('b')}.pdf`, `${sha('c')}.pdf`, `${sha('d')}.pdf`, 'index.jsonl'])
    })
  })
})

describe('prune — what a host\'s robots.txt excludes (maintainer, 05.12.2026)', () => {
  const robots = (name: string) => readFileSync(new URL(`./fixtures/robots/${name}`, import.meta.url), 'utf8')
  const sha = (c: string) => c.repeat(64)
  const line = (o: object) => JSON.stringify(o) + '\n'
  const VBG_DOC = { url: 'https://vorarlberg.at/documents/302033/34682067/e.pdf', land: 'vbg', draft: 'vbg-34682067', title: 'Begutachtungsentwurf', sha256: sha('a'), bytes: 100 }
  const VBG_PAGE = { url: 'https://vorarlberg.at/-/x.pdf', land: 'vbg', draft: 'vbg-1', title: 'Entwurf', sha256: sha('b'), bytes: 20 }
  const KTN_DOC = { url: 'https://www.ktn.gv.at/DE/repos/files/g%2epdf', land: 'ktn', draft: 'ktn-1-2025-1', title: 'Entwurf', sha256: sha('c'), bytes: 300 }
  // The same content as VBG_PAGE, which stays: the file stays with it.
  const KTN_SHARED = { url: 'https://www.ktn.gv.at/DE/repos/files/h.pdf', land: 'ktn', draft: 'ktn-1-2025-2', title: 'Erläuterungen', sha256: sha('b'), bytes: 20 }
  const SBG_DOC = { url: 'https://service.salzburg.gv.at/pub/get/1', land: 'sbg', draft: 'sbg-1', title: 'Entwurf', sha256: sha('d'), bytes: 4000 }
  const KTN_LETTER = { url: 'https://www.ktn.gv.at/brief.pdf', land: 'ktn', draft: 'ktn-v1615', title: 'Anschreiben', sha256: sha('e'), bytes: 5 }
  const NOT_HTTPS = { url: 'not an address', land: 'w', draft: 'w-1', title: 'Entwurf', sha256: sha('f'), bytes: 1 }
  const ROBOTS: Record<string, () => Response> = {
    'https://vorarlberg.at/robots.txt': () => new Response(robots('vorarlberg-2026-12-05.txt')),
    'https://www.ktn.gv.at/robots.txt': () => new Response(robots('shape-disallow-all.txt')),
    'https://service.salzburg.gv.at/robots.txt': () => new Response('', { status: 403 }),
  }
  let dir = ''
  let asked: string[] = []
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = String(input)
    asked.push(url)
    const answer = ROBOTS[url]
    if (!answer) throw new Error(`not in the stand-in: ${url}`)
    return answer()
  }) as typeof fetch
  const now = () => '2026-12-05T10:00:00.000Z'

  beforeEach(async () => {
    asked = []
    dir = await mkdtemp(join(tmpdir(), 'bm-laender-prune-robots-'))
    await mkdir(join(dir, 'docs'))
    for (const c of ['a', 'b', 'c', 'd', 'e', 'f']) await writeFile(join(dir, 'docs', `${sha(c)}.pdf`), c)
    await writeFile(join(dir, 'docs', 'index.jsonl'), [VBG_DOC, VBG_PAGE, KTN_DOC, KTN_SHARED, SBG_DOC, KTN_LETTER, NOT_HTTPS].map(line).join(''))
  })
  afterEach(async () => {
    vi.unstubAllGlobals()
    await rm(dir, { recursive: true, force: true })
  })
  const snapshot = async () => ({ docs: (await readdir(join(dir, 'docs'))).sort(), index: await readFile(join(dir, 'docs', 'index.jsonl'), 'utf8') })
  const planAndApply = async () => {
    const { id } = await prunePlan(dir, { fetchImpl, pauseMs: 0, log: () => {}, now })
    return pruneApply(dir, id!, { log: () => {}, now })
  }

  it('a dry run names what goes, ends with the table and the plan, and changes neither the store nor the index', async () => {
    const before = await snapshot()
    const lines: string[] = []
    const r = await prunePlan(dir, { fetchImpl, pauseMs: 0, log: (l) => lines.push(l), now })
    // Each host's file once, and only for hosts with an entry the title rules keep.
    expect(asked).toEqual(['https://vorarlberg.at/robots.txt', 'https://www.ktn.gv.at/robots.txt', 'https://service.salzburg.gv.at/robots.txt'])
    const id = planIdOf([planEntry(KTN_LETTER, 'letter'), planEntry(VBG_DOC, 'robots'), planEntry(KTN_DOC, 'robots'), planEntry(KTN_SHARED, 'robots')])
    expect(r).toEqual({ id, entries: 4, files: 3, bytes: 405, shared: 1 })
    expect(lines.filter((l) => l.startsWith('would remove'))).toEqual([
      `would remove letter ktn ktn-v1615 „Anschreiben" ${KTN_LETTER.url} (${sha('e')}.pdf)`,
      `would remove robots vbg vbg-34682067 „Begutachtungsentwurf" ${VBG_DOC.url} (${sha('a')}.pdf)`,
      `would remove robots ktn ktn-1-2025-1 „Entwurf" ${KTN_DOC.url} (${sha('c')}.pdf)`,
      `would remove robots ktn ktn-1-2025-2 „Erläuterungen" ${KTN_SHARED.url} (file kept: another URL stores the same content)`,
    ])
    expect(lines).toContain('robots.txt of service.salzburg.gv.at: HTTP 403; the host is left alone for this run')
    expect(lines).toContain('prune: robots.txt of service.salzburg.gv.at not readable; its 1 stored documents stay')
    expect(lines.slice(-7)).toEqual([
      'prune: URLs by Land and reason',
      '  Land  letter  stellungnahme  unnamed  robots',
      '  ktn        1              0        0       2',
      '  vbg        0              0        0       1',
      '  all        1              0        0       3',
      'prune: 4 URLs, 3 files to delete (405 bytes), 1 file kept for a URL that stays; dry run, store and index unchanged',
      `prune: plan ${id} written; read the list above, then remove exactly this with --prune --apply ${id}`,
    ])
    expect(await snapshot()).toEqual(before)
  })

  it('--apply removes them with reason robots, keeps a shared file, leaves a blocked host and a malformed address alone, and the next dry run finds nothing more', async () => {
    await planAndApply()
    expect((await readdir(join(dir, 'docs'))).sort()).toEqual([`${sha('b')}.pdf`, `${sha('d')}.pdf`, `${sha('f')}.pdf`, 'index.jsonl'])
    const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
    expect([VBG_DOC, KTN_DOC, KTN_SHARED].map((e) => known.get(e.url)?.removed)).toEqual(['robots', 'robots', 'robots'])
    expect(known.get(KTN_LETTER.url)?.removed).toBe('letter')
    for (const kept of [VBG_PAGE, SBG_DOC, NOT_HTTPS]) expect(known.get(kept.url), kept.url).toMatchObject({ sha256: kept.sha256 })
    const before = await snapshot()
    expect(await prunePlan(dir, { fetchImpl, pauseMs: 0, log: () => {}, now })).toEqual({ id: null, entries: 0, files: 0, bytes: 0, shared: 0 })
    expect(await snapshot()).toEqual(before)
  })

  it('the removal applies the plan that was read: a robots.txt that answers otherwise after the dry run removes nothing (05.12.2026)', async () => {
    // The host's file answers 503 in the dry run, which excludes nothing, and `Disallow: /` to every later request.
    let ktnAsked = 0
    const late: string[] = []
    const flaky = (async (input: string | URL | Request) => {
      const url = String(input)
      if (url === 'https://www.ktn.gv.at/robots.txt' && ktnAsked++ === 0) return new Response('', { status: 503 })
      if (url === 'https://www.ktn.gv.at/robots.txt') {
        late.push(url)
        return new Response('User-agent: *\nDisallow: /\n')
      }
      return fetchImpl(input)
    }) as typeof fetch
    const lines: string[] = []
    const { id } = await prunePlan(dir, { fetchImpl: flaky, pauseMs: 0, log: (l) => lines.push(l), now })
    expect(lines).toContain('prune: robots.txt of www.ktn.gv.at states nothing; its 2 stored documents stay')
    // The apply gets no network: not as an option, and the global one fails the test if it is asked.
    const globalFetch = vi.fn(async () => { throw new Error('the apply asked the network') })
    vi.stubGlobal('fetch', globalFetch)
    await pruneApply(dir, id!, { log: () => {}, now })
    expect(late).toEqual([])
    expect(globalFetch).not.toHaveBeenCalled()
    expect(existsSync(join(dir, 'docs', `${sha('c')}.pdf`))).toBe(true)
    const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
    for (const stays of [KTN_DOC, KTN_SHARED]) expect(known.get(stays.url), stays.url).toMatchObject({ sha256: stays.sha256 })
    expect(known.get(VBG_DOC.url)?.removed).toBe('robots')
    expect(known.get(KTN_LETTER.url)?.removed).toBe('letter')
  })

  it('records a removal with what the index says at the removal: a newer line with the same content, another draft and title', async () => {
    const { id } = await prunePlan(dir, { fetchImpl, pauseMs: 0, log: () => {}, now })
    const NEWER = { ...VBG_DOC, draft: 'vbg-34700000', title: 'Begutachtungsentwurf, Fassung 2' }
    await writeFile(join(dir, 'docs', 'index.jsonl'), line(NEWER), { flag: 'a' })
    const lines: string[] = []
    await pruneApply(dir, id!, { log: (l) => lines.push(l), now })
    expect(lines).toContain(`removed robots vbg vbg-34700000 „Begutachtungsentwurf, Fassung 2" ${VBG_DOC.url} (${sha('a')}.pdf)`)
    expect((await readIndex(join(dir, 'docs', 'index.jsonl'))).get(VBG_DOC.url)).toEqual({ url: VBG_DOC.url, land: 'vbg', draft: 'vbg-34700000', title: 'Begutachtungsentwurf, Fassung 2', removed: 'robots', removedAt: now() })
  })

  it('the daily run then leaves such a URL alone until the Land lifts the rule: nothing fetched, no index line', async () => {
    await planAndApply()
    const before = await snapshot()
    const list = { sources: [{ land: 'vbg', state: 'ok' }, { land: 'ktn', state: 'ok' }], items: [
      { land: 'vbg', id: VBG_DOC.draft, url: 'https://vorarlberg.at/-/v', documents: [{ title: VBG_DOC.title, url: VBG_DOC.url }] },
      { land: 'ktn', id: KTN_DOC.draft, url: 'https://www.ktn.gv.at/k', documents: [{ title: KTN_DOC.title, url: KTN_DOC.url }] },
    ] }
    const daily = (async (input: string | URL | Request) => {
      const url = String(input)
      if (url.endsWith('/api/laender?status=all')) return new Response(JSON.stringify(list))
      return fetchImpl(input)
    }) as typeof fetch
    asked = []
    const lines: string[] = []
    await main({ dir, app: 'http://app.test', fetchImpl: daily, pauseMs: 0, log: (l) => lines.push(l) })
    expect(asked).toEqual(['https://vorarlberg.at/robots.txt', 'https://www.ktn.gv.at/robots.txt'])
    expect(lines.at(-1)).toMatch(/, 2 excluded by robots\.txt \(vorarlberg\.at 1, www\.ktn\.gv\.at 1\); stored 0, gone 0, failed 0/)
    expect((await snapshot()).index).toBe(before.index)
    expect((await readdir(join(dir, 'docs'))).filter((f) => f !== 'index.jsonl' && f !== 'lists').sort()).toEqual(before.docs.filter((f) => f !== 'index.jsonl'))
  })
})

describe('the command line (`parseArgs`)', () => {
  it('reads the daily run, the dry run and the removal with its plan id', () => {
    expect(parseArgs([])).toEqual({ job: 'daily' })
    expect(parseArgs(['--prune'])).toEqual({ job: 'prune' })
    expect(parseArgs(['--prune', '--apply', 'abc123def456'])).toEqual({ job: 'apply', id: 'abc123def456' })
    expect(parseArgs(['--prune', '--apply=abc123def456'])).toEqual({ job: 'apply', id: 'abc123def456' })
  })

  it('takes everything else as a usage error', () => {
    for (const args of [['--apply', 'x'], ['--prune', '--apply'], ['--prune', '--apply='], ['--prune', '--apply', '--prune'], ['--prune-letters'], ['--prune', '--force'], ['--prune', '--prune'], ['x']]) {
      const r = parseArgs(args)
      expect(r, args.join(' ')).toEqual({ job: 'usage', message: `usage: laender-archive.mjs [--prune [--apply <plan id>]]; not understood: ${args.join(' ')}` })
    }
  })
})

describe('withheldReason — mails and files without a name (05.12.2026)', () => {
  const t = { land: 't', id: 't-vb2f330430a0a805aec901b31470ce9aa' }
  const reason = (title: string) => withheldReason({ title, url: 'https://dokumente.tirol.gv.at/get/x' }, t)

  it('takes a reply or forwarded mail as a letter, by the mark at its start', () => {
    for (const title of ['AW: LW-LR-13/6/12-2026 - Verordnung der Landesregierung …; Begutachtungsverfahren', 'WG: Entwurf', 'RE: Begutachtung', 'FW: x', 'Fwd: x', 'Antwort: x', 'aw : x']) expect(reason(title), title).toBe('letter')
    for (const title of ['AWG-Novelle 2026', 'WG-Sanierungsverordnung', 'Fwd-Test', 'Reform der Bauordnung']) expect(reason(title), title).toBeNull()
  })

  it('leaves out a file without a name: empty, or the readers\' placeholder „Dokument"', () => {
    for (const title of ['', '  ', 'Dokument', 'dokument']) expect(reason(title), JSON.stringify(title)).toBe('unnamed')
    for (const title of ['Dokumentation der Ergebnisse', 'Dokument 3', 'Entwurf']) expect(reason(title), title).toBeNull()
  })

  it('counts them in the daily run\'s line', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'bm-laender-unnamed-'))
    try {
      const list = {
        sources: [{ land: 't', state: 'ok' }],
        items: [{ land: 't', id: t.id, url: 'https://www.data.gv.at/katalog/datasets/b2f3', documents: [
          { title: 'Dokument', url: 'https://dokumente.tirol.gv.at/get/1' },
          { title: 'AW: Begutachtungsverfahren', url: 'https://dokumente.tirol.gv.at/get/2' },
          { title: 'Entwurf Verordnung der Landesregierung', url: 'https://dokumente.tirol.gv.at/get/3' },
        ] }],
      }
      const asked: string[] = []
      const fetchImpl = (async (input: string | URL | Request) => {
        const url = String(input)
        asked.push(url)
        if (url.endsWith('/api/laender?status=all')) return new Response(JSON.stringify(list))
        if (url.endsWith('/robots.txt')) return new Response('', { status: 404 })
        return new Response('pdf', { headers: { 'content-type': 'application/pdf' } })
      }) as typeof fetch
      const lines: string[] = []
      await main({ dir, app: 'http://app.test', fetchImpl, pauseMs: 0, log: (l) => lines.push(l) })
      expect(asked.filter((u) => u.includes('/get/'))).toEqual(['https://dokumente.tirol.gv.at/get/3'])
      expect(lines.at(-1)).toBe('documents: 3 named, 1 new, 0 by postback only (not fetched), 0 not an https URL, 2 letters, Stellungnahmen or unnamed files (not fetched), ' +
        '0 excluded by robots.txt; stored 1, gone 0, failed 0, left for tomorrow 0')

      // Stored before the rule and not yet pruned: the line says the store still holds it.
      await writeFile(join(dir, 'docs', 'index.jsonl'), JSON.stringify({ url: 'https://dokumente.tirol.gv.at/get/1', land: 't', draft: t.id, title: 'Dokument', sha256: 'e'.repeat(64) }) + '\n', { flag: 'a' })
      lines.length = 0
      await main({ dir, app: 'http://app.test', fetchImpl, pauseMs: 0, log: (l) => lines.push(l) })
      expect(lines.at(-1)).toBe('documents: 3 named, 0 new, 0 by postback only (not fetched), 0 not an https URL, 2 letters, Stellungnahmen or unnamed files ' +
        '(not fetched; 1 of them still in the store from before the rule, which the prune removes: --prune, then --prune --apply <id> with the id it names), ' +
        '0 excluded by robots.txt; stored 0, gone 0, failed 0, left for tomorrow 0')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('robots.txt — the job fetches nothing a host excludes (05.12.2026)', () => {
  const robots = (name: string) => readFileSync(new URL(`./fixtures/robots/${name}`, import.meta.url), 'utf8')
  const ours = (text: string) => parseRobots(text, PRODUCT_TOKENS)
  const allows = (text: string, path: string) => robotsAllows(ours(text), path)

  it('names us by the User-Agent\'s product token', () => {
    expect(PRODUCT_TOKEN).toBe('gesetzgebungsmonitor')
  })

  it('still obeys a rule written against the name it had until December 2026', () => {
    const both = 'User-agent: *\nDisallow:\n\nUser-agent: Begutachtungs-Monitor\nDisallow: /alt\n\nUser-agent: gesetzgebungsmonitor\nDisallow: /neu\n'
    expect([allows(both, '/x'), allows(both, '/alt/a'), allows(both, '/neu/a')]).toEqual([true, false, false])
  })

  describe('Vorarlberg\'s file, read 05.12.2026', () => {
    const vbg = robots('vorarlberg-2026-12-05.txt')
    it('excludes its drafts\' documents and allows the page of running Begutachtungen', () => {
      expect(allows(vbg, '/documents/302033/34682067/x.pdf')).toBe(false)
      expect(allows(vbg, '/-/aktuelle-begutachtungsverfahren')).toBe(true)
    })
    it('anchors with „$": the portal page itself, not what lies below it', () => {
      expect(allows(vbg, '/veroeffentlichungsportal-land')).toBe(true)
      expect(allows(vbg, '/veroeffentlichungsportal-land/x')).toBe(false)
    })
    it('reads only the `*` group for us: not crawlervorarlberg\'s, not SBIntuitionsBot\'s', () => {
      // crawlervorarlberg may read /documents/ (its group has no such rule); we may not.
      expect(robotsAllows(parseRobots(vbg, ['crawlervorarlberg']), '/documents/1/2/x.pdf')).toBe(true)
      expect(allows(vbg, '/crawler-artikel-land')).toBe(false)
      expect(robotsAllows(parseRobots(vbg, ['SBIntuitionsBot']), '/-/aktuelle-begutachtungsverfahren')).toBe(false)
      expect(allows(vbg, '/')).toBe(true)
    })
  })

  it('the shape that excludes everything (written for the test): everything for us, nothing for the named search engine', () => {
    const all = robots('shape-disallow-all.txt')
    expect(all.split('\n')[0]).toMatch(/^# Written for tests/)
    for (const path of ['/', '/DE/repos/files/x.pdf', '/robots']) expect(allows(all, path), path).toBe(false)
    expect(robotsAllows(parseRobots(all, ['Googlebot']), '/DE/repos/files/x.pdf')).toBe(true)
  })

  it('reads the edge cases as RFC 9309 does', () => {
    expect(ours('')).toEqual([])
    expect(allows('', '/x')).toBe(true)
    expect(allows('# nothing but\n# comments\n', '/x')).toBe(true)
    expect(allows('User-agent: *\nDisallow:\n', '/x')).toBe(true)
    // A group naming us wins over `*`, matched case-insensitively, and two such groups are one.
    const named = 'User-agent: *\nDisallow: /\n\nUser-agent: Begutachtungs-Monitor\nDisallow: /privat\n\nUser-agent: begutachtungs-monitor\nDisallow: /intern\n'
    expect([allows(named, '/x'), allows(named, '/privat/a'), allows(named, '/intern')]).toEqual([true, false, false])
    // Consecutive User-agent lines share a group.
    expect(allows('User-agent: other\nUser-agent: begutachtungs-monitor\nDisallow: /a\n', '/a')).toBe(false)
    // The longest match decides; a tie goes to Allow.
    expect(allows('User-agent: *\nDisallow: /docs/\nAllow: /docs/public/\n', '/docs/public/x.pdf')).toBe(true)
    expect(allows('User-agent: *\nDisallow: /docs/\nAllow: /docs/public/\n', '/docs/x.pdf')).toBe(false)
    expect(allows('User-agent: *\nDisallow: /a\nAllow: /a\n', '/a')).toBe(true)
    // „*" anywhere, and the query belongs to the path.
    expect(allows('User-agent: *\nDisallow: /*/files/*.pdf\n', '/DE/repos/files/x.pdf')).toBe(false)
    expect(allows('User-agent: *\nDisallow: /*/files/*.pdf\n', '/DE/repos/files/x.docx')).toBe(true)
    expect(allows('User-agent: *\nDisallow: /get?id=\n', '/get?id=7')).toBe(false)
    expect(allows('User-agent: *\nDisallow: /*?\n', '/get')).toBe(true)
    // Case-sensitive paths.
    expect(allows('User-agent: *\nDisallow: /Documents/\n', '/documents/x')).toBe(true)
    // A byte-order mark, CRLF line ends, Crawl-delay, Sitemap, garbage.
    expect(allows('\uFEFFUser-agent: *\r\nCrawl-delay: 1\r\nSitemap: https://x/s.xml\r\nnonsense\r\nDisallow: /documents/\r\n', '/documents/x')).toBe(false)
    // A rule before any group belongs to none.
    expect(allows('Disallow: /\nUser-agent: other\nDisallow: /\n', '/x')).toBe(true)
  })

  it('reads „$" as the end only at the pattern\'s end, and every other sign as itself', () => {
    expect(allows('User-agent: *\nDisallow: /a$b\n', '/a$b/c')).toBe(false)
    expect(allows('User-agent: *\nDisallow: /a$b\n', '/ab')).toBe(true)
    expect(allows('User-agent: *\nDisallow: /a.b(c)+[d]\n', '/a.b(c)+[d]')).toBe(false)
    expect(allows('User-agent: *\nDisallow: /a.b\n', '/axb')).toBe(true)
    expect(allows('User-agent: *\nDisallow: /**x*$\n', '/yx')).toBe(false)
    expect(allows('User-agent: *\nDisallow: /a*b$\n', '/ab/c')).toBe(true)
  })

  it('matches a pattern of many wildcards against a long path at once: no backtracking on a third party\'s file', () => {
    const rules = parseRobots(`User-agent: *\nDisallow: /${'a*'.repeat(10)}b\n`, PRODUCT_TOKENS)
    const path = `/${'a'.repeat(2000)}`
    const started = performance.now()
    expect(robotsAllows(rules, path)).toBe(true)
    expect(performance.now() - started).toBeLessThan(200)
  })

  it('compares the percent-encoding: an encoded unreserved character is the character, non-ASCII is its UTF-8 octets', () => {
    expect(allows('User-agent: *\nDisallow: /*.pdf$\n', '/DE/repos/files/Begutachtung%2epdf')).toBe(false)
    expect(allows('User-agent: *\nDisallow: /Verordnungsentwürfe/\n', '/Verordnungsentw%c3%bcrfe/x.pdf')).toBe(false)
    expect(allows('User-agent: *\nDisallow: /a%2Fb\n', '/a/b')).toBe(true)
  })

  it('applies the rules per host and counts what they exclude', () => {
    const wanted = [
      { url: 'https://vorarlberg.at/documents/302033/34682067/x.pdf', host: 'vorarlberg.at' },
      { url: 'https://www.ktn.gv.at/DE/repos/files/a%2epdf', host: 'www.ktn.gv.at' },
      { url: 'https://www.wien.gv.at/recht/a.pdf', host: 'www.wien.gv.at' },
    ]
    const rules = new Map([['vorarlberg.at', ours(robots('vorarlberg-2026-12-05.txt'))], ['www.ktn.gv.at', ours(robots('shape-disallow-all.txt'))]])
    const r = applyRobots(wanted, rules)
    expect(r.allowed.map((d) => d.host)).toEqual(['www.wien.gv.at'])
    expect([...r.excluded]).toEqual([['vorarlberg.at', 1], ['www.ktn.gv.at', 1]])
  })

  describe('the daily run, against a stand-in network', () => {
    const pdf = (body: string) => new Response(body, { status: 200, headers: { 'content-type': 'application/pdf' } })
    const LIST = {
      sources: [{ land: 'ktn', state: 'ok' }, { land: 'vbg', state: 'ok' }, { land: 'w', state: 'ok' }, { land: 'sbg', state: 'ok' }],
      items: [
        { land: 'ktn', id: 'ktn-1-2025-1', url: 'https://www.ktn.gv.at/g.pdf', documents: [{ title: 'Entwurf', url: 'https://www.ktn.gv.at/DE/repos/files/g%2epdf' }] },
        { land: 'vbg', id: 'vbg-34682067', url: 'https://vorarlberg.at/-/x', documents: [{ title: 'Begutachtungsentwurf', url: 'https://vorarlberg.at/documents/302033/34682067/e.pdf' }] },
        { land: 'w', id: 'w-2026001', url: 'https://www.wien.gv.at/e.pdf', documents: [{ title: 'Entwurf', url: 'https://www.wien.gv.at/e.pdf' }] },
        { land: 'sbg', id: 'sbg-1', url: 'https://service.salzburg.gv.at/pub/get/1', documents: [{ title: 'Entwurf', url: 'https://service.salzburg.gv.at/pub/get/1' }] },
      ],
    }
    let dir = ''
    beforeEach(async () => {
      dir = await mkdtemp(join(tmpdir(), 'bm-laender-robots-'))
    })
    afterEach(async () => {
      await rm(dir, { recursive: true, force: true })
    })

    async function run(answers: Record<string, () => Response>, list: object = LIST) {
      const asked: string[] = []
      const fetchImpl = (async (input: string | URL | Request) => {
        const url = String(input)
        asked.push(url)
        if (url.endsWith('/api/laender?status=all')) return new Response(JSON.stringify(list))
        const answer = answers[url]
        if (!answer) throw new Error(`not in the stand-in: ${url}`)
        return answer()
      }) as typeof fetch
      const lines: string[] = []
      await main({ dir, app: 'http://app.test', fetchImpl, pauseMs: 0, log: (l) => lines.push(l) })
      const index = await readFile(join(dir, 'docs', 'index.jsonl'), 'utf8').catch(() => '')
      return { asked, lines, index: index.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) }
    }

    it('fetches nothing robots.txt excludes, writes no index line for it, and counts it', async () => {
      const { asked, lines, index } = await run({
        'https://www.ktn.gv.at/robots.txt': () => new Response(robots('shape-disallow-all.txt')),
        'https://vorarlberg.at/robots.txt': () => new Response(robots('vorarlberg-2026-12-05.txt')),
        'https://www.wien.gv.at/robots.txt': () => new Response('Not found', { status: 404 }),
        'https://service.salzburg.gv.at/robots.txt': () => new Response('', { status: 503 }),
        'https://www.wien.gv.at/e.pdf': () => pdf('wien'),
        'https://service.salzburg.gv.at/pub/get/1': () => pdf('salzburg'),
      })
      expect(asked.filter((u) => !u.endsWith('robots.txt') && !u.includes('app.test'))).toEqual(['https://www.wien.gv.at/e.pdf', 'https://service.salzburg.gv.at/pub/get/1'])
      expect(index.map((e) => e.url)).toEqual(['https://www.wien.gv.at/e.pdf', 'https://service.salzburg.gv.at/pub/get/1'])
      expect(lines).toContain('robots.txt of service.salzburg.gv.at: HTTP 503; it states nothing, so nothing is excluded')
      expect(lines).toContain('robots.txt of www.ktn.gv.at excludes 1 new documents; not fetched, asked again tomorrow')
      expect(lines.at(-1)).toBe('documents: 4 named, 4 new, 0 by postback only (not fetched), 0 not an https URL, 0 letters, Stellungnahmen or unnamed files (not fetched), ' +
        '2 excluded by robots.txt (www.ktn.gv.at 1, vorarlberg.at 1); stored 2, gone 0, failed 0, left for tomorrow 0')
    })

    it('leaves a host whose robots.txt answers 403 alone for the run, and prints the count without hosts when nothing is excluded', async () => {
      const { asked, lines, index } = await run({
        'https://www.ktn.gv.at/robots.txt': () => new Response('', { status: 403 }),
        'https://vorarlberg.at/robots.txt': () => new Response('', { status: 429 }),
        'https://www.wien.gv.at/robots.txt': () => new Response('User-agent: *\nDisallow:\n'),
        'https://service.salzburg.gv.at/robots.txt': () => { throw new Error('connect ETIMEDOUT') },
        'https://www.wien.gv.at/e.pdf': () => pdf('wien'),
        'https://service.salzburg.gv.at/pub/get/1': () => pdf('salzburg'),
      })
      expect(asked.some((u) => u.startsWith('https://www.ktn.gv.at/DE') || u.startsWith('https://vorarlberg.at/documents'))).toBe(false)
      expect(index).toHaveLength(2)
      expect(lines).toContain('robots.txt of www.ktn.gv.at: HTTP 403; the host is left alone for this run')
      expect(lines).toContain('robots.txt of service.salzburg.gv.at: connect ETIMEDOUT; it states nothing, so nothing is excluded')
      expect(lines.at(-1)).toBe('documents: 4 named, 4 new, 0 by postback only (not fetched), 0 not an https URL, 0 letters, Stellungnahmen or unnamed files (not fetched), ' +
        '0 excluded by robots.txt; stored 2, gone 0, failed 0, left for tomorrow 2 (blocked: www.ktn.gv.at, vorarlberg.at)')
    })

    it('asks robots.txt again tomorrow for what it excluded today: nothing about it is in the index', async () => {
      const answers = {
        'https://www.ktn.gv.at/robots.txt': () => new Response(robots('shape-disallow-all.txt')),
        'https://vorarlberg.at/robots.txt': () => new Response(robots('vorarlberg-2026-12-05.txt')),
        'https://www.wien.gv.at/robots.txt': () => new Response('', { status: 404 }),
        'https://service.salzburg.gv.at/robots.txt': () => new Response('', { status: 404 }),
        'https://www.wien.gv.at/e.pdf': () => pdf('wien'),
        'https://service.salzburg.gv.at/pub/get/1': () => pdf('salzburg'),
      }
      await run(answers)
      const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
      expect(selectWanted(LIST.items, known).wanted.map((w) => w.host)).toEqual(['www.ktn.gv.at', 'vorarlberg.at'])
      // The Land lifts the rule: the document is fetched.
      const lifted = await run({ ...answers, 'https://www.ktn.gv.at/robots.txt': () => new Response(''), 'https://www.ktn.gv.at/DE/repos/files/g%2epdf': () => pdf('kärnten') })
      expect(lifted.index.map((e) => e.url)).toContain('https://www.ktn.gv.at/DE/repos/files/g%2epdf')
    })

    const never = (url: string) => () => { throw new Error(`the run asked ${url}`) }

    it('does not follow a redirect to an address robots.txt excludes', async () => {
      const target = 'https://vorarlberg.at/documents/x.pdf'
      const { asked, lines, index } = await run({
        'https://www.ktn.gv.at/robots.txt': () => new Response('', { status: 404 }),
        'https://vorarlberg.at/robots.txt': () => new Response(robots('vorarlberg-2026-12-05.txt')),
        'https://www.wien.gv.at/robots.txt': () => new Response('', { status: 404 }),
        'https://service.salzburg.gv.at/robots.txt': () => new Response('', { status: 404 }),
        'https://www.ktn.gv.at/DE/repos/files/g%2epdf': () => pdf('kärnten'),
        'https://www.wien.gv.at/e.pdf': () => new Response(null, { status: 302, headers: { location: target } }),
        [target]: never(target),
        'https://service.salzburg.gv.at/pub/get/1': () => pdf('salzburg'),
      })
      expect(asked).not.toContain(target)
      expect(index.map((e) => e.url)).toEqual(['https://www.ktn.gv.at/DE/repos/files/g%2epdf', 'https://service.salzburg.gv.at/pub/get/1'])
      expect(lines).toContain(`failed https://www.wien.gv.at/e.pdf: HTTP 0, redirect to ${target} not followed: excluded by robots.txt`)
      expect(lines.at(-1)).toBe('documents: 4 named, 4 new, 0 by postback only (not fetched), 0 not an https URL, 0 letters, Stellungnahmen or unnamed files (not fetched), ' +
        '1 excluded by robots.txt (vorarlberg.at 1); stored 2, gone 0, failed 1, left for tomorrow 0')
    })

    it('does not follow a redirect into a host blocked for the run', async () => {
      const target = 'https://www.ktn.gv.at/DE/repos/files/g%2epdf'
      const { asked, lines, index } = await run({
        'https://www.ktn.gv.at/robots.txt': () => new Response('', { status: 403 }),
        'https://vorarlberg.at/robots.txt': () => new Response('', { status: 404 }),
        'https://www.wien.gv.at/robots.txt': () => new Response('', { status: 404 }),
        'https://service.salzburg.gv.at/robots.txt': () => new Response('', { status: 404 }),
        'https://vorarlberg.at/documents/302033/34682067/e.pdf': () => pdf('vorarlberg'),
        'https://www.wien.gv.at/e.pdf': () => new Response(null, { status: 302, headers: { location: target } }),
        [target]: never(target),
        'https://service.salzburg.gv.at/pub/get/1': () => pdf('salzburg'),
      })
      expect(asked).not.toContain(target)
      expect(index.map((e) => e.url)).toEqual(['https://vorarlberg.at/documents/302033/34682067/e.pdf', 'https://service.salzburg.gv.at/pub/get/1'])
      expect(lines).toContain(`failed https://www.wien.gv.at/e.pdf: HTTP 0, redirect to ${target} not followed: host blocked for this run`)
    })

    it('leaves the host that answered 403 after a redirect alone, not the host the address named', async () => {
      const list = { sources: [{ land: 'ktn', state: 'ok' }, { land: 'vbg', state: 'ok' }], items: [
        { land: 'ktn', id: 'ktn-1', url: 'https://www.ktn.gv.at/1', documents: [{ title: 'Entwurf', url: 'https://www.ktn.gv.at/a.pdf' }] },
        { land: 'vbg', id: 'vbg-1', url: 'https://vorarlberg.at/-/1', documents: [{ title: 'Entwurf', url: 'https://vorarlberg.at/-/b.pdf' }] },
        { land: 'ktn', id: 'ktn-2', url: 'https://www.ktn.gv.at/2', documents: [{ title: 'Entwurf', url: 'https://www.ktn.gv.at/c.pdf' }] },
      ] }
      const { asked, lines, index } = await run({
        'https://www.ktn.gv.at/robots.txt': () => new Response('', { status: 404 }),
        'https://vorarlberg.at/robots.txt': () => new Response('', { status: 404 }),
        'https://www.ktn.gv.at/a.pdf': () => new Response(null, { status: 302, headers: { location: 'https://vorarlberg.at/-/moved.pdf' } }),
        'https://vorarlberg.at/-/moved.pdf': () => new Response('', { status: 403 }),
        'https://vorarlberg.at/-/b.pdf': never('https://vorarlberg.at/-/b.pdf'),
        'https://www.ktn.gv.at/c.pdf': () => pdf('kärnten'),
      }, list)
      expect(asked).not.toContain('https://vorarlberg.at/-/b.pdf')
      expect(asked).toContain('https://www.ktn.gv.at/c.pdf')
      expect(index.map((e) => e.url)).toEqual(['https://www.ktn.gv.at/c.pdf'])
      expect(lines).toContain('failed https://www.ktn.gv.at/a.pdf: HTTP 403 from vorarlberg.at')
      expect(lines.at(-1)).toMatch(/; stored 1, gone 0, failed 1, left for tomorrow 1 \(blocked: vorarlberg\.at\)$/)
    })
  })

  it('follows a redirect of robots.txt to another host, over https, and applies what it finds to the host asked (RFC 9309 § 2.3.1.2)', async () => {
    const asked: string[] = []
    const fetchImpl = (async (input: string | URL | Request) => {
      asked.push(String(input))
      return String(input) === 'https://a.test/robots.txt'
        ? new Response(null, { status: 301, headers: { location: 'https://www.a.test/robots.txt' } })
        : new Response('User-agent: *\nDisallow: /\n')
    }) as typeof fetch
    const lines: string[] = []
    const r = await readRobotsOf(['a.test'], { fetchImpl, log: (l) => lines.push(l) })
    expect(asked).toEqual(['https://a.test/robots.txt', 'https://www.a.test/robots.txt'])
    expect([...r.rulesByHost.keys()]).toEqual(['a.test'])
    expect(robotsAllows(r.rulesByHost.get('a.test')!, '/anything.pdf')).toBe(false)
    expect(lines).toEqual([])
  })

  it('does not follow a redirect of robots.txt off https: nothing excluded, and the log says so', async () => {
    const asked: string[] = []
    const fetchImpl = (async (input: string | URL | Request) => {
      asked.push(String(input))
      return String(input) === 'https://a.test/robots.txt'
        ? new Response(null, { status: 301, headers: { location: 'http://a.test/robots.txt' } })
        : new Response('User-agent: *\nDisallow: /\n')
    }) as typeof fetch
    const lines: string[] = []
    const r = await readRobotsOf(['a.test'], { fetchImpl, log: (l) => lines.push(l) })
    expect(asked).toEqual(['https://a.test/robots.txt'])
    expect(r.rulesByHost.size).toBe(0)
    expect(lines).toEqual(['robots.txt of a.test: redirected off https, to http://a.test/robots.txt; it states nothing, so nothing is excluded'])
  })

  it('follows a redirect of robots.txt within the host', async () => {
    const within = (async (input: string | URL | Request) => String(input) === 'https://a.test/robots.txt'
      ? new Response(null, { status: 301, headers: { location: '/robots-de.txt' } })
      : new Response('User-agent: *\nDisallow: /x\n')) as typeof fetch
    expect((await readRobotsOf(['a.test'], { fetchImpl: within })).rulesByHost.get('a.test')).toEqual([{ allow: false, pattern: '/x' }])
  })
})

describe('the daily run leaves a marker of its own while it is at work (05.12.2026)', () => {
  const DOC = 'https://www.wien.gv.at/e.pdf'
  const LIST = { sources: [{ land: 'w', state: 'ok' }], items: [{ land: 'w', id: 'w-1', url: DOC, documents: [{ title: 'Entwurf', url: DOC }] }] }
  let root = ''
  let dir = ''
  const markerOf = (pid: number) => join(dir, `daily-run.${pid}.json`)
  const own = () => markerOf(process.pid)
  const markers = () => readdirSync(dir).filter((f) => f.startsWith('daily-run.')).sort()
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'bm-laender-marker-'))
    // A fresh box: the archive's directory does not exist yet.
    dir = join(root, 'laender')
  })
  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
  })

  /** The daily run against a stand-in app and network; `atList` and `atDocument` run inside those requests. */
  const run = ({ atList = () => {}, atDocument = () => {}, listStatus = 200, processExists }: { atList?: () => void; atDocument?: () => void; listStatus?: number; processExists?: (pid: number) => boolean } = {}) => {
    const lines: string[] = []
    const fetchImpl = (async (input: string | URL | Request) => {
      const url = String(input)
      if (url.endsWith('/api/laender?status=all')) {
        atList()
        return listStatus === 200 ? new Response(JSON.stringify(LIST)) : new Response('', { status: listStatus })
      }
      if (url.endsWith('/robots.txt')) return new Response('', { status: 404 })
      if (url === DOC) {
        atDocument()
        return new Response('wien', { headers: { 'content-type': 'application/pdf' } })
      }
      throw new Error(`not in the stand-in: ${url}`)
    }) as typeof fetch
    return { lines, done: main({ dir, app: 'http://app.test', fetchImpl, pauseMs: 0, log: (l) => lines.push(l), ...(processExists ? { processExists } : {}) }) }
  }

  it('holds its pid and start in a file named by its pid while the run is at work, and is removed when the run returns', async () => {
    const seen: { pid: number; startedAt: string }[] = []
    const before = Date.now()
    const { lines, done } = run({ atDocument: () => seen.push(JSON.parse(readFileSync(own(), 'utf8'))) })
    await done
    expect(seen).toHaveLength(1)
    expect(seen[0]!.pid).toBe(process.pid)
    expect(Date.parse(seen[0]!.startedAt)).toBeGreaterThanOrEqual(before - 1000)
    expect(Date.parse(seen[0]!.startedAt)).toBeLessThanOrEqual(Date.now())
    expect(markers()).toEqual([])
    expect(lines.at(-1)).toMatch(/; stored 1, gone 0, failed 0, left for tomorrow 0$/)
  })

  it('is there before the list is read, and is removed when the run throws', async () => {
    let atList: string[] = []
    const { done } = run({ atList: () => { atList = markers() }, listStatus: 500 })
    await expect(done).rejects.toThrow('/api/laender answered 500')
    expect(atList).toEqual([`daily-run.${process.pid}.json`])
    expect(markers()).toEqual([])
  })

  it('removes only its own file at the end: a second run\'s marker stays', async () => {
    const { done } = run({ atDocument: () => writeFileSync(markerOf(4243), JSON.stringify({ pid: 4243, startedAt: '2026-12-05T04:50:00.000Z' })), processExists: () => true })
    await done
    expect(markers()).toEqual(['daily-run.4243.json'])
  })

  it('removes, at its start, the markers of runs whose process is gone, leaves a live one, and goes on where one cannot be removed', async () => {
    await mkdir(dir, { recursive: true })
    for (const pid of [111, 222]) await writeFile(markerOf(pid), JSON.stringify({ pid, startedAt: '2026-12-04T04:45:00.000Z' }))
    // A dead pid's marker that cannot be removed: a directory with something in it.
    await mkdir(join(markerOf(333), 'x'), { recursive: true })
    let atList: string[] = []
    const { lines, done } = run({ atList: () => { atList = markers() }, processExists: (pid) => pid === 222 })
    await done
    expect(atList).toEqual(['daily-run.222.json', 'daily-run.333.json', `daily-run.${process.pid}.json`].sort())
    expect(markers()).toEqual(['daily-run.222.json', 'daily-run.333.json'])
    const named = lines.filter((l) => l.includes('daily-run.'))
    expect(named).toHaveLength(1)
    expect(named[0]!.startsWith(`daily run: leftover marker ${markerOf(333)} of pid 333 not removed (`)).toBe(true)
    expect(lines.at(-1)).toMatch(/; stored 1, gone 0, failed 0, left for tomorrow 0$/)
  })

  it('goes on when its marker cannot be written, and says so in one line', async () => {
    // A directory in the marker's place.
    await mkdir(join(own(), 'x'), { recursive: true })
    const { lines, done } = run()
    await done
    const named = lines.filter((l) => l.includes('daily-run.'))
    expect(named).toHaveLength(1)
    expect(named[0]!.startsWith(`daily run: marker ${own()} not written (`)).toBe(true)
    expect(named[0]!.endsWith('); the run goes on, but a removal started meanwhile cannot see it')).toBe(true)
    expect(lines.at(-1)).toMatch(/; stored 1, gone 0, failed 0, left for tomorrow 0$/)
    expect(existsSync(join(own(), 'x'))).toBe(true)
  })
})
