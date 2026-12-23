import { describe, expect, it } from 'vitest'
import {
  DATENLAGE_BEDARF_DE,
  DATENLAGE_BEDARF_ID,
  DATENLAGE_LEVEL_GROUPS,
  DATENLAGE_MATRIX_DE,
  DATENLAGE_NAMES_DE,
  DATENLAGE_OVERVIEW_FORMER_IDS,
  DATENLAGE_PHASES,
  DATENLAGE_SOURCES,
  DATENLAGE_STEP_KEYS,
  DATENLAGE_STEPS,
  datenlageRowName,
} from '../shared/utils/datenlage'
import { DATENLAGE_SOURCE_PARAM, DATENLAGE_STEP_PARAM } from '../shared/utils/datenlageAddress'
import {
  DATENLAGE_KEY_GROUPS,
  DATENLAGE_LEGEND_DE,
  DATENLAGE_MARK_ORDER,
  datenlageCell,
  datenlageCellDerived,
  datenlageCellLabel,
  datenlageCellMark,
  datenlageCellMonitor,
  datenlageCellRest,
  type DatenlageCell,
  type DatenlageMark,
} from '../shared/utils/datenlageCell'
import {
  DATENLAGE_FIGURES,
  datenlageBedarf,
  datenlageBedarfAt,
  datenlageBedarfIntro,
  datenlageFigureSourceName,
} from '../shared/utils/datenlageFigures'
import { DATENLAGE_EU_DE, DATENLAGE_EU_FIGURES } from '../shared/utils/datenlageEu'
import {
  DATENLAGE_DRAFT_SHEET,
  DATENLAGE_SHEETS,
  datenlageSheetByMark,
  datenlageSheetFiguresAt,
  datenlageSheetJointFiguresAt,
  datenlageSheetRows,
  datenlageSheetsOpenFromQuery,
} from '../shared/utils/datenlageSheet'
import { LAND_CODES } from '../shared/utils/laender'
import { COVERAGE_ROWS, LAND_COVERAGE } from '../shared/utils/laenderCoverage'
import { LEVELS, LEVEL_LABEL_DE } from '../shared/utils/levels'
import { SITE_LEVEL_LABEL_DE } from '../shared/utils/levelPaths'

