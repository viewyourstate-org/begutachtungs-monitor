/**
 * The text a Landtag passed, „Plenarfassung" (12.12.2026): Tirol's „Gesetz
 * nach Beschlussfassung im Landtag am …" is read, and the Vorlage is held
 * against it instead of against the Kundmachung (`LAND_PLENUM_TEXT`,
 * `texts/stations.ts`). A scan of it is no text (`isOcrPage`), the
 * Landtag's certification is not law (`withoutCertification`), and Anlagen
 * filed apart are said, never dropped unsaid (`annexesUnread`).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import type { LandProcedureStep } from '../shared/types'
import { landTextCiteDe } from '../shared/utils/citations'
import { LAND_PLENUM_TEXT, landCommitteeSentenceDe, landTextSourcesDe, landtagPairOf } from '../shared/utils/laender'
import { LAW_STATION_LABEL } from '../shared/utils/lawStations'
import { LAND_STATION_AS_LAW, LAND_TEXT_IN, LAND_TEXT_LABEL, landComparisonAnchor } from '../shared/utils/landTextStations'
import { isOcrPage, pagesOfBytes, plenumSource, withoutCertification, type PagesReader } from '../server/utils/laender/texts/read'
import { parseTirolRecord, tirolDocumentUrl, tirolRecordUrl } from '../server/utils/laender/tirol'
import type { LandDraftRecord } from '../server/utils/laender/texts/stations'
import { landStations } from '../app/utils/spine'

// The Landesgesetzblatt's index is a cached Nitro function; no Kundmachung is read here.
vi.mock('../server/utils/laender/lgblIndex', () => ({ lgblXmlUrl: vi.fn() }))
const { comparisonsOf, textSources } = await import('../server/utils/laender/texts/stations')

const fixture = (name: string) => readFileSync(new URL(`./fixtures/laender/${name}`, import.meta.url), 'utf8')
/** 396/2026: a Vorlage the Landtag passed on 1 July 2026, its decided text listed, not yet kundgemacht. */
const MIT_BESCHLUSS = fixture('tirol-landtag-2026-396-2026-10-23.html')
const RECORD = tirolRecordUrl('2026', '396')
const DECIDED = 'Gesetz nach Beschlussfassung im Landtag am 1. Juli 2026'

