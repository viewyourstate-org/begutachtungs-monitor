/**
 * The Länder archive keeps no letters and no Stellungnahmen
 * (`deploy/bin/laender-archive.mjs`, 05.12.2026; docs/decisions/legal.md):
 * the rule against every letter title the readers and fixtures show, against
 * every other document title the recorded pages yield, and the prune of what
 * was stored before the rule, on a temporary directory.
 */
import { mkdtemp, readdir, readFile, rm, writeFile, mkdir } from 'node:fs/promises'
import { readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { LandConsultation, LandDocument } from '#shared/types'
import { MISFILED, PRODUCT_TOKEN, applyRobots, main, parseRobots, pruneLetters, readIndex, readRobotsOf, robotsAllows, selectWanted, withheldReason } from '../deploy/bin/laender-archive.mjs'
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
})

describe('pruneLetters — what was stored before the rule', () => {
  let dir = ''
  const sha = (c: string) => c.repeat(64)
  const line = (o: object) => JSON.stringify(o) + '\n'
  const LETTER_ONLY = { url: 'https://www.ktn.gv.at/brief.pdf', land: 'ktn', draft: 'ktn-v1615', title: 'Anschreiben', sha256: sha('a'), bytes: 1, contentType: 'application/pdf', fetchedAt: '2026-11-02T05:40:00Z' }
  const LETTER_SHARED = { url: 'https://dokumente.tirol.gv.at/get/brief', land: 't', draft: 't-vcecc', title: 'Begutachtungsschreiben extern', sha256: sha('b'), bytes: 1 }
  const KEPT_SHARED = { url: 'https://dokumente.tirol.gv.at/get/entwurf', land: 't', draft: 't-vcecc', title: 'Verordnungsentwurf', sha256: sha('b'), bytes: 1 }
  const KEPT = { url: 'https://www.ktn.gv.at/vo.pdf', land: 'ktn', draft: 'ktn-v1615', title: 'Verordnungsentwurf', sha256: sha('c'), bytes: 1 }
  const MISFILED_STORED = { url: MISFILED[0]!.url, land: 'sbg', draft: 'sbg-23088', title: 'Entwurf', sha256: sha('d'), bytes: 1 }
  const GONE = { url: 'https://www.ktn.gv.at/weg.pdf', land: 'ktn', draft: 'ktn-v1', title: 'Anschreiben', status: 404 }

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
    const r = await pruneLetters(dir, { log: (l) => lines.push(l) })
    expect(r).toEqual({ entries: 3, files: 2, shared: 1 })
    expect(lines).toHaveLength(4)
    expect(lines[0]).toBe(`would remove letter ktn ktn-v1615 „Anschreiben" https://www.ktn.gv.at/brief.pdf (${sha('a')}.pdf)`)
    expect(lines[1]).toMatch(/^would remove letter t t-vcecc „Begutachtungsschreiben extern" .* \(file kept: another URL stores the same content\)$/)
    expect(lines[2]).toMatch(/^would remove stellungnahme sbg sbg-23088 „Entwurf"/)
    expect(lines[3]).toBe('prune: 3 stored letters, Stellungnahmen or unnamed files, 2 files to delete, 1 kept for another URL; dry run, nothing changed (add --apply to remove)')
    expect(await snapshot()).toEqual(before)
  })

  it('--apply deletes a file no kept URL shares, keeps a shared one, and appends a line per URL', async () => {
    const before = await snapshot()
    await pruneLetters(dir, { apply: true, log: () => {}, now: () => '2026-12-05T10:00:00.000Z' })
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
    expect(await pruneLetters(dir, { apply: true, log: () => {} })).toEqual({ entries: 0, files: 0, shared: 0 })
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
    expect(await pruneLetters(dir, { apply: true, log: (l) => lines.push(l), now: () => '2026-12-05T10:00:00.000Z' })).toEqual({ entries: 5, files: 4, shared: 1 })
    expect(lines.slice(3, 5)).toEqual([
      `removed unnamed t t-v9cd5 „Dokument" https://dokumente.tirol.gv.at/get/u (${sha('e')}.pdf)`,
      `removed letter t t-vb2f3 „AW: LW-LR-13/6/12-2026 - Verordnung …; Begutachtungsverfahren" https://dokumente.tirol.gv.at/get/m (${sha('f')}.pdf)`,
    ])
    expect(lines.at(-1)).toBe('prune: 5 stored letters, Stellungnahmen or unnamed files, 4 files deleted, 1 kept for another URL')
    expect((await readdir(join(dir, 'docs'))).sort()).toEqual([`${sha('b')}.pdf`, `${sha('c')}.pdf`, 'index.jsonl'])
    const known = await readIndex(join(dir, 'docs', 'index.jsonl'))
    expect([known.get(UNNAMED.url)?.removed, known.get(MAIL.url)?.removed]).toEqual(['unnamed', 'letter'])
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
      expect(lines.at(-1)).toBe('documents: 3 named, 1 new, 0 by postback only (not fetched), 0 not an https URL, 2 letters, Stellungnahmen or unnamed files (not stored), ' +
        '0 excluded by robots.txt; stored 1, gone 0, failed 0, left for tomorrow 0')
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

    async function run(answers: Record<string, () => Response>) {
      const asked: string[] = []
      const fetchImpl = (async (input: string | URL | Request) => {
        const url = String(input)
        asked.push(url)
        if (url.endsWith('/api/laender?status=all')) return new Response(JSON.stringify(LIST))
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
      expect(lines.at(-1)).toBe('documents: 4 named, 4 new, 0 by postback only (not fetched), 0 not an https URL, 0 letters, Stellungnahmen or unnamed files (not stored), ' +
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
      expect(lines.at(-1)).toBe('documents: 4 named, 4 new, 0 by postback only (not fetched), 0 not an https URL, 0 letters, Stellungnahmen or unnamed files (not stored), ' +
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
  })

  it('follows a redirect of robots.txt only within the host', async () => {
    const fetchImpl = (async (input: string | URL | Request) => String(input) === 'https://a.test/robots.txt'
      ? new Response(null, { status: 301, headers: { location: 'https://b.test/robots.txt' } })
      : new Response('User-agent: *\nDisallow: /\n')) as typeof fetch
    const lines: string[] = []
    const r = await readRobotsOf(['a.test'], { fetchImpl, log: (l) => lines.push(l) })
    expect(r.rulesByHost.size).toBe(0)
    expect(lines).toEqual(['robots.txt of a.test: redirected off the host, to https://b.test/robots.txt; it states nothing, so nothing is excluded'])
    const within = (async (input: string | URL | Request) => String(input) === 'https://a.test/robots.txt'
      ? new Response(null, { status: 301, headers: { location: '/robots-de.txt' } })
      : new Response('User-agent: *\nDisallow: /x\n')) as typeof fetch
    expect((await readRobotsOf(['a.test'], { fetchImpl: within })).rulesByHost.get('a.test')).toEqual([{ allow: false, pattern: '/x' }])
  })
})