describe('datenlage', () => {
  it('gives every source a cell for every step', () => {
    for (const source of DATENLAGE_SOURCES) {
      expect(Object.keys(source.cells).sort()).toEqual([...DATENLAGE_STEP_KEYS].sort())
      for (const step of DATENLAGE_STEP_KEYS) expect(DATENLAGE_MARK_ORDER).toContain(datenlageCellMark(source.cells[step]))
    }
  })

  it('keeps the Länder\'s steps of the old table, in its order, and of LAND_COVERAGE only the sentence and `complete` (03.12.2026)', () => {
    expect(COVERAGE_ROWS).toEqual(['verordnungen', 'archive', 'frist', 'way', 'kundmachung', 'tgu', 'texts', 'statements'])
    for (const land of LAND_CODES) expect(Object.keys(LAND_COVERAGE[land]).sort(), land).toEqual(['complete', 'summary'])
  })

  it('names each step by its one name, the same in its head (03.12.2026; „Textgegenüberstellung", „Änderungen" until the maintainer read the names)', () => {
    expect(DATENLAGE_STEPS.map((s) => s.label)).toEqual(['Verordnungen', 'Archiv', 'Textgegenüberstellung', 'EU-Bezug', 'Frist', 'Stellungnahmen', 'Anzahl', 'Weg', 'Abstimmung', 'Texte', 'Kundmachung'])
    for (const step of DATENLAGE_STEPS) {
      expect(step.label).toBe(DATENLAGE_NAMES_DE.steps[step.key])
      // The head is the name, with at most soft hyphens where it may break.
      expect(step.head.replaceAll('\u00AD', '')).toBe(step.label)
    }
    expect(DATENLAGE_STEPS.filter((s) => s.head !== s.label).map((s) => s.head.split('\u00AD'))).toEqual([
      ['Verord', 'nungen'], ['Text', 'gegen', 'über', 'stellung'], ['Stellung', 'nahmen'], ['Abstim', 'mung'], ['Kund', 'machung'],
    ])
    expect(new Set(DATENLAGE_STEPS.map((s) => s.label)).size).toBe(DATENLAGE_STEPS.length)
  })

  it('keeps the steps\' anchors, „Abstimmung" new among them (05.12.2026)', () => {
    expect(DATENLAGE_STEPS.map((s) => s.id)).toEqual(['verordnungsentwuerfe', 'abgeschlossene', 'textgegenueberstellung', 'eu-bezug', 'frist', 'stellungnahmen', 'zahl-der-stellungnahmen', 'weg', 'abstimmung', 'texte-im-vergleich', 'kundmachung'])
  })

  /*
   * One text per cell (03.12.2026): what a reader reads after the cell's
   * label and a colon. Two texts stood in a cell until then, and printed
   * together they said one thing twice („selten beigelegt – selten
   * beigelegt; …") or the label again („liest der Monitor noch nicht:
   * nicht gelesen – …"). The guard holds every sheet of the page: the
   * drafts' matrix, „Entwürfe der EU" and „Anliegen" (04.12.2026).
   */
  describe('one text per cell, on every sheet', () => {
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
    const draftCells = DATENLAGE_SOURCES.flatMap((source) => DATENLAGE_STEP_KEYS.map((step) => ({ at: `${source.key}/${step}`, cell: source.cells[step] })))
    const cells = DATENLAGE_SHEETS.flatMap((sheet) => datenlageSheetRows(sheet).flatMap((row) => sheet.steps.map((step) => ({ at: `${sheet.id}/${row.key}/${step.key}`, cell: row.cells[step.key]! }))))

    it('reaches every cell of the three sheets, the drafts\' among them', () => {
      // „Anliegen" fourteen rows with cells since Wien's left (04.12.2026); Wien's row without
      // marks, back the same day, has none (`DatenlageSheetAbsentRow`).
      // Eleven steps of the drafts since „Abstimmung" (05.12.2026).
      expect(cells).toHaveLength(10 * 11 + 8 + 14 * 7)
      for (const { at, cell } of cells) expect(DATENLAGE_MARK_ORDER, at).toContain(datenlageCellMark(cell))
    })

    it('gives every gap a text: a gap says why; „nicht erhoben" may stand alone on the new sheets, never on the drafts\'', () => {
      for (const { at, cell } of draftCells) if (!readWhole(cell)) expect(cell.text, at).toBeTruthy()
      for (const { at, cell } of cells) if (!readWhole(cell) && cell.source !== 'unknown') expect(cell.text, at).toBeTruthy()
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
    const ids = DATENLAGE_SOURCES.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('puts every step in exactly one phase, and gives each a unique anchor', () => {
    const inPhases = DATENLAGE_PHASES.flatMap((p) => p.steps)
    expect([...inPhases].sort()).toEqual([...DATENLAGE_STEP_KEYS].sort())
    const anchors = [...DATENLAGE_STEPS.map((s) => s.id), ...DATENLAGE_SOURCES.map((s) => s.id), ...DATENLAGE_PHASES.map((p) => p.id)]
    expect(new Set(anchors).size).toBe(anchors.length)
  })

  it('keeps the anchors of the two blocks that became tables (04.12.2026): `#eu-gesetzgebung`, its old `#eu`, `#anliegen`', () => {
    expect(DATENLAGE_EU_DE.id).toBe('eu-gesetzgebung')
    expect(DATENLAGE_EU_DE.formerId).toBe('eu')
    expect(DATENLAGE_SHEETS.map((s) => s.id)).toEqual(['uebersicht', 'eu-gesetzgebung', 'anliegen'])
    // No mark of its own is left for the EU, and no source of the drafts is the EU.
    expect(DATENLAGE_MARK_ORDER as readonly string[]).not.toContain('ownObject')
    expect(DATENLAGE_SOURCES.map((s) => s.key as string)).not.toContain('eu')
  })

  it('names the Länder\'s figure by their level, and keeps the EU\'s at the cells of its table (04.12.2026)', () => {
    expect(DATENLAGE_FIGURES.map((f) => f.source as string)).not.toContain('eu')
    expect(DATENLAGE_EU_FIGURES.map((f) => f.text)).toContain('Bei 50 nennt EUR-Lex mehrere Daten, ohne zu sagen, welches die allgemeine Frist ist.')
    expect(datenlageFigureSourceName('laender')).toBe('Länder')
    expect(datenlageFigureSourceName('bund')).toBe('Bund')
    expect(datenlageFigureSourceName('t')).toBe('Tirol')
  })

  it('has words for every mark', () => {
    for (const mark of DATENLAGE_MARK_ORDER) expect(datenlageCellLabel(datenlageCell(mark))).toBeTruthy()
  })

  it('keeps every figure with its population and date, at a step that exists', () => {
    for (const f of DATENLAGE_FIGURES) {
      expect(DATENLAGE_STEP_KEYS).toContain(f.step)
      expect(f.population).toBeTruthy()
      expect(f.date).toMatch(/\d{4}/)
      if (f.source !== 'laender') expect(DATENLAGE_SOURCES.map((s) => s.key)).toContain(f.source)
    }
  })

  it('holds no legal step: what the law prescribes is /rechtslage (29.11.2026)', () => {
    expect(DATENLAGE_STEP_KEYS as readonly string[]).not.toContain('begutachtungRecht')
    for (const state of ['required', 'optional', 'notRequired']) expect(DATENLAGE_MARK_ORDER as readonly string[]).not.toContain(state)
  })

  it('keeps the states datenlage-pruefung.md found against the sources (14.11.2026)', () => {
    const cell = (key: string, step: string) => DATENLAGE_SOURCES.find((s) => s.key === key)!.cells[step as keyof typeof DATENLAGE_SOURCES[number]['cells']]
    // Vorarlberg keeps closed drafts, their way and their Stellungnahmen on a page per
    // Gesetzesvorhaben: the monitor's gap, not the Land's.
    for (const step of ['archive', 'way', 'kundmachung', 'texts', 'statements']) {
      expect(datenlageCellMark(cell('vbg', step)), `vbg/${step}`).toBe('publishedNone')
    }
    expect(datenlageCellMark(cell('vbg', 'verordnungen'))).toBe('partialNone')
    expect(datenlageCellMark(cell('stmk', 'archive'))).toBe('publishedPart')
    // 15.12.2026: the Landtag's naming stands only in the Landtagsevidenz, shut to programs; the monitor's title search.
    expect(datenlageCellMark(cell('t', 'kundmachung'))).toBe('derived')
    expect(datenlageCellMark(cell('ooe', 'frist'))).toBe('partial')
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

  it('never calls Vorarlberg\'s closed drafts, way or Stellungnahmen the Land\'s gap (14.11.2026)', () => {
    const vbg = DATENLAGE_SOURCES.find((s) => s.key === 'vbg')!
    for (const step of ['archive', 'way', 'kundmachung', 'texts', 'statements'] as const) {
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

describe('the matrix of the overview (03.12.2026)', () => {
  it('gives every combination of the two answers a mark, and back (04.12.2026)', () => {
    expect(DATENLAGE_MARK_ORDER).toEqual(['published', 'publishedPart', 'publishedNone', 'partial', 'partialPart', 'partialNone', 'derived', 'none', 'closed', 'unknown'])
    for (const mark of DATENLAGE_MARK_ORDER) expect(datenlageCellMark(datenlageCell(mark)), mark).toBe(mark)
    expect(datenlageCell('partialNone', 'selten beigelegt')).toEqual({ source: 'partial', monitor: 'none', text: 'selten beigelegt' })
    expect(datenlageCell('derived')).toEqual({ source: 'none', derived: true })
    expect(datenlageCellMonitor({ source: 'none', derived: true })).toBeNull()
  })

  it('says every cell in words composed of its two answers (04.12.2026)', () => {
    const labels = Object.fromEntries(DATENLAGE_MARK_ORDER.map((mark) => [mark, datenlageCellLabel(datenlageCell(mark))]))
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
    // The archive prints „Beschluss des Landtags, vom …, LGBl. Nr. …" under a closed
    // Gesetzesentwurf (29 of 30 read), and Beschluss and LGBl under a Verordnungsentwurf
    // (30 of 30, 14.12.2026); the reader drops the line. Three cells follow.
    expect(of('bgld').way).toEqual({ source: 'partial', monitor: 'none', text: 'das Archiv nennt zu abgeschlossenen Entwürfen den Beschluss und das Gesetzblatt, die Vorlage nicht' })
    expect(of('bgld').texts).toEqual({ source: 'partial', monitor: 'none', text: 'das Archiv verlinkt das Gesetzblatt; Vorlage und beschlossenen Text führt der Landtag, ohne Verweis auf den Entwurf' })
    expect(of('bgld').kundmachung).toEqual({ source: 'partial', monitor: 'none', derived: true, text: 'das Archiv nennt zu abgeschlossenen Gesetzes- und Verordnungsentwürfen fast immer Beschluss und Gesetzblatt; der Monitor liest die Zeile nicht und sucht über den Titel' })
    // The mark and the label say what the monitor reads; that it works the answer out itself
    // stands in the words, and only ever beside „liest es nicht".
    expect(datenlageCellMark(of('bgld').kundmachung)).toBe('partialNone')
    for (const source of DATENLAGE_SOURCES) for (const [step, c] of Object.entries(source.cells)) {
      if (c.source !== 'none' && datenlageCellDerived(c)) expect((c as { monitor?: string }).monitor, `${source.key} · ${step}`).toBe('none')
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
    // No cell of the drafts' sheet is „nicht erhoben“ since, „Abstimmung" included: every Land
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
    expect(of('bund')).toMatch(/^die dritte Lesung im Nationalrat und der Beschluss des Bundesrats/)
  })

  it('takes its levels from the one list the site keeps, as /wege does', () => {
    expect(LEVELS).toEqual(['bund', 'land'])
    expect(LEVEL_LABEL_DE).toEqual({ bund: 'Bund', land: 'Länder' })
    // /wege heads its levels by the header's words, which read these.
    expect(SITE_LEVEL_LABEL_DE.bund).toBe(LEVEL_LABEL_DE.bund)
    expect(SITE_LEVEL_LABEL_DE.laender).toBe(LEVEL_LABEL_DE.land)
  })

  it('has the sources as rows under two bars: the Bund alone, then the nine Länder', () => {
    expect(DATENLAGE_LEVEL_GROUPS.map((g) => [g.level, g.label])).toEqual([['bund', 'Bund'], ['land', 'Länder']])
    expect(DATENLAGE_LEVEL_GROUPS.map((g) => g.sources.map((s) => s.key))).toEqual([['bund'], [...LAND_CODES]])
    expect(DATENLAGE_LEVEL_GROUPS.flatMap((g) => g.sources)).toEqual(DATENLAGE_SOURCES)
    for (const group of DATENLAGE_LEVEL_GROUPS) for (const source of group.sources) expect(source.level).toBe(group.level)
  })

  it('calls the Bund\'s row by its two lists, and the Bund „Bund" everywhere else', () => {
    const bund = DATENLAGE_SOURCES.find((s) => s.key === 'bund')!
    expect(datenlageRowName(bund)).toBe('Parlament und RIS')
    expect(bund.name).toBe('Bund')
    for (const source of DATENLAGE_SOURCES.filter((s) => s.key !== 'bund')) expect(datenlageRowName(source)).toBe(source.name)
    // In an opened step's list the entry names the source.
    expect(datenlageSheetByMark(DATENLAGE_DRAFT_SHEET, 'frist').flatMap((g) => g.entries.map((e) => e.row.name))).toContain('Bund')
  })

  it('explains the fill, the frame and the dot in the legend\'s fold, under its three headings (04.12.2026)', () => {
    expect(DATENLAGE_KEY_GROUPS.map((g) => g.heading)).toEqual(['Die Füllung: was die Quelle veröffentlicht', 'Der Rahmen: was der Monitor davon liest', 'Was diese Übersicht nicht sagt'])
    expect(DATENLAGE_KEY_GROUPS.map((g) => g.entries.map((e) => [e.label, e.meaning]))).toEqual([
      [
        ['veröffentlicht', 'Die Quelle veröffentlicht es; eine Lücke ist nicht bekannt.'],
        ['teilweise veröffentlicht', 'Die Quelle veröffentlicht es, doch mindestens eine Lücke ist belegt; was fehlt, steht dabei.'],
        ['nicht veröffentlicht', 'Die Quelle veröffentlicht es nicht, oder nicht lange genug, um ihm zu folgen.'],
        ['für Programme gesperrt', 'Die Quelle schließt Programme aus. Was sie Menschen zeigt, steht dabei, soweit es bekannt ist. Der Monitor kann es dann nicht lesen.'],
        ['nicht veröffentlicht, vom Monitor selbst zugeordnet', 'Die Quelle nennt es nicht; der Monitor schließt es aus ihren Dokumenten oder sucht es im Rechtsinformationssystem. Die Seite eines Entwurfs sagt dann, dass die Zuordnung unsere ist.'],
      ],
      [
        ['liest, was es gibt', 'Der Monitor liest, was die Quelle dazu veröffentlicht. Was er nach seinen Regeln auslässt, etwa Namen von Privatpersonen oder Texte, die er nur verlinkt, steht dabei.'],
        ['liest einen Teil davon', 'Der Monitor liest bisher nur einen Teil davon; welchen, steht dabei.'],
        ['liest es nicht', 'Der Monitor liest es bisher nicht; der Leser dafür fehlt noch.'],
      ],
      [['nicht erhoben', 'Was die Quelle hier veröffentlicht, ist nicht geprüft. Der Monitor zeigt es nicht.']],
    ])
    // A frame's sample is drawn around the dark fill; every mark a cell can take is explained by an entry.
    expect(DATENLAGE_KEY_GROUPS[1]!.entries.map((e) => e.mark)).toEqual(['published', 'publishedPart', 'publishedNone'])
    for (const mark of DATENLAGE_MARK_ORDER) {
      const used = DATENLAGE_KEY_GROUPS.flatMap((g) => g.entries).filter((e) => e.uses(datenlageCell(mark)))
      expect(used.length, mark).toBe(['published', 'publishedPart', 'publishedNone', 'partial', 'partialPart', 'partialNone'].includes(mark) ? 2 : 1)
    }
    expect(DATENLAGE_LEGEND_DE).toEqual({ fill: 'Füllung (Quelle)', frame: 'Rahmen (Monitor)', noneOrClosed: 'nicht veröffentlicht oder für Programme gesperrt' })
  })

  it('lists every step once in the second fold, under its phase, in the columns\' order', () => {
    expect(DATENLAGE_NAMES_DE.stepsFold).toBe('Was die Schritte heißen')
    expect(DATENLAGE_PHASES.map((p) => [p.label.replaceAll('\u00AD', ''), p.steps.length])).toEqual([['Der Entwurf', 4], ['Die Begutachtung', 3], ['Nach der Begutachtung', 4]])
    const listed = DATENLAGE_PHASES.flatMap((p) => p.steps)
    expect(listed).toEqual(DATENLAGE_STEP_KEYS)
    for (const step of DATENLAGE_STEPS) expect(step.question.length, step.key).toBeGreaterThan(0)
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
    // Not with every amending draft: the Hundeabgabegesetz-Novelle 2026 has none (15.12.2026).
    expect(of('stmk').tgu).toEqual({ source: 'partial', monitor: 'none', text: 'nicht jedem ändernden Gesetzesentwurf beigelegt; zweispaltig wie beim Bund oder ein Text in einer Spalte, die Änderungen farbig markiert' })
    expect(of('vbg').tgu).toEqual({ source: 'published', monitor: 'all', text: 'ein Text in einer Spalte, die Änderungen farbig markiert' })
    // Where they are, then the one obstacle; no „Gegenstand", the Landtag's word.
    expect(of('noe').statements).toEqual({ source: 'partial', monitor: 'none', text: 'sie stehen auf der Website des Landtags; welche Vorlage dort zu welchem Entwurf gehört, sagt das Land nicht, und jede Weiterverwendung braucht nach dem Impressum des Landtags seine schriftliche Genehmigung' })
    expect(of('noe').statements.text).not.toMatch(/Gegenstand/)
  })

  const open = (query: Record<string, unknown>) => datenlageSheetsOpenFromQuery(query, [DATENLAGE_DRAFT_SHEET])

  it('reads an open step from ?schritt=, opening nothing for an unknown value', () => {
    expect(DATENLAGE_STEP_PARAM).toBe('schritt')
    const step = (value: unknown) => open({ [DATENLAGE_STEP_PARAM]: value }).step
    expect(step('kundmachung')).toBe('kundmachung')
    expect(step(['frist', 'kundmachung'])).toBe('frist')
    expect(step('quatsch')).toBeNull()
    expect(step('tgu')).toBeNull() // a key, not an anchor
    expect(step('tirol')).toBeNull()
    expect(step(undefined)).toBeNull()
    expect(step(null)).toBeNull()
  })

  it('reads an open source from ?quelle=, by its anchor, opening nothing for an unknown value', () => {
    expect(DATENLAGE_SOURCE_PARAM).toBe('quelle')
    const source = (value: unknown) => open({ [DATENLAGE_SOURCE_PARAM]: value }).source
    expect(source('tirol')).toBe('tirol')
    expect(source('bund')).toBe('bund')
    expect(source(['vorarlberg', 'tirol'])).toBe('vorarlberg')
    expect(source('t')).toBeNull() // a key, not an anchor
    expect(source('eu')).toBeNull()
    expect(source('frist')).toBeNull()
    expect(source(undefined)).toBeNull()
  })

  it('opens one thing at a time: the source wins over the step, an unknown source leaves the step, ?ansicht= is ignored', () => {
    expect(open({ quelle: 'tirol', schritt: 'frist' })).toEqual({ source: 'tirol', step: null })
    expect(open({ quelle: 'quatsch', schritt: 'frist' })).toEqual({ source: null, step: 'frist' })
    expect(open({ schritt: 'weg' })).toEqual({ source: null, step: 'weg' })
    expect(open({ ansicht: 'schritt' })).toEqual({ source: null, step: null })
    expect(open({})).toEqual({ source: null, step: null })
  })
})

describe('what the text comparison would need', () => {
  it('takes every count from the measurement record, so the two pages never differ', async () => {
    const { GENAUIGKEIT } = await import('../shared/utils/genauigkeit')
    const record = structuredClone(GENAUIGKEIT)
    record.lesefassung.funnel.causes = { ...record.lesefassung.funnel.causes, verweigert: 1234, 'anhang-ungeteilt': 77, 'anhang-schweigt': 66 }
    record.laender.stations = { ...record.laender.stations, unread: 44, withheld: 33 }
    const text = datenlageBedarf(record).flatMap((g) => g.needs.map((x) => x.today)).join(' ')
    for (const figure of ['1.234', '77', '66', '44', '33']) expect(text).toContain(figure)
  })

  it('names a need and what happens today, each a closed sentence, for Bund and Länder', () => {
    const groups = datenlageBedarf()
    expect(groups.map((g) => g.from)).toEqual(['Vom Bund', 'Von den Ländern'])
    for (const need of groups.flatMap((g) => g.needs)) {
      expect(need.what).not.toMatch(/[.:]$/)
      expect(need.today).toMatch(/\.$/)
      expect(`${need.what} ${need.today}`).not.toMatch(/undefined|NaN|Paragraf(?!h)/)
    }
  })
})

describe('every figure where its mark is (03.12.2026)', () => {
  it('reaches each figure at its source and step, and loses none', () => {
    const sheet = DATENLAGE_DRAFT_SHEET
    const rows = datenlageSheetRows(sheet).map((r) => r.key)
    const joint = DATENLAGE_STEP_KEYS.flatMap((step) => datenlageSheetJointFiguresAt(sheet, step))
    const reached = [...rows.flatMap((row) => DATENLAGE_STEP_KEYS.flatMap((step) => datenlageSheetFiguresAt(sheet, row, step))), ...joint]
    const words = (f: { text: string; population: string; date: string }) => `${f.text} — ${f.population}, ${f.date}`
    // Twenty-seven in the matrix (twenty-six at a source's cell, one on the Länder's line), each
    // once: eight until the counts of „Was der Monitor selbst erschließt" (eight) and of „Was
    // wieder verschwindet" (two) came to their cells (04.12.2026), eighteen until the nine of
    // „Abstimmung" (05.12.2026).
    expect(reached).toHaveLength(27)
    expect(reached.map(words).sort()).toEqual(DATENLAGE_FIGURES.map(words).sort())
    for (const f of DATENLAGE_FIGURES) {
      const at = f.source === 'laender' ? datenlageSheetJointFiguresAt(sheet, f.step) : datenlageSheetFiguresAt(sheet, f.source, f.step)
      expect(at.map(words), `${f.source}/${f.step}`).toContain(words(f))
    }
    expect(joint.map((f) => f.step)).toEqual(['eu'])
    // The ninth, the EU's, at its cell of the EU's table beside the one it had; two counts
    // of its two samples since 04.12.2026, in this order.
    expect(DATENLAGE_EU_FIGURES.map((f) => f.step)).toEqual(['vorhaben', 'vorhaben', 'umsetzungsfrist'])
    expect(DATENLAGE_EU_FIGURES.slice(0, 2)).toEqual([
      { step: 'vorhaben', rows: ['eu'], joint: null, text: 'Zu 29 fand der Monitor im Portal das Vorhaben.', population: '36 Vorschläge der Kommission ab 2017, eine Stichprobe', date: '14.11.2026' },
      { step: 'vorhaben', rows: ['eu'], joint: null, text: 'Zu keinem fand der Monitor im Portal das Vorhaben.', population: '15 Vorschläge der Kommission aus der Zeit vor 2017, eine Stichprobe', date: '14.11.2026' },
    ])
    expect(DATENLAGE_EU_FIGURES[2]).toMatchObject({ text: 'Bei 50 nennt EUR-Lex mehrere Daten, ohne zu sagen, welches die allgemeine Frist ist.', population: '168 Richtlinien mit Umsetzungsdatum', date: '04.11.2026' })
    // The drafts' sheet carries the same twenty-seven, the Länder's on a line of its own and in no Land's row.
    expect(DATENLAGE_DRAFT_SHEET.figures).toHaveLength(27)
    expect(DATENLAGE_DRAFT_SHEET.figures.filter((f) => f.joint !== null)).toEqual([expect.objectContaining({ step: 'eu', joint: 'Länder', rows: [] })])
  })

  it('shows the Bund\'s figures at five steps in its opened row: one each, three at „Abstimmung" (05.12.2026)', () => {
    const bund = DATENLAGE_STEP_KEYS.filter((step) => datenlageSheetFiguresAt(DATENLAGE_DRAFT_SHEET, 'bund', step).length > 0)
    expect(bund).toEqual(['tgu', 'eu', 'statements', 'vote', 'kundmachung'])
    expect(DATENLAGE_STEP_KEYS.map((step) => datenlageSheetFiguresAt(DATENLAGE_DRAFT_SHEET, 'bund', step).length).filter((n) => n > 0)).toEqual([1, 1, 1, 3, 1])
  })
})

describe('what the text comparison would need, in its steps (03.12.2026)', () => {
  const needs = datenlageBedarf().flatMap((g) => g.needs)

  it('attaches every need to exactly one step: the Textgegenüberstellung and the whole Paragraph to „Textgegenüberstellung", the text to „Texte"', () => {
    expect(needs.map((n) => n.step)).toEqual(['tgu', 'tgu', 'tgu', 'texts'])
    const shown = DATENLAGE_STEP_KEYS.flatMap((step) => datenlageBedarfAt(step).flatMap((g) => g.needs.map((n) => ({ step, what: n.what }))))
    expect(shown.map((n) => n.what).sort()).toEqual(needs.map((n) => n.what).sort())
    for (const n of shown) expect(needs.find((x) => x.what === n.what)!.step).toBe(n.step)
  })

  it('keeps a step\'s groups in their order, leaving out a group without a need for it', () => {
    expect(datenlageBedarfAt('tgu').map((g) => [g.from, g.needs.length])).toEqual([['Vom Bund', 3]])
    expect(datenlageBedarfAt('texts').map((g) => [g.from, g.needs.length])).toEqual([['Von den Ländern', 1]])
    expect(datenlageBedarfAt('frist')).toEqual([])
  })

  /* The maintainer, 04.12.2026: the step's line says the Länder's need at „Textgegenüberstellung",
   * so the fold's entry „Von den Ländern" there went; the line stays word for word. */
  it('says the Länder\'s need at „Textgegenüberstellung" once, in the step\'s line, not again in the fold', () => {
    expect(needs.some((n) => n.step === 'tgu' && /Gesetzesentwurf|Länder/.test(`${n.what} ${n.today}`))).toBe(false)
    expect(DATENLAGE_STEPS.find((s) => s.key === 'tgu')!.needed).toBe('Zu jedem ändernden Entwurf eine Textgegenüberstellung, zweispaltig nach der Vorlage des Bundes, als eigenes Dokument.')
  })

  it('keeps the section\'s heading and its three sentences, word for word', () => {
    expect(DATENLAGE_BEDARF_DE.heading).toBe('Was der Textvergleich bräuchte')
    const intro = datenlageBedarfIntro()
    expect(`${intro.before}${intro.link.label}${intro.after}`).toMatch(/^Wie viel der Monitor von einer Änderung zeigen kann, hängt an dem, was die Quellen veröffentlichen\. Mit diesen Angaben könnte er mehr zeigen und sicherer prüfen\. Die Zahlen sind die der Seite Genauigkeit, gemessen am \d{2}\.\d{2}\.\d{4}\.$/)
    expect(intro.link.href).toBe('/genauigkeit')
  })

  it('lands the old sections\' anchors on the overview', () => {
    expect(DATENLAGE_OVERVIEW_FORMER_IDS).toEqual(['nach-quelle', 'gemessen', DATENLAGE_BEDARF_ID])
  })
})

describe('what an opened step says the monitor would need (04.12.2026)', () => {
  it('names it as a need of the monitor\'s, never as a goal for the Länder', () => {
    expect(DATENLAGE_MATRIX_DE.needed).toBe('Was der Monitor dafür bräuchte')
    expect(JSON.stringify(DATENLAGE_MATRIX_DE)).not.toContain('Ziel')
  })

  it('names the thing needed in every step, the three recast from what a Land does among them, „Abstimmung" (05.12.2026), „EU-Bezug" and „Texte" (10.12.2026)', () => {
    const needed = Object.fromEntries(DATENLAGE_STEPS.map((s) => [s.key, s.needed]))
    expect(Object.keys(needed)).toEqual(['verordnungen', 'archive', 'tgu', 'eu', 'frist', 'statements', 'statementCount', 'way', 'vote', 'texts', 'kundmachung'])
    expect(needed.vote).toBe('Bei der Vorlage die Abstimmung im Nationalrat oder Landtag, nach Klubs.')
    expect(needed.archive).toBe('Eine Liste der abgeschlossenen Begutachtungen, in der die Entwürfe dauerhaft stehen.')
    expect(needed.way).toBe('Beim Entwurf die Regierungsvorlage, die aus ihm wurde.')
    expect(needed.kundmachung).toBe('Beim Entwurf oder bei seiner Vorlage das Gesetzblatt, sobald das Ergebnis kundgemacht ist.')
    for (const text of Object.values(needed)) expect(text).not.toMatch(/\b(nennt|bleiben)\b/)
  })
})