/** A one-page PDF of text runs in Helvetica, each drawn in the render mode given (0 visible, 3 invisible). */
function pdfOf(runs: { text: string; mode?: number }[]): Uint8Array {
  const content = runs.map((r, i) => `BT /F1 10 Tf ${r.mode ?? 0} Tr 72 ${720 - 14 * i} Td (${r.text}) Tj ET`).join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((body, i) => {
    offsets.push(pdf.length)
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new TextEncoder().encode(pdf)
}

describe('a scan with its text recognition is no text (isOcrPage)', () => {
  // Tirol's 2025-5 and 2025-445: every glyph invisible, laid over the scanned image.
  it('reads a page of invisible text as a page without text, where asked', async () => {
    const scan = () => pdfOf([{ text: 'Der Wettuntemehmer hat', mode: 3 }, { text: 'LGB1. Nr. 27/2025', mode: 3 }])
    expect((await pagesOfBytes(scan(), { withoutOcr: true }))[0]!.trim()).toBe('')
    // Unasked, the page reads as before: the rule is the decided text's alone.
    expect(await pagesOfBytes(scan())).toEqual([expect.stringContaining('Wettuntemehmer')])
  })

  it('keeps a page with one visible glyph whole', async () => {
    const pages = await pagesOfBytes(pdfOf([{ text: 'sichtbar' }, { text: 'unsichtbar', mode: 3 }]), { withoutOcr: true })
    expect(pages[0]).toContain('sichtbar')
    expect(pages[0]).toContain('unsichtbar')
  })

  it('takes mode 7, invisible and added to the clip, as invisible too', async () => {
    expect((await pagesOfBytes(pdfOf([{ text: 'Clip', mode: 7 }]), { withoutOcr: true }))[0]!.trim()).toBe('')
  })

  // pdf.js lists a Form XObject's operators inline, between Begin and End, without a save and
  // restore of their own: a „3 Tr" inside the form must not make the page's text after it invisible.
  it('ends a render mode set inside a form with the form', () => {
    const OPS = { save: 10, restore: 11, setTextRenderingMode: 38, showText: 44, showSpacedText: 45, nextLineShowText: 46, nextLineSetSpacingShowText: 47, paintFormXObjectBegin: 74, paintFormXObjectEnd: 75 }
    const ops = (list: [number, unknown[]][]) => ({ fnArray: list.map(([fn]) => fn), argsArray: list.map(([, args]) => args) })
    const form: [number, unknown[]][] = [[OPS.paintFormXObjectBegin, []], [OPS.setTextRenderingMode, [3]], [OPS.showText, []], [OPS.paintFormXObjectEnd, []]]
    expect(isOcrPage(ops([...form, [OPS.showText, []]]), OPS)).toBe(false)
    // The form alone, all invisible: a scan's page.
    expect(isOcrPage(ops(form), OPS)).toBe(true)
    // And a mode set outside a form still holds after it.
    expect(isOcrPage(ops([[OPS.setTextRenderingMode, [3]], ...form, [OPS.showText, []]]), OPS)).toBe(true)
  })
})

describe('the Landtag\'s certification is not law text (withoutCertification)', () => {
  // 2026-135 § 88, 2026-273 § 82, 2026-563 § 80, 2026-567 § 9 read as changed for this sentence alone.
  it('cuts the sentence and the rest of its page, the signatures\' place', () => {
    const pages = ['§ 1\nText.\n', '§ 2\nDieses Gesetz tritt mit 1. Juli 2026 in Kraft.\nDas verfassungsmäßige Zustandekommen wird beurkundet.\nDie Landtagspräsidentin:      Der Landeshauptmann:\n']
    expect(withoutCertification(pages)).toEqual({ pages: ['§ 1\nText.\n', '§ 2\nDieses Gesetz tritt mit 1. Juli 2026 in Kraft.\n'], droppedPages: 0 })
  })

  // Measured 12.12.2026: no decided text has a page after the certification's. One that has
  // could carry law text (an Anlage); it is cut, and counted, so the page says pages were not read.
  it('counts every page with text after the certification\'s page as not read', () => {
    const pages = ['§ 1\nText.\nDas verfassungsmäßige Zustandekommen wird beurkundet.\n', 'Anlage 1\nTabelle\n', '  \n', 'Anlage 2\n']
    expect(withoutCertification(pages)).toEqual({ pages: ['§ 1\nText.\n'], droppedPages: 2 })
  })

  it('leaves a text without it, and the words inside a sentence, alone', () => {
    const pages = ['§ 1\nOb das verfassungsmäßige Zustandekommen wird beurkundet, prüft niemand.\n']
    expect(withoutCertification(pages)).toEqual({ pages, droppedPages: 0 })
    expect(withoutCertification(['§ 1\nText.\n'])).toEqual({ pages: ['§ 1\nText.\n'], droppedPages: 0 })
  })

  it('reads the decided text with the pages it cut said', async () => {
    const pagesOf: PagesReader = async () => ['§ 1\nText.\nDas verfassungsmäßige Zustandekommen wird beurkundet.\n', 'Anlage 1\n']
    const read = await plenumSource(tirolDocumentUrl(RECORD, DECIDED), 'Tiroler Landtag', pagesOf).read()
    expect(read.pages).toEqual(['§ 1\nText.\n'])
    expect(read.droppedPages).toBe(1)
    const clean: PagesReader = async () => ['§ 1\nText.\nDas verfassungsmäßige Zustandekommen wird beurkundet.\n']
    expect((await plenumSource(tirolDocumentUrl(RECORD, DECIDED), 'Tiroler Landtag', clean).read()).droppedPages).toBeUndefined()
  })

  // Maintainer, 12.12.2026: a scanned decided text keeps its gap, and the gap names the scan.
  it('marks a scan: nothing visible to read, text only in its text recognition', async () => {
    const scan: PagesReader = async (_url, options) => (options?.withoutOcr ? ['', ''] : ['§ 1 Wettuntemehmer', 'LGB1.'])
    const read = await plenumSource(tirolDocumentUrl(RECORD, DECIDED), 'Tiroler Landtag', scan).read()
    expect(read).toMatchObject({ units: null, scanned: true })
    // An empty document is no scan: the generic reason stays.
    const empty: PagesReader = async () => ['', '']
    expect((await plenumSource(tirolDocumentUrl(RECORD, DECIDED), 'Tiroler Landtag', empty).read()).scanned).toBeUndefined()
  })
})

describe('Tirol\'s record names the decided text at the plenary\'s step', () => {
  it('links „Gesetz nach Beschlussfassung im Landtag am …" there, without Anlagen', () => {
    const r = parseTirolRecord(MIT_BESCHLUSS, RECORD)
    const plenary = r.procedure.find((s) => s.station === 'parlament')
    expect(plenary?.url).toBe(tirolDocumentUrl(RECORD, DECIDED))
    expect(plenary?.annexes).toBeUndefined()
    expect(r.procedure.find((s) => s.station === 'rv')?.annexes).toBeUndefined()
  })

  // 2026-271 and 2026-277 (of 20 decided texts, 12.12.2026) file Anlagen apart, in the Vorlage too.
  // Listed before the text itself here, so the step must not take an Anlage for it.
  it('names Anlagen filed apart, and never takes one for the text', () => {
    const row = (label: string) => `<tr data-ri="9" class="ui-widget-content"><td role="gridcell">${label}</td></tr>`
    const decidedRow = '<tr data-ri="1" class="ui-widget-content ui-datatable-odd"><td role="gridcell"><a id="j_id_7q:dokTable:1:'
    const withAnnexes = MIT_BESCHLUSS.replace(decidedRow, `${row(`${DECIDED} - Anlage 1`)}${row('Regierungsvorlage/Anlage 1')}${decidedRow}`)
    expect(withAnnexes).not.toBe(MIT_BESCHLUSS)
    const r = parseTirolRecord(withAnnexes, RECORD)
    const plenary = r.procedure.find((s) => s.station === 'parlament')!
    expect(plenary.url).toBe(tirolDocumentUrl(RECORD, DECIDED))
    expect(plenary.annexes).toEqual([{ label: `${DECIDED} - Anlage 1`, name: 'Anlage 1', url: tirolDocumentUrl(RECORD, `${DECIDED} - Anlage 1`) }])
    expect(r.procedure.find((s) => s.station === 'rv')!.annexes).toEqual([{ label: 'Regierungsvorlage/Anlage 1', name: 'Anlage 1', url: tirolDocumentUrl(RECORD, 'Regierungsvorlage/Anlage 1') }])
    const t = textSources('t', { draft: { documents: [], stage: r.stage }, procedure: r.procedure, landtag: r.landtag } as never)
    expect(t.rv?.annexes).toEqual(r.procedure.find((s) => s.station === 'rv')!.annexes)
    expect(t.plenum?.annexes).toEqual(plenary.annexes)
  })
})

describe('an Anlage of the decided text after any separator is never the text', () => {
  const row = (label: string) => `<tr data-ri="9" class="ui-widget-content"><td role="gridcell">${label}</td></tr>`
  const decidedRow = '<tr data-ri="1" class="ui-widget-content ui-datatable-odd"><td role="gridcell"><a id="j_id_7q:dokTable:1:'
  for (const sep of ['/', '-', ' – ', '–', ' / ']) {
    it(`„${DECIDED}${sep}Anlage 1"`, () => {
      const annex = `${DECIDED}${sep}Anlage 1`
      const r = parseTirolRecord(MIT_BESCHLUSS.replace(decidedRow, `${row(annex)}${decidedRow}`), RECORD)
      const plenary = r.procedure.find((s) => s.station === 'parlament')!
      expect(plenary.url).toBe(tirolDocumentUrl(RECORD, DECIDED))
      expect(plenary.annexes).toEqual([{ label: annex, name: 'Anlage 1', url: tirolDocumentUrl(RECORD, annex) }])
    })
  }
})

describe('the Vorlage against the text the Landtag passed (textSources, comparisonsOf)', () => {
  const rvUrl = tirolDocumentUrl(RECORD, 'Regierungsvorlage')
  const plenumUrl = tirolDocumentUrl(RECORD, DECIDED)
  const stage = { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 64/2026', date: '2026-08-14', url: null } as const
  const record = (land: 'sbg' | 't', plenary: string | null): LandDraftRecord => ({
    draft: { documents: [{ title: 'Entwurf', url: tirolDocumentUrl(RECORD, 'Begutachtungsentwurf') }], stage },
    procedure: [
      { date: '2026-06-03', label: 'Regierungsvorlage, GZ 396/2026, eingebracht', url: rvUrl, station: 'rv' },
      { date: '2026-07-01', label: 'Annahme im Landtag, 30. Sitzung', url: plenary, station: 'parlament' },
    ] satisfies LandProcedureStep[],
    landtag: null,
  }) as unknown as LandDraftRecord

  it('in Tirol: the Plenarfassung, in place of the Kundmachung', () => {
    const t = textSources('t', record('t', plenumUrl))
    expect(t.plenum?.document).toEqual({ label: DECIDED, url: plenumUrl, publisher: 'Tiroler Landtag' })
    expect(comparisonsOf('t', record('t', plenumUrl), false)).toEqual([['entwurf', 'rv'], ['rv', 'plenum'], ['entwurf', 'lgbl']])
  })

  it('in Tirol without the decided text: the Kundmachung, as before', () => {
    expect(textSources('t', record('t', null)).plenum).toBeUndefined()
    expect(comparisonsOf('t', record('t', null), false)).toEqual([['entwurf', 'rv'], ['rv', 'lgbl'], ['entwurf', 'lgbl']])
  })

  it('in a Land whose decided text the monitor does not read: none, whatever the step links', () => {
    expect(LAND_PLENUM_TEXT.sbg).toBe(false)
    expect(textSources('sbg', record('sbg', 'https://www.salzburg.gv.at/x/beschluss.pdf')).plenum).toBeUndefined()
    expect(comparisonsOf('sbg', record('sbg', 'https://www.salzburg.gv.at/x/beschluss.pdf'), false)).toContainEqual(['rv', 'lgbl'])
  })

  it('reads Steiermark, Tirol and Vorarlberg today', () => {
    expect(Object.entries(LAND_PLENUM_TEXT).filter(([, read]) => read).map(([land]) => land)).toEqual(['stmk', 't', 'vbg'])
  })
})

describe('the Plenarfassung on the page', () => {
  it('asks what the Landtag changed for Vorlage → Plenarfassung on the rail\'s Landtag row', () => {
    const s = { station: 'bgbl', label: 'Kundgemacht', detail: 'LGBl. Nr. 64/2026', date: '2026-08-14' } as const
    const land = { id: 't-2026-396', land: 't', kind: 'gesetz', title: 'Gesetz', startedAt: '2026-03-01', deadline: '2026-04-01', url: RECORD, documents: [], active: false, stage: s } as never
    const steps: LandProcedureStep[] = [
      { label: 'Regierungsvorlage, GZ 396/2026, eingebracht', date: '2026-06-03', url: null, station: 'rv' },
      { label: 'Annahme im Landtag', date: '2026-07-01', url: null, station: 'parlament' },
    ]
    const rail = landStations(land, 2, steps, [['entwurf', 'rv'], ['rv', 'plenum'], ['entwurf', 'lgbl']])
    expect(rail.find((r) => r.name === 'Landtag')?.comparison).toEqual({ id: 'parlament', question: 'Was der Landtag an der Regierungsvorlage geändert hat' })
  })

  it('names the text with the Bund\'s word, in the diff section\'s maps', () => {
    expect(LAW_STATION_LABEL.plenum).toBe('Plenarfassung')
    expect(LAND_STATION_AS_LAW.plenum).toBe('plenum')
    expect(LAND_TEXT_LABEL.plenum).toBe('Plenarfassung')
    expect(LAND_TEXT_IN.plenum).toBe('in der Plenarfassung')
    // What the Landtag changed has one anchor, whichever text it is read from.
    expect(landComparisonAnchor('rv', 'plenum')).toBe('textvergleich-landtag')
    expect(landComparisonAnchor('rv', 'lgbl')).toBe('textvergleich-landtag')
    expect(landComparisonAnchor('entwurf', 'lgbl')).toBe('textvergleich-lgbl')
  })

  it('cites the decided text nowhere, as the Bund\'s Plenarfassung', () => {
    expect(landTextCiteDe('plenum', { label: DECIDED, url: tirolDocumentUrl(RECORD, DECIDED) }, 'Entwurf')).toBeNull()
  })

  it('says in the „Methode" what the Vorlage is held against', () => {
    expect(landCommitteeSentenceDe('t')).toBe('Was der Ausschuss geändert hat, zeigen wir nicht gesondert: Sein Bericht enthält den Gesetzestext nicht. Wir vergleichen die Regierungsvorlage mit dem Text, den der Landtag beschlossen hat (Plenarfassung); darin stecken die Änderungen von Ausschuss und Landtag, die redaktionelle Bearbeitung für die Kundmachung noch nicht.')
    // A Tirol draft whose record links no decided text is held against the Kundmachung, and says so.
    expect(landCommitteeSentenceDe('t', 'lgbl')).toBe(landCommitteeSentenceDe('sbg'))
    expect(landCommitteeSentenceDe('t', 'plenum')).toBe(landCommitteeSentenceDe('t'))
  })

  // One answer for the rail and the „Methode": the pair offered from the Vorlage on.
  it('reads which text the Vorlage is held against from the pairs offered (landtagPairOf)', () => {
    expect(landtagPairOf([['entwurf', 'rv'], ['rv', 'plenum'], ['entwurf', 'lgbl']])).toBe('plenum')
    expect(landtagPairOf([['entwurf', 'rv'], ['rv', 'lgbl'], ['entwurf', 'lgbl']])).toBe('lgbl')
    expect(landtagPairOf([['entwurf', 'rv'], ['rv', 'ausschuss'], ['entwurf', 'lgbl']])).toBe('ausschuss')
    // The whole way is no Landtag pair; a draft still in the Landtag has none yet.
    expect(landtagPairOf([['entwurf', 'lgbl']])).toBeNull()
    expect(landtagPairOf([['entwurf', 'rv']])).toBeNull()
    expect(landtagPairOf([])).toBeNull()
  })

  // The texts' sources name only what the monitor reads: the committee's report, the text the Landtag passed, Word.
  it('names among the sources only the texts it reads in the Land, and Word only where they come so', () => {
    const head = 'Den Entwurf lesen wir aus dem PDF des Landes,'
    const tail = 'die Landtag oder Land veröffentlichen, das kundgemachte Gesetz aus dem Landesgesetzblatt im Rechtsinformationssystem.'
    // Until 17.12.2026 Steiermark's named an Ausschussbericht it does not read, and every Land's „PDF oder Word".
    expect(landTextSourcesDe('stmk')).toBe(`${head} Regierungsvorlage und den Text, den der Landtag beschlossen hat, aus den Dokumenten (PDF oder Word), ${tail}`)
    expect(landTextSourcesDe('t')).toBe(`${head} Regierungsvorlage, Ausschussbericht und den Text, den der Landtag beschlossen hat, aus den Dokumenten (PDF), ${tail}`)
    for (const land of ['ooe', 'sbg'] as const) {
      expect(landTextSourcesDe(land)).toBe(`${head} Regierungsvorlage und Ausschussbericht aus den Dokumenten (PDF), ${tail}`)
    }
    expect(landTextSourcesDe('vbg')).toBe(`${head} Regierungsvorlage und den Text, den der Landtag beschlossen hat, aus den Dokumenten (PDF), ${tail}`)
    for (const land of ['bgld', 'ktn', 'noe', 'w'] as const) {
      expect(landTextSourcesDe(land)).toBe(`${head} Regierungsvorlage aus den Dokumenten (PDF), ${tail}`)
    }
  })
})
