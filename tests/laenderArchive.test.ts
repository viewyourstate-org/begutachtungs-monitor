/**
 * The Länder archive keeps no letters and no Stellungnahmen
 * (`deploy/bin/laender-archive.mjs`, 05.12.2026; docs/decisions/legal.md):
 * the rule against every letter title the readers and fixtures show, against
 * every other document title the recorded pages yield, and the prune of what
 * was stored before the rules (titles and robots.txt), on a temporary
 * directory; robots.txt, for the daily run and the prune, against a stand-in
 * network.
 */
import { mkdtemp, readdir, readFile, rm, writeFile, mkdir } from 'node:fs/promises'
import { readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { LandConsultation, LandDocument } from '#shared/types'
import { MISFILED, PRODUCT_TOKEN, applyRobots, main, parseRobots, prune, readIndex, readRobotsOf, robotsAllows, selectWanted, withheldReason } from '../deploy/bin/laender-archive.mjs'
import { parseBgldPage } from '../server/utils/laender/burgenland'
import { parseKtnList, parseKtnVoDetail, parseKtnVorlagen } from '../server/utils/laender/kaernten'
import { noeDraftUrl, parseNoeDraftPage } from '../server/utils/laender/niederoesterreich'
import { parseOoeDetail, parseOoeVerordnungen } from '../server/utils/laender/oberoesterreich'
import { parseSalzburgList, parseSalzburgRegister, salzburgDrafts } from '../server/utils/laender/salzburg'
import { parseStmkDraftPage } from '../server/utils/laender/steiermark'
import { parseTirolRecord, tirolVoOf } from '../server/utils/laender/tirol'
import { parseVbgList } from '../server/utils/laender/vorarlberg'
import { parseWienList } from '../server/utils/laender/wien'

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
    ...parseOoeVerordnungen(fixture('ooe-verordnungen-2026-10-22.html')),
    ...['16121', '16124'].map((n) => asDraft('ooe', `ooe-2025-${n}`, parseOoeDetail(fixture(`ooe-detail-${n}-2026-10-22.html`))!.documents)),
    ...salzburgDrafts(parseSalzburgList(fixture('salzburg-gesetze-2026-10-22.html'), sbgList), 'gesetz'),
    ...salzburgDrafts(parseSalzburgList(fixture('salzburg-verordnungen-2026-10-22.html'), sbgList), 'verordnung'),
    ...salzburgDrafts(parseSalzburgRegister(fixture('salzburg-register-gesetze-2026-10-22.html'), sbgRegister), 'gesetz'),
    parseStmkDraftPage(fixture('steiermark-569af1a4-2026-10-30.html'), '569af1a4')!.draft,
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
        { title: { de: 'Stellungnahmen gesammelt' }, access_url: ['https://dokumente.tirol.gv.at/get/ccc'] },
      ],
    })!
    expect(vo.draft.documents.map((d) => [d.title, withheldReason(d, vo.draft)])).toEqual([
      ['Begutachtungsschreiben extern', 'letter'],
      ['Verordnungsentwurf', null],
    ])
    // The reader keeps such a file among the statements since 05.12.2026; the archive would hold it back all the same.
    expect(vo.statements.map((s) => s.url)).toEqual(['https://dokumente.tirol.gv.at/get/ccc'])
    expect(withheldReason({ title: 'Stellungnahmen gesammelt', url: 'https://dokumente.tirol.gv.at/get/ccc' }, vo.draft)).toBe('stellungnahme')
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
    { land: 'stmk', id: 'stmk-1', url: 'https://www.landtag.steiermark.at/x', documents: [{ title: 'Entwurf', url: 'https://www.landtag.steiermark.at/x#dok=Entwurf' }] },
  ]

  it('counts them and wants the rest', () => {
    const r = selectWanted(items, new Map())
    expect(r.wanted.map((w) => w.url)).toEqual(['https://www.ktn.gv.at/vo.pdf'])
    expect([r.seen.size, r.withheld, r.postbackOnly, r.malformed]).toEqual([4, 2, 1, 0])
  })

  it('does not want a pruned URL again, whose last index line has no sha256', () => {
    const known = new Map([['https://www.ktn.gv.at/brief.pdf', { url: 'https://www.ktn.gv.at/brief.pdf', removed: 'letter' }]])
    expect(selectWanted(items, known).wanted.map((w) => w.url)).toEqual(['https://www.ktn.gv.at/vo.pdf'])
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
  // No host here has a robots.txt: these tests are about the title rules.
  const noRobots = (async () => new Response('', { status: 404 })) as typeof fetch
  const run = (options: Parameters<typeof prune>[1] = {}) => prune(dir, { fetchImpl: noRobots, pauseMs: 0, log: () => {}, ...options })
  const entryLines = (lines: string[]) => lines.filter((l) => /^(would remove|removed) /.test(l))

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

  it('a dry run lists every entry and changes nothing', async () => {
    const before = await snapshot()
    const lines: string[] = []
    const r = await run({ log: (l) => lines.push(l) })
    expect(r).toEqual({ entries: 3, files: 2, bytes: 2, shared: 1 })
    expect(entryLines(lines)).toEqual([
      `would remove letter ktn ktn-v1615 „Anschreiben" https://www.ktn.gv.at/brief.pdf (${sha('a')}.pdf)`,
      `would remove letter t t-vcecc „Begutachtungsschreiben extern" ${LETTER_SHARED.url} (file kept: another URL stores the same content)`,
      `would remove stellungnahme sbg sbg-23088 „Entwurf" ${MISFILED_STORED.url} (${sha('d')}.pdf)`,
    ])
    expect(lines.at(-1)).toBe('prune: 3 URLs, 2 files to delete (2 bytes), 1 file kept for a URL that stays; dry run, nothing changed (add --apply to remove)')
    expect(await snapshot()).toEqual(before)
  })

  it('--apply deletes a file no kept URL shares, keeps a shared one, and appends a line per URL', async () => {
    const before = await snapshot()
    await run({ apply: true, now: () => '2026-12-05T10:00:00.000Z' })
    const after = await snapshot()
    expect(after.docs).toEqual([`${sha('b')}.pdf`, `${sha('c')}.pdf`, 'index.jsonl'])
    expect(after.lists).toEqual(before.lists)
    expect(after.index.startsWith(before.index)).toBe(true)
    expect(after.index.slice(before.index.length).trim().split('\n').map((l) => JSON.parse(l))).toEqual([
      { url: LETTER_ONLY.url, land: 'ktn', draft: 'ktn-v1615', title: 'Anschreiben', removed: 'letter', removedAt: '2026-12-05T10:00:00.000Z' },
      { url: LETTER_SHARED.url, land: 't', draft: 't-vcecc', title: 'Begutachtungsschreiben extern', removed: 'letter', removedAt: '2026-12-05T10:00:00.000Z' },
      { url: MISFILED_STORED.url, land: 'sbg', draft: 'sbg-23088', title: 'Entwurf', removed: 'stellungnahme', removedAt: '2026-12-05T10:00:00.000Z' },
    ])
    // The history says what happened, and the next prune finds nothing left.
    const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
    expect(known.get(LETTER_ONLY.url)).toMatchObject({ removed: 'letter' })
    expect(known.get(KEPT_SHARED.url)).toMatchObject({ sha256: sha('b') })
    expect(await run({ apply: true })).toEqual({ entries: 0, files: 0, bytes: 0, shared: 0 })
    // And the daily run does not fetch them again.
    const items = [{ land: 'ktn', id: 'ktn-v1615', url: 'https://www.ktn.gv.at/v', documents: [{ title: 'Anschreiben', url: LETTER_ONLY.url }, { title: 'Verordnungsentwurf', url: KEPT.url }] }]
    expect(selectWanted(items, known).wanted).toEqual([])
  })

  it('removes a stored unnamed file and a stored mail too, each with its reason', async () => {
    const UNNAMED = { url: 'https://dokumente.tirol.gv.at/get/u', land: 't', draft: 't-v9cd5', title: 'Dokument', sha256: sha('e'), bytes: 1 }
    const MAIL = { url: 'https://dokumente.tirol.gv.at/get/m', land: 't', draft: 't-vb2f3', title: 'AW: LW-LR-13/6/12-2026 - Verordnung …; Begutachtungsverfahren', sha256: sha('f'), bytes: 1 }
    for (const c of ['e', 'f']) await writeFile(join(dir, 'docs', `${sha(c)}.pdf`), c)
    await writeFile(join(dir, 'docs', 'index.jsonl'), [UNNAMED, MAIL].map(line).join(''), { flag: 'a' })
    const lines: string[] = []
    expect(await run({ apply: true, log: (l) => lines.push(l), now: () => '2026-12-05T10:00:00.000Z' })).toEqual({ entries: 5, files: 4, bytes: 4, shared: 1 })
    expect(entryLines(lines).slice(3, 5)).toEqual([
      `removed unnamed t t-v9cd5 „Dokument" https://dokumente.tirol.gv.at/get/u (${sha('e')}.pdf)`,
      `removed letter t t-vb2f3 „AW: LW-LR-13/6/12-2026 - Verordnung …; Begutachtungsverfahren" https://dokumente.tirol.gv.at/get/m (${sha('f')}.pdf)`,
    ])
    expect(lines.at(-1)).toBe('prune: 5 URLs, 4 files deleted (4 bytes), 1 file kept for a URL that stays')
    expect((await readdir(join(dir, 'docs'))).sort()).toEqual([`${sha('b')}.pdf`, `${sha('c')}.pdf`, 'index.jsonl'])
    const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
    expect([known.get(UNNAMED.url)?.removed, known.get(MAIL.url)?.removed]).toEqual(['unnamed', 'letter'])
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

  beforeEach(async () => {
    asked = []
    dir = await mkdtemp(join(tmpdir(), 'bm-laender-prune-robots-'))
    await mkdir(join(dir, 'docs'))
    for (const c of ['a', 'b', 'c', 'd', 'e', 'f']) await writeFile(join(dir, 'docs', `${sha(c)}.pdf`), c)
    await writeFile(join(dir, 'docs', 'index.jsonl'), [VBG_DOC, VBG_PAGE, KTN_DOC, KTN_SHARED, SBG_DOC, KTN_LETTER, NOT_HTTPS].map(line).join(''))
  })
  afterEach(async () => {
    await rm(dir, { recursive: true, force: true })
  })
  const snapshot = async () => ({ docs: (await readdir(join(dir, 'docs'))).sort(), index: await readFile(join(dir, 'docs', 'index.jsonl'), 'utf8') })

  it('a dry run names what goes, ends with the table, and changes nothing', async () => {
    const before = await snapshot()
    const lines: string[] = []
    const r = await prune(dir, { fetchImpl, pauseMs: 0, log: (l) => lines.push(l) })
    // Each host's file once, and only for hosts with an entry the title rules keep.
    expect(asked).toEqual(['https://vorarlberg.at/robots.txt', 'https://www.ktn.gv.at/robots.txt', 'https://service.salzburg.gv.at/robots.txt'])
    expect(r).toEqual({ entries: 4, files: 3, bytes: 405, shared: 1 })
    expect(lines.filter((l) => l.startsWith('would remove'))).toEqual([
      `would remove letter ktn ktn-v1615 „Anschreiben" ${KTN_LETTER.url} (${sha('e')}.pdf)`,
      `would remove robots vbg vbg-34682067 „Begutachtungsentwurf" ${VBG_DOC.url} (${sha('a')}.pdf)`,
      `would remove robots ktn ktn-1-2025-1 „Entwurf" ${KTN_DOC.url} (${sha('c')}.pdf)`,
      `would remove robots ktn ktn-1-2025-2 „Erläuterungen" ${KTN_SHARED.url} (file kept: another URL stores the same content)`,
    ])
    expect(lines).toContain('robots.txt of service.salzburg.gv.at: HTTP 403; the host is left alone for this run')
    expect(lines).toContain('prune: robots.txt of service.salzburg.gv.at not readable; its 1 stored documents stay')
    expect(lines.slice(-6)).toEqual([
      'prune: URLs by Land and reason',
      '  Land  letter  stellungnahme  unnamed  robots',
      '  ktn        1              0        0       2',
      '  vbg        0              0        0       1',
      '  all        1              0        0       3',
      'prune: 4 URLs, 3 files to delete (405 bytes), 1 file kept for a URL that stays; dry run, nothing changed (add --apply to remove)',
    ])
    expect(await snapshot()).toEqual(before)
  })

  it('--apply removes them with reason robots, keeps a shared file, leaves a blocked host and a malformed address alone, and finds nothing more the second time', async () => {
    await prune(dir, { apply: true, fetchImpl, pauseMs: 0, log: () => {}, now: () => '2026-12-05T10:00:00.000Z' })
    expect((await readdir(join(dir, 'docs'))).sort()).toEqual([`${sha('b')}.pdf`, `${sha('d')}.pdf`, `${sha('f')}.pdf`, 'index.jsonl'])
    const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
    expect([VBG_DOC, KTN_DOC, KTN_SHARED].map((e) => known.get(e.url)?.removed)).toEqual(['robots', 'robots', 'robots'])
    expect(known.get(KTN_LETTER.url)?.removed).toBe('letter')
    for (const kept of [VBG_PAGE, SBG_DOC, NOT_HTTPS]) expect(known.get(kept.url), kept.url).toMatchObject({ sha256: kept.sha256 })
    const before = await snapshot()
    expect(await prune(dir, { apply: true, fetchImpl, pauseMs: 0, log: () => {} })).toEqual({ entries: 0, files: 0, bytes: 0, shared: 0 })
    expect(await snapshot()).toEqual(before)
  })

  it('the daily run then leaves such a URL alone until the Land lifts the rule: nothing fetched, no index line', async () => {
    await prune(dir, { apply: true, fetchImpl, pauseMs: 0, log: () => {} })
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
        '(not fetched; 1 of them still in the store from before the rule, which --prune --apply removes), ' +
        '0 excluded by robots.txt; stored 0, gone 0, failed 0, left for tomorrow 0')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})

describe('robots.txt — the job fetches nothing a host excludes (05.12.2026)', () => {
  const robots = (name: string) => readFileSync(new URL(`./fixtures/robots/${name}`, import.meta.url), 'utf8')
  const ours = (text: string) => parseRobots(text, PRODUCT_TOKEN)
  const allows = (text: string, path: string) => robotsAllows(ours(text), path)

  it('names us by the User-Agent\'s product token', () => {
    expect(PRODUCT_TOKEN).toBe('begutachtungs-monitor')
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
      expect(robotsAllows(parseRobots(vbg, 'crawlervorarlberg'), '/documents/1/2/x.pdf')).toBe(true)
      expect(allows(vbg, '/crawler-artikel-land')).toBe(false)
      expect(robotsAllows(parseRobots(vbg, 'SBIntuitionsBot'), '/-/aktuelle-begutachtungsverfahren')).toBe(false)
      expect(allows(vbg, '/')).toBe(true)
    })
  })

  it('the shape that excludes everything (written for the test): everything for us, nothing for the named search engine', () => {
    const all = robots('shape-disallow-all.txt')
    expect(all.split('\n')[0]).toMatch(/^# Written for tests/)
    for (const path of ['/', '/DE/repos/files/x.pdf', '/robots']) expect(allows(all, path), path).toBe(false)
    expect(robotsAllows(parseRobots(all, 'Googlebot'), '/DE/repos/files/x.pdf')).toBe(true)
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
    const rules = parseRobots(`User-agent: *\nDisallow: /${'a*'.repeat(10)}b\n`, PRODUCT_TOKEN)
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
