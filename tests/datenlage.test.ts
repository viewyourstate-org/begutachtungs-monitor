/**
 * What the monitor reads of each source, kept by hand
 * (`shared/utils/datenlage.ts`): the basis of the lists' notices and of the
 * working list of what it does not read yet (`pnpm corpus:datenlage --todo`).
 * No page shows it since 23.12.2026.
 */
import { describe, expect, it } from 'vitest'
import { DATENLAGE_SOURCES, DATENLAGE_STEP_KEYS, DATENLAGE_STEPS } from '../shared/utils/datenlage'
import {
  DATENLAGE_MARKS,
  datenlageCell,
  datenlageCellDerived,
  datenlageCellLabel,
  datenlageCellMark,
  datenlageCellMonitor,
  datenlageCellRest,
  type DatenlageCell,
  type DatenlageMark,
} from '../shared/utils/datenlageCell'
import { splitGap } from '../shared/utils/gaps'
import { LAND_CODES } from '../shared/utils/laender'
import { COVERAGE_ROWS, landListGapsDe } from '../shared/utils/laenderCoverage'
import { LEVEL_LABEL_DE } from '../shared/utils/levels'
import { SITE_LEVEL_LABEL_DE } from '../shared/utils/levelPaths'

describe('datenlage', () => {
  it('gives every source a cell for every step', () => {
    for (const source of DATENLAGE_SOURCES) {
      expect(Object.keys(source.cells).sort()).toEqual([...DATENLAGE_STEP_KEYS].sort())
      for (const step of DATENLAGE_STEP_KEYS) expect(DATENLAGE_MARKS).toContain(datenlageCellMark(source.cells[step]))
    }
  })

  it('says per Land what its list lacks, with the lead word of whose gap it is; a Land without a sentence lacks nothing (23.12.2026)', () => {
    expect(COVERAGE_ROWS).toEqual(['verordnungen', 'archive', 'frist', 'way', 'kundmachung', 'tgu', 'texts', 'statements'])
    expect(LAND_CODES.filter((land) => !landListGapsDe(land).length)).toEqual(['bgld', 'sbg'])
    for (const land of LAND_CODES) {
      for (const gap of landListGapsDe(land)) {
        expect(splitGap(gap), land).not.toBeNull()
        expect(gap, land).toMatch(/\.$/)
      }
    }
    // One sentence per owner: Vorarlberg's list drops the older projects, and the monitor reads no Verordnungsentwürfe (26.12.2026).
    expect(landListGapsDe('vbg').map((gap) => splitGap(gap)?.kind)).toEqual(['notPublished', 'outOfScope'])
    // Whose gap it is agrees with the states below it: „Nicht im Monitor" where the source
    // publishes the archive or the Verordnungen and the monitor does not read them, or where
    // the Landtag turns programs away (Tirol).
    const monitors = LAND_CODES.filter((land) => landListGapsDe(land).some((gap) => splitGap(gap)?.kind === 'outOfScope'))
    expect(monitors).toEqual(['stmk', 't', 'vbg'])
    for (const land of ['stmk', 'vbg'] as const) {
      const cells = DATENLAGE_SOURCES.find((s) => s.key === land)!.cells
      expect([cells.archive, cells.verordnungen].some((c) => (datenlageCellMonitor(c) ?? 'all') !== 'all'), land).toBe(true)
    }
  })

  it('names each step once, in the order a draft takes them', () => {
    expect(DATENLAGE_STEP_KEYS.map((step) => DATENLAGE_STEPS[step])).toEqual(['Verordnungen', 'Archiv', 'Textgegenüberstellung', 'EU-Bezug', 'Frist', 'Stellungnahmen', 'Anzahl', 'Weg', 'Abstimmung', 'Texte', 'Kundmachung'])
  })

  /*
   * One text per cell (03.12.2026): what a reader reads after the cell's
   * label and a colon. Two texts stood in a cell until then, and printed
   * together they said one thing twice („selten beigelegt – selten
   * beigelegt; …") or the label again („liest der Monitor noch nicht:
   * nicht gelesen – …").
   */
  describe('one text per cell', () => {
    /**
     * The words of each mark's label a text must not say again. Where the
     * monitor does not read all, the clause about the monitor is the label's;
     * the text may still say where the source publishes it (04.12.2026: the
     * texts of „liest der Monitor noch nicht“ name where, „das Land
     * veröffentlicht sie auf der Website des Landtags“).
     */
    const LABEL_WORDS: Record<DatenlageMark, readonly string[]> = {
      published: ['veröffentlicht'],
      publishedPart: ['liest einen Teil', 'teilweise'],
      publishedNone: ['liest es nicht', 'nicht gelesen'],
      partial: ['teilweise', 'veröffentlicht'],
      partialPart: ['teilweise', 'liest einen Teil'],
      partialNone: ['teilweise', 'liest es nicht', 'nicht gelesen', 'liest der Monitor'],
      derived: ['nicht veröffentlicht', 'zugeordnet'],
      none: ['nicht veröffentlicht'],
      closed: ['gesperrt'],
      unknown: ['nicht erhoben'],
    }
    /** A cell read whole where the source publishes it. */
    const readWhole = (cell: DatenlageCell) => datenlageCellMark(cell) === 'published'
    const cells = DATENLAGE_SOURCES.flatMap((source) => DATENLAGE_STEP_KEYS.map((step) => ({ at: `${source.key}/${step}`, cell: source.cells[step] })))

    it('gives every gap a text: a gap says why', () => {
      for (const { at, cell } of cells) if (!readWhole(cell)) expect(cell.text, at).toBeTruthy()
    })

    it('never repeats the cell\'s label', () => {
      for (const { at, cell } of cells) {
        for (const words of LABEL_WORDS[datenlageCellMark(cell)]) expect(cell.text ?? '', at).not.toContain(words)
      }
    })

    it('is never a bare „ja", „nein" or „–", and starts with neither', () => {
      for (const { at, cell } of cells) {
        if (cell.text === undefined) continue
        expect(cell.text.trim(), at).not.toMatch(/^(?:ja|nein|–)$/i)
        expect(cell.text, at).not.toMatch(/^(?:ja|nein),/i)
        expect(cell.text, at).toBe(cell.text.trim())
        expect(cell.text, at).not.toMatch(/\.$/)
      }
    })

    it('says no fragment twice', () => {
      for (const { at, cell } of cells) {
        const fragments = (cell.text ?? '').split(/;|,| – /).map((f) => f.trim().toLowerCase()).filter(Boolean)
        expect(new Set(fragments).size, at).toBe(fragments.length)
      }
    })
  })

  it('lists the Bund, then every Land in alphabetical order, each once, and no EU (03.12.2026)', () => {
    expect(DATENLAGE_SOURCES.map((s) => s.key)).toEqual(['bund', ...LAND_CODES])
  })

  it('has words for every mark', () => {
    for (const mark of DATENLAGE_MARKS) expect(datenlageCellLabel(datenlageCell(mark))).toBeTruthy()
  })

  it('holds no legal step: what the law prescribes is /rechtslage (29.11.2026)', () => {
    expect(DATENLAGE_STEP_KEYS as readonly string[]).not.toContain('begutachtungRecht')
    for (const state of ['required', 'optional', 'notRequired']) expect(DATENLAGE_MARKS as readonly string[]).not.toContain(state)
  })

  it('keeps the states datenlage-pruefung.md found against the sources (14.11.2026)', () => {
    const cell = (key: string, step: string) => DATENLAGE_SOURCES.find((s) => s.key === key)!.cells[step as keyof typeof DATENLAGE_SOURCES[number]['cells']]
    // The monitor reads Vorarlberg's pages per Gesetzesvorhaben since 26.12.2026. The Land's list drops the older ones.
    expect(datenlageCellMark(cell('vbg', 'archive'))).toBe('partial')
    for (const step of ['way', 'kundmachung', 'texts', 'statements']) {
      expect(datenlageCellMark(cell('vbg', step)), `vbg/${step}`).toBe('published')
    }
    expect(datenlageCellMark(cell('vbg', 'verordnungen'))).toBe('partialNone')
    expect(datenlageCellMark(cell('stmk', 'archive'))).toBe('publishedPart')
    // 15.12.2026: the Landtag's naming stands only in the Landtagsevidenz, shut to programs; the monitor's title search.
    expect(datenlageCellMark(cell('t', 'kundmachung'))).toBe('derived')
    expect(datenlageCellMark(cell('ooe', 'frist'))).toBe('partial')
    // Its archive of Verordnungsentwürfe is read since 26.12.2026; Stellungnahmen it publishes to laws alone.
    for (const step of ['verordnungen', 'archive']) expect(datenlageCellMark(cell('ooe', step)), `ooe/${step}`).toBe('published')
    expect(datenlageCellMark(cell('ooe', 'statements'))).toBe('partial')
    expect(cell('ooe', 'kundmachung')).toMatchObject({ source: 'partial', monitor: 'all', derived: true })
    // 15.12.2026: Tirol's Textgegenüberstellung is shut to programs; Oberösterreich's stays partial.
    expect(datenlageCellMark(cell('t', 'tgu'))).toBe('closed')
    expect(datenlageCellMark(cell('ooe', 'tgu'))).toBe('partial')
    expect(datenlageCellMark(cell('bund', 'way'))).toBe('partial')
    // The tie is the Land's gap, the missing reader ours (11. and 12.12.2026).
    expect(datenlageCellMark(cell('noe', 'statements'))).toBe('partialNone')
    // Burgenland publishes a few and the monitor reads none (04.12.2026): both answers, and
    // the clause „die beigelegten liest der Monitor noch nicht" is the label's now.
    expect(cell('bgld', 'tgu')).toEqual({ source: 'partial', monitor: 'none', text: 'selten beigelegt' })
    expect(`${datenlageCellLabel(cell('bgld', 'tgu'))}${datenlageCellRest(cell('bgld', 'tgu'))}`).toBe('teilweise veröffentlicht, der Monitor liest es nicht: selten beigelegt')
    expect(cell('sbg', 'frist').text).toMatch(/^solange sie läuft;/)
    // 23.12.2026: a few Vorlagen name the address of the draft's Stellungnahmen, so the tie is
    // published in part; the monitor finds the Vorlage itself, after the Kundmachung.
    expect(cell('sbg', 'way')).toEqual({ source: 'partial', monitor: 'none', derived: true, text: 'nur einzelne Regierungsvorlagen nennen die Adresse der Stellungnahmen zum Entwurf; der Monitor findet die Vorlage erst nach der Kundmachung, über das RIS' })
  })

  it('never calls Vorarlberg\'s way after the Begutachtung or its Stellungnahmen the Land\'s gap (14.11.2026)', () => {
    const vbg = DATENLAGE_SOURCES.find((s) => s.key === 'vbg')!
    for (const step of ['way', 'kundmachung', 'texts', 'statements'] as const) {
      expect(vbg.cells[step].source, `vbg/${step}`).toBe('published')
      expect(vbg.cells[step].text, `vbg/${step}`).toMatch(/Seite des Gesetzesvorhabens/)
    }
  })

  it('says what is missing wherever a source or the monitor covers only part', () => {
    for (const source of DATENLAGE_SOURCES) {
      for (const step of DATENLAGE_STEP_KEYS) {
        const c = source.cells[step]
        if (c.source === 'partial' || (datenlageCellMonitor(c) ?? 'all') !== 'all') expect(c.text, `${source.key}/${step}`).toBeTruthy()
      }
    }
  })
})

describe('a cell\'s mark and words', () => {
  it('gives every combination of the two answers a mark, and back (04.12.2026)', () => {
    expect(DATENLAGE_MARKS).toEqual(['published', 'publishedPart', 'publishedNone', 'partial', 'partialPart', 'partialNone', 'derived', 'none', 'closed', 'unknown'])
    for (const mark of DATENLAGE_MARKS) expect(datenlageCellMark(datenlageCell(mark)), mark).toBe(mark)
    expect(datenlageCell('partialNone', 'selten beigelegt')).toEqual({ source: 'partial', monitor: 'none', text: 'selten beigelegt' })
    expect(datenlageCell('derived')).toEqual({ source: 'none', derived: true })
    expect(datenlageCellMonitor({ source: 'none', derived: true })).toBeNull()
  })

  it('says every cell in words composed of its two answers (04.12.2026)', () => {
    const labels = Object.fromEntries(DATENLAGE_MARKS.map((mark) => [mark, datenlageCellLabel(datenlageCell(mark))]))
    expect(labels).toEqual({
      published: 'veröffentlicht',
      publishedPart: 'veröffentlicht, der Monitor liest einen Teil davon',
      publishedNone: 'veröffentlicht, der Monitor liest es nicht',
      partial: 'teilweise veröffentlicht',
      partialPart: 'teilweise veröffentlicht, der Monitor liest einen Teil davon',
      partialNone: 'teilweise veröffentlicht, der Monitor liest es nicht',
      derived: 'nicht veröffentlicht, vom Monitor selbst zugeordnet',
      none: 'nicht veröffentlicht',
      closed: 'für Programme gesperrt',
      unknown: 'nicht erhoben',
    })
  })

  it('says of Burgenland what its archive names, and leaves open only what nobody could read (04.12.2026)', () => {
    const of = (key: string) => DATENLAGE_SOURCES.find((s) => s.key === key)!.cells
    // The archive prints „Beschluss des Landtags, vom …, LGBl. Nr. …" under 1,099 of 1,166
    // closed drafts, and the monitor reads the line since 26.12.2026. Three cells follow.
    expect(of('bgld').way).toEqual({ source: 'partial', monitor: 'all', text: 'das Archiv nennt zu abgeschlossenen Entwürfen den Beschluss und das Gesetzblatt, die Vorlage nicht; deren Nummer liest der Monitor ab 2015 im RIS' })
    expect(of('bgld').texts).toEqual({ source: 'partial', monitor: 'none', text: 'das Archiv verlinkt das Gesetzblatt; Vorlage und beschlossenen Text führt der Landtag, ohne Verweis auf den Entwurf' })
    expect(of('bgld').kundmachung).toEqual({ source: 'partial', monitor: 'all', derived: true, text: 'das Archiv nennt zu abgeschlossenen Gesetzes- und Verordnungsentwürfen fast immer Beschluss und Gesetzblatt; wo die Angabe fehlt oder das genannte Gesetzblatt zu einem anderen Entwurf gehört, sucht der Monitor im RIS' })
    expect(datenlageCellMark(of('bgld').kundmachung)).toBe('partial')
    // The mark and the label say what the monitor reads; that it works the answer out itself
    // stands in the words, and never beside a step published and read whole.
    for (const source of DATENLAGE_SOURCES) for (const [step, c] of Object.entries(source.cells)) {
      if (c.source !== 'none' && datenlageCellDerived(c)) expect(datenlageCellMark(c), `${source.key} · ${step}`).not.toBe('published')
    }
    // The three cells „nicht erhoben“ were measured on 04.12.2026 (datenlage-pruefung.md, „Erhebung
    // 04.12.2026“): each source publishes a part, the monitor reads none of it, and what stays open
    // is said in the words. Steiermark's two were read again on 16.12.2026 („Erhebung
    // 16.12.2026"): the Vorlage carries the Begutachtung's Geschäftszahl with a later number, and
    // Vorlage and Beschluss carry the law text in Word; the monitor follows both since 17.12.2026.
    expect(of('stmk').way).toEqual({ source: 'none', derived: true, text: 'Vorlage und Beschluss, über Titel und Geschäftszahl: die Vorlage trägt oft die der Begutachtung mit einer späteren Nummer; die Listen zeigen die Vorlage, wo sie kein Gesetzblatt finden; den Beschluss zeigt nur die Seite des Entwurfs' })
    expect(of('stmk').kundmachung).toEqual({ source: 'none', derived: true, text: 'wo der Monitor den Beschluss des Landtags kennt, am Beschlussdatum, das das RIS dem Gesetzblatt gibt; sonst über den Titel' })
    expect(of('stmk').texts).toEqual({ source: 'published', monitor: 'all', text: 'Vorlage, Landtag, Gesetz; Vorlage und Beschluss tragen den Gesetzestext als Word-Dokument; ob der Bericht des Ausschusses einen Text trägt, ist nicht erhoben' })
    expect(of('vbg').verordnungen).toEqual({ source: 'partial', monitor: 'none', text: 'das Gesetz verlangt es für Landesraumpläne und einige Verordnungen des Naturschutzes, vier Wochen auf dem Veröffentlichungsportal; am 04.12.2026 stand keiner dort' })
    // No cell is „nicht erhoben“ since, „Abstimmung" included: every Land
    // was surveyed before it came (05.12.2026).
    for (const source of DATENLAGE_SOURCES) for (const [step, c] of Object.entries(source.cells)) expect(c.source, `${source.key} · ${step}`).not.toBe('unknown')
  })

  /*
   * „Abstimmung" (05.12.2026, docs/decisions/laender.md, „A Landtag's vote"): a vote the
   * monitor does not find is the Land's gap only with proof that it publishes none, which no
   * Land has given, so no Land's cell is „nicht veröffentlicht". Where the Landtag's protocols
   * are the only place left, the cell names them; where they stand behind a robots.txt that
   * shuts out programs (Kärnten), the cell is „für Programme gesperrt".
   */
  it('says per source whether it publishes the vote by Klub, and never books a vote the monitor lacks to a Land (05.12.2026)', () => {
    const vote = Object.fromEntries(DATENLAGE_SOURCES.map((s) => [s.key, datenlageCellMark(s.cells.vote)]))
    // The Bund: the committee's vote on an Abänderungsantrag is published and not read (14.12.2026).
    expect(vote).toEqual({ bund: 'publishedPart', bgld: 'publishedNone', ktn: 'closed', noe: 'publishedNone', ooe: 'published', sbg: 'published', stmk: 'published', t: 'closed', vbg: 'publishedNone', w: 'publishedNone' })
    for (const source of DATENLAGE_SOURCES) expect(source.cells.vote.source, source.key).not.toBe('none')
    const of = (key: string) => DATENLAGE_SOURCES.find((s) => s.key === key)!.cells.vote.text!
    // The places not read are named: Kärnten's protocols behind its robots.txt, Tirol's not read (05.12.2026).
    expect(of('ktn')).toMatch(/^die Protokolle des Landtags stehen auf den Seiten des Landes, deren robots.txt Programme ausschließt/)
    expect(of('noe')).toMatch(/Seite der Sitzung im Register des Landtags/)
    // Steiermark since 17.12.2026: read from the Beschluss in PALLAST (`stmkVoteOf`); until then the protocol, not read.
    expect(of('stmk')).toMatch(/^im Beschluss des Landtags in PALLAST: „einstimmig“ oder mit den Klubs/)
    // 15.12.2026: the Landtag does not let programs read the Landtagsevidenz, the committee's row included.
    expect(of('t')).toMatch(/Abstimmung im Ausschuss, die im Plenum allenfalls in den Protokollen dort; der Landtag lässt Programme sie nicht lesen$/)
    expect(of('bund')).toMatch(/^die dritte Lesung im Nationalrat, bei Staatsverträgen die Genehmigung, und der Beschluss des Bundesrats/)
  })

  it('names the levels in the words of the header and of /wege', () => {
    expect(LEVEL_LABEL_DE).toEqual({ bund: 'Bund', land: 'Länder' })
    // /wege heads its levels by the header's words, which read these.
    expect(SITE_LEVEL_LABEL_DE.bund).toBe(LEVEL_LABEL_DE.bund)
    expect(SITE_LEVEL_LABEL_DE.laender).toBe(LEVEL_LABEL_DE.land)
  })

  it('joins an entry\'s words by one rule: the cell\'s text after a colon, or nothing', () => {
    expect(datenlageCellRest({ source: 'partial', monitor: 'all', text: 'ohne Beginn' })).toBe(': ohne Beginn')
    expect(datenlageCellRest({ source: 'published', monitor: 'all' })).toBe('')
    const noe = DATENLAGE_SOURCES.find((s) => s.key === 'noe')!
    expect(`${datenlageCellLabel(noe.cells.tgu)}${datenlageCellRest(noe.cells.tgu)}`).toBe('teilweise veröffentlicht, der Monitor liest es nicht: nicht jedem Entwurf beigelegt und nach Fristende vom Netz; zweispaltig, das Gestrichene steht durchgestrichen in der rechten Spalte')
    expect(`${datenlageCellLabel(noe.cells.archive)}${datenlageCellRest(noe.cells.archive)}`).toBe('nicht veröffentlicht: Entwurf verschwindet mit Fristende')
  })

  it('names the form of a Textgegenüberstellung the monitor does not read, and where Niederösterreich\'s Stellungnahmen stand (04.12.2026)', () => {
    const of = (key: string) => DATENLAGE_SOURCES.find((s) => s.key === key)!.cells
    // Steiermark and Vorarlberg: Word's tracked changes in one column. „Die Form, in der
    // das Land sie veröffentlicht" named no form. Vorarlberg's is read since 13.12.2026.
    // Steiermark prints both forms: two of 2025 and 2026 in two columns as the Bund's (14.12.2026).
    // Not with every amending draft: the Hundeabgabegesetz-Novelle 2026 has none (15.12.2026). Both forms read since 23.12.2026.
    expect(of('stmk').tgu).toEqual({ source: 'partial', monitor: 'all', text: 'nicht jedem ändernden Gesetzesentwurf beigelegt; zweispaltig wie beim Bund oder ein Text in einer Spalte, die Änderungen farbig markiert' })
    expect(of('vbg').tgu).toEqual({ source: 'published', monitor: 'all', text: 'ein Text in einer Spalte, die Änderungen farbig markiert' })
    // Where they are, then the one obstacle; no „Gegenstand", the Landtag's word.
    expect(of('noe').statements).toEqual({ source: 'partial', monitor: 'none', text: 'sie stehen auf der Website des Landtags; welche Vorlage dort zu welchem Entwurf gehört, sagt das Land nicht, und jede Weiterverwendung braucht nach dem Impressum des Landtags seine schriftliche Genehmigung' })
    expect(of('noe').statements.text).not.toMatch(/Gegenstand/)
  })
})
