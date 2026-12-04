import { describe, expect, it } from 'vitest'
import {
  DATENLAGE_MATRIX_DE,
  DATENLAGE_BEDARF_DE,
  DATENLAGE_BEDARF_ID,
  DATENLAGE_FIGURES,
  DATENLAGE_OVERVIEW_FORMER_IDS,
  DATENLAGE_PHASES,
  DATENLAGE_SOURCES,
  DATENLAGE_STATE_GROUPS,
  DATENLAGE_STATE_META,
  DATENLAGE_STATE_ORDER,
  DATENLAGE_STEP_KEYS,
  DATENLAGE_STEPS,
  DATENLAGE_MARK_OF,
  DATENLAGE_MARKS,
  DATENLAGE_LEVEL_GROUPS,
  DATENLAGE_NAMES_DE,
  DATENLAGE_SOURCE_PARAM,
  DATENLAGE_STEP_PARAM,
  datenlageBedarf,
  datenlageBedarfAt,
  datenlageBedarfIntro,
  datenlageByState,
  datenlageCellRest,
  datenlageEuNote,
  datenlageFigureSourceName,
  datenlageFiguresAt,
  datenlageMark,
  datenlageOpenFromQuery,
  datenlageRowName,
  datenlageStepLabel,
  parseDatenlageSource,
  parseDatenlageStep,
  type DatenlageState,
} from '../shared/utils/datenlage'
import { DATENLAGE_EU_DE, DATENLAGE_EU_FIGURES } from '../shared/utils/datenlageEu'
import { DATENLAGE_DRAFT_SHEET, DATENLAGE_SHEETS, datenlageSheetRows } from '../shared/utils/datenlageSheet'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { LAND_CODES } from '../shared/utils/laender'
import { COVERAGE_ROWS, LAND_COVERAGE } from '../shared/utils/laenderCoverage'
import { LEVELS, LEVEL_LABEL_DE } from '../shared/utils/levels'
import { WEG_LEVEL_LABEL } from '../app/utils/wege'

describe('datenlage', () => {
  it('gives every source a cell for every step', () => {
    for (const source of DATENLAGE_SOURCES) {
      expect(Object.keys(source.cells).sort()).toEqual([...DATENLAGE_STEP_KEYS].sort())
      for (const step of DATENLAGE_STEP_KEYS) expect(DATENLAGE_STATE_ORDER).toContain(source.cells[step].state)
    }
  })

  it('keeps the Länder\'s steps of the old table, in its order, and of LAND_COVERAGE only the sentence and `complete` (03.12.2026)', () => {
    expect(COVERAGE_ROWS).toEqual(['verordnungen', 'archive', 'frist', 'way', 'kundmachung', 'tgu', 'texts', 'statements'])
    for (const land of LAND_CODES) expect(Object.keys(LAND_COVERAGE[land]).sort(), land).toEqual(['complete', 'summary'])
  })

  it('names each step by its one name, the same in its head (03.12.2026; „Textgegenüberstellung", „Änderungen" until the maintainer read the names)', () => {
    expect(DATENLAGE_STEPS.map((s) => s.label)).toEqual(['Verordnungen', 'Archiv', 'Textgegenüberstellung', 'EU-Bezug', 'Frist', 'Stellungnahmen', 'Anzahl', 'Weg', 'Texte', 'Kundmachung'])
    for (const step of DATENLAGE_STEPS) {
      expect(step.label).toBe(DATENLAGE_NAMES_DE.steps[step.key])
      // The head is the name, with at most soft hyphens where it may break.
      expect(step.head.replaceAll('\u00AD', '')).toBe(step.label)
      expect(datenlageStepLabel(step.key)).toBe(step.label)
    }
    expect(DATENLAGE_STEPS.filter((s) => s.head !== s.label).map((s) => s.head.split('\u00AD'))).toEqual([
      ['Verord', 'nungen'], ['Text', 'gegen', 'über', 'stellung'], ['Stellung', 'nahmen'], ['Kund', 'machung'],
    ])
    expect(new Set(DATENLAGE_STEPS.map((s) => s.label)).size).toBe(DATENLAGE_STEPS.length)
  })

  it('keeps the steps\' anchors', () => {
    expect(DATENLAGE_STEPS.map((s) => s.id)).toEqual(['verordnungsentwuerfe', 'abgeschlossene', 'textgegenueberstellung', 'eu-bezug', 'frist', 'stellungnahmen', 'zahl-der-stellungnahmen', 'weg', 'texte-im-vergleich', 'kundmachung'])
  })

  /*
   * One text per cell (03.12.2026): what a reader reads after the state's
   * label and a colon. Two texts stood in a cell until then, and printed
   * together they said one thing twice („selten beigelegt – selten
   * beigelegt; …") or the label again („liest der Monitor noch nicht:
   * nicht gelesen – …"). The guard holds every sheet of the page: the
   * drafts' matrix, „Gesetzgebung der EU" and „Anliegen" (04.12.2026).
   */
  describe('one text per cell, on every sheet', () => {
    /** The words of each state's label a text must not say again. */
    const LABEL_WORDS: Record<DatenlageState, readonly string[]> = {
      published: ['veröffentlicht'],
      partial: ['teilweise', 'veröffentlicht'],
      inferred: ['nicht genannt', 'erschlossen'],
      notPublished: ['nicht veröffentlicht'],
      partlyRead: ['liest der Monitor teilweise', 'teilweise'],
      notRead: ['liest der Monitor noch nicht', 'nicht gelesen'],
      outOfScope: ['nicht im Monitor'],
      notSurveyed: ['nicht erhoben'],
    }
    const draftCells = DATENLAGE_SOURCES.flatMap((source) => DATENLAGE_STEP_KEYS.map((step) => ({ at: `${source.key}/${step}`, cell: source.cells[step] })))
    const cells = DATENLAGE_SHEETS.flatMap((sheet) => datenlageSheetRows(sheet).flatMap((row) => sheet.steps.map((step) => ({ at: `${sheet.id}/${row.key}/${step.key}`, cell: row.cells[step.key]! }))))

    it('reaches every cell of the three sheets, the drafts\' among them', () => {
      expect(cells).toHaveLength(10 * 10 + 8 + 15 * 7)
      for (const { at, cell } of cells) expect(DATENLAGE_STATE_ORDER, at).toContain(cell.state)
    })

    it('gives every gap a text: a gap says why; „nicht erhoben" may stand alone on the new sheets, never on the drafts\'', () => {
      for (const { at, cell } of draftCells) if (cell.state !== 'published') expect(cell.text, at).toBeTruthy()
      for (const { at, cell } of cells) if (cell.state !== 'published' && cell.state !== 'notSurveyed') expect(cell.text, at).toBeTruthy()
    })

    it('never repeats the state\'s label', () => {
      for (const { at, cell } of cells) {
        for (const words of LABEL_WORDS[cell.state]) expect(cell.text ?? '', at).not.toContain(words)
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
    // No state of its own is left for the EU, and no source of the drafts is the EU.
    expect(Object.keys(DATENLAGE_STATE_META)).not.toContain('ownObject')
    expect(DATENLAGE_SOURCES.map((s) => s.key as string)).not.toContain('eu')
  })

  it('names the Länder\'s figure by their level, and keeps the EU\'s at the cells of its table (04.12.2026)', () => {
    expect(DATENLAGE_FIGURES.map((f) => f.source as string)).not.toContain('eu')
    expect(DATENLAGE_EU_FIGURES.map((f) => f.text)).toContain('Bei 50 nennt EUR-Lex mehrere Daten, ohne zu sagen, welches die allgemeine Frist ist.')
    expect(datenlageFigureSourceName('laender')).toBe('Länder')
    expect(datenlageFigureSourceName('bund')).toBe('Bund')
    expect(datenlageFigureSourceName('t')).toBe('Tirol')
  })

  it('has a meaning for every state', () => {
    for (const state of DATENLAGE_STATE_ORDER) expect(DATENLAGE_STATE_META[state].label).toBeTruthy()
  })

  it('groups a step by state without losing or doubling a source', () => {
    for (const step of DATENLAGE_STEP_KEYS) {
      const groups = datenlageByState(step)
      const keys = groups.flatMap((g) => g.entries.map((e) => e.source.key))
      expect(keys.sort()).toEqual(DATENLAGE_SOURCES.map((s) => s.key).sort())
      expect(groups.every((g) => g.entries.length > 0)).toBe(true)
    }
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
    for (const state of ['required', 'optional', 'notRequired']) expect(Object.keys(DATENLAGE_STATE_META)).not.toContain(state)
  })

  it('keeps the states datenlage-pruefung.md found against the sources (14.11.2026)', () => {
    const cell = (key: string, step: string) => DATENLAGE_SOURCES.find((s) => s.key === key)!.cells[step as keyof typeof DATENLAGE_SOURCES[number]['cells']]
    // Vorarlberg keeps closed drafts, their way and their Stellungnahmen on a page per
    // Gesetzesvorhaben: the monitor's gap, not the Land's.
    for (const step of ['archive', 'way', 'kundmachung', 'texts', 'statements']) {
      expect(cell('vbg', step).state, `vbg/${step}`).toBe('notRead')
      expect(DATENLAGE_STATE_META[cell('vbg', step).state].owner).toBe('monitor')
    }
    expect(cell('vbg', 'verordnungen').state).toBe('notSurveyed')
    expect(cell('stmk', 'archive').state).toBe('partlyRead')
    expect(cell('bgld', 'tgu').state).toBe('partial')
    expect(cell('t', 'kundmachung').state).toBe('partial')
    expect(cell('ooe', 'frist').state).toBe('partial')
    expect(cell('bund', 'way').state).toBe('partial')
    expect(cell('noe', 'statements').state).toBe('notRead')
    expect(cell('bgld', 'tgu').text).toMatch(/^selten beigelegt;/)
    expect(cell('sbg', 'frist').text).toMatch(/^solange sie läuft;/)
  })

  it('never calls Vorarlberg\'s closed drafts, way or Stellungnahmen the Land\'s gap (14.11.2026)', () => {
    const vbg = DATENLAGE_SOURCES.find((s) => s.key === 'vbg')!
    for (const step of ['archive', 'way', 'kundmachung', 'texts', 'statements'] as const) {
      expect(DATENLAGE_STATE_META[vbg.cells[step].state].owner, `vbg/${step}`).not.toBe('source')
      expect(vbg.cells[step].text, `vbg/${step}`).toMatch(/Seite des Gesetzesvorhabens/)
    }
  })

  it('says what is missing wherever a source or the monitor covers only part', () => {
    for (const source of DATENLAGE_SOURCES) {
      for (const step of DATENLAGE_STEP_KEYS) {
        const c = source.cells[step]
        if (['partial', 'partlyRead', 'notRead'].includes(c.state)) expect(c.text, `${source.key}/${step}`).toBeTruthy()
      }
    }
  })
})

describe('the matrix of the overview (03.12.2026)', () => {
  it('gives every state a mark', () => {
    for (const state of DATENLAGE_STATE_ORDER) expect(datenlageMark(state), state).toBe(DATENLAGE_MARK_OF[state])
    expect(Object.keys(DATENLAGE_MARK_OF).sort()).toEqual([...DATENLAGE_STATE_ORDER].sort())
  })

  it('takes its levels from the one list the site keeps, as /wege does', () => {
    expect(LEVELS).toEqual(['bund', 'land'])
    expect(LEVEL_LABEL_DE).toEqual({ bund: 'Bund', land: 'Länder' })
    expect(WEG_LEVEL_LABEL).toBe(LEVEL_LABEL_DE)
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
    expect(datenlageByState('frist').flatMap((g) => g.entries.map((e) => e.source.name))).toContain('Bund')
  })

  it('explains every state in exactly one group of the legend\'s fold, under its three headings', () => {
    expect(DATENLAGE_STATE_GROUPS.map((g) => g.heading)).toEqual(['Was die Quelle veröffentlicht', 'Was der Monitor liest', 'Was diese Übersicht nicht sagt'])
    const listed: string[] = DATENLAGE_STATE_GROUPS.flatMap((g) => [...g.states])
    for (const state of DATENLAGE_STATE_ORDER) expect(listed.filter((s) => s === state), state).toHaveLength(1)
    expect(listed).toHaveLength(DATENLAGE_STATE_ORDER.length)
  })

  it('lists every step once in the second fold, under its phase, in the columns\' order', () => {
    expect(DATENLAGE_NAMES_DE.stepsFold).toBe('Was die Schritte heißen')
    expect(DATENLAGE_PHASES.map((p) => [p.label.replaceAll('\u00AD', ''), p.steps.length])).toEqual([['Der Entwurf', 4], ['Die Begutachtung', 3], ['Nach der Begutachtung', 3]])
    const listed = DATENLAGE_PHASES.flatMap((p) => p.steps)
    expect(listed).toEqual(DATENLAGE_STEP_KEYS)
    for (const step of DATENLAGE_STEPS) expect(step.question.length, step.key).toBeGreaterThan(0)
  })

  it('lists eight unique marks, covering every mark a cell draws; the drafts\' cells draw seven, never „nicht im Monitor" (04.12.2026)', () => {
    const keys = DATENLAGE_MARKS.map((m) => m.key)
    expect(keys).toHaveLength(8)
    expect(new Set(keys).size).toBe(8)
    expect(new Set(DATENLAGE_MARKS.map((m) => m.label)).size).toBe(8)
    for (const mark of Object.values(DATENLAGE_MARK_OF)) expect(keys).toContain(mark)
    const drawn = DATENLAGE_SOURCES.flatMap((s) => DATENLAGE_STEP_KEYS.map((step) => datenlageMark(s.cells[step].state)))
    for (const mark of drawn) expect(keys).toContain(mark)
    expect(new Set(drawn).size).toBe(7)
    expect(drawn).not.toContain('outOfScope')
  })

  it('gives every state a mark of its own, under its state\'s label, in the states\' order (a first reader\'s test, 04.12.2026)', () => {
    // „liest der Monitor teilweise" drew as „teilweise" until then: the source's part and the monitor's in one grey.
    expect(new Set(Object.values(DATENLAGE_MARK_OF)).size).toBe(DATENLAGE_STATE_ORDER.length)
    expect(datenlageMark('partlyRead')).not.toBe(datenlageMark('partial'))
    expect(DATENLAGE_MARKS.map((m) => m.key)).toEqual(DATENLAGE_STATE_ORDER.map(datenlageMark))
    for (const state of DATENLAGE_STATE_ORDER) expect(DATENLAGE_MARKS.find((m) => m.key === datenlageMark(state))!.label, state).toBe(DATENLAGE_STATE_META[state].label)
    expect(DATENLAGE_MARKS.find((m) => m.key === 'partial')!.label).toBe('teilweise veröffentlicht')
    expect(DATENLAGE_MARKS.find((m) => m.key === 'partlyRead')!.label).toBe('liest der Monitor teilweise')
  })

  it('calls the seventh state by the gap kind\'s lead word, lower case, and makes it the monitor\'s, under „Was der Monitor liest" (04.12.2026)', () => {
    const lead = GAP_LEAD_DE.outOfScope
    expect(DATENLAGE_STATE_META.outOfScope.label).toBe(`${lead.charAt(0).toLowerCase()}${lead.slice(1)}`)
    expect(DATENLAGE_STATE_META.outOfScope.label).toBe('nicht im Monitor')
    expect(DATENLAGE_STATE_META.outOfScope.owner).toBe('monitor')
    expect(DATENLAGE_MARKS.find((m) => m.key === 'outOfScope')!.label).toBe('nicht im Monitor')
    expect(DATENLAGE_STATE_GROUPS.find((g) => g.heading === 'Was der Monitor liest')!.states).toEqual(['partlyRead', 'notRead', 'outOfScope'])
    expect(DATENLAGE_STATE_META.outOfScope.meaning.split('. ')).toHaveLength(2)
    expect(Object.keys(DATENLAGE_STATE_META)).not.toContain('notApplicable')
  })

  it('joins an entry\'s words by one rule: the cell\'s text after a colon, or nothing', () => {
    expect(datenlageCellRest({ state: 'partial', text: 'ohne Beginn' })).toBe(': ohne Beginn')
    expect(datenlageCellRest({ state: 'published' })).toBe('')
    const noe = DATENLAGE_SOURCES.find((s) => s.key === 'noe')!
    expect(`${DATENLAGE_STATE_META[noe.cells.tgu.state].label}${datenlageCellRest(noe.cells.tgu)}`).toBe('liest der Monitor noch nicht: die Form, in der das Land sie veröffentlicht')
    expect(`${DATENLAGE_STATE_META[noe.cells.archive.state].label}${datenlageCellRest(noe.cells.archive)}`).toBe('nicht veröffentlicht: Entwurf verschwindet mit Fristende')
  })

  it('names the form of a Textgegenüberstellung the monitor does not read, and where Niederösterreich\'s Stellungnahmen stand (04.12.2026)', () => {
    const of = (key: string) => DATENLAGE_SOURCES.find((s) => s.key === key)!.cells
    // Steiermark and Vorarlberg: Word's tracked changes in one column. „Die Form, in der
    // das Land sie veröffentlicht" named no form.
    for (const land of ['stmk', 'vbg']) expect(of(land).tgu, land).toEqual({ state: 'notRead', text: 'ein Text in einer Spalte, die Änderungen farbig markiert' })
    // Where they are, then the one obstacle; no „Gegenstand", the Landtag's word.
    expect(of('noe').statements).toEqual({ state: 'notRead', text: 'das Land veröffentlicht sie auf der Website des Landtags; welche Vorlage im Landtag zu welchem Entwurf gehört, sagt es nicht' })
    expect(of('noe').statements.text).not.toMatch(/Gegenstand/)
  })

  it('groups an opened step over every source', () => {
    for (const step of DATENLAGE_STEP_KEYS) {
      const keys = datenlageByState(step, DATENLAGE_LEVEL_GROUPS.flatMap((g) => g.sources)).flatMap((g) => g.entries.map((e) => e.source.key))
      expect(keys.sort()).toEqual(DATENLAGE_SOURCES.map((s) => s.key).sort())
    }
  })

  it('reads an open step from ?schritt=, opening nothing for an unknown value', () => {
    expect(DATENLAGE_STEP_PARAM).toBe('schritt')
    expect(parseDatenlageStep('kundmachung')).toBe('kundmachung')
    expect(parseDatenlageStep(['frist', 'kundmachung'])).toBe('frist')
    expect(parseDatenlageStep('quatsch')).toBeNull()
    expect(parseDatenlageStep('tgu')).toBeNull() // a key, not an anchor
    expect(parseDatenlageStep('tirol')).toBeNull()
    expect(parseDatenlageStep(undefined)).toBeNull()
    expect(parseDatenlageStep(null)).toBeNull()
  })

  it('reads an open source from ?quelle=, by its anchor, opening nothing for an unknown value', () => {
    expect(DATENLAGE_SOURCE_PARAM).toBe('quelle')
    expect(parseDatenlageSource('tirol')).toBe('tirol')
    expect(parseDatenlageSource('bund')).toBe('bund')
    expect(parseDatenlageSource(['vorarlberg', 'tirol'])).toBe('vorarlberg')
    expect(parseDatenlageSource('t')).toBeNull() // a key, not an anchor
    expect(parseDatenlageSource('eu')).toBeNull()
    expect(parseDatenlageSource('frist')).toBeNull()
    expect(parseDatenlageSource(undefined)).toBeNull()
  })

  it('opens one thing at a time: the source wins over the step, an unknown source leaves the step, ?ansicht= is ignored', () => {
    expect(datenlageOpenFromQuery({ quelle: 'tirol', schritt: 'frist' })).toEqual({ source: 'tirol', step: null })
    expect(datenlageOpenFromQuery({ quelle: 'quatsch', schritt: 'frist' })).toEqual({ source: null, step: 'frist' })
    expect(datenlageOpenFromQuery({ schritt: 'weg' })).toEqual({ source: null, step: 'weg' })
    expect(datenlageOpenFromQuery({ ansicht: 'schritt' })).toEqual({ source: null, step: null })
    expect(datenlageOpenFromQuery({})).toEqual({ source: null, step: null })
  })

  it('links the EU block by its name without retyping the sentence', () => {
    const note = datenlageEuNote()
    expect(`${note.before}${note.name}${note.after}`).toBe('Die Schritte hier sind die eines Entwurfs. Die Gesetzgebung der EU hat andere; was der Monitor davon liest und was nicht, steht unter „Gesetzgebung der EU“.')
    expect(note.name).toBe(DATENLAGE_EU_DE.heading)
    expect(note.after).toBe('“.')
  })
})

describe('what the text comparison would need', () => {
  it('takes every count from the measurement record, so the two pages never differ', async () => {
    const { datenlageBedarf } = await import('../shared/utils/datenlage')
    const { GENAUIGKEIT } = await import('../shared/utils/genauigkeit')
    const record = structuredClone(GENAUIGKEIT)
    record.lesefassung.funnel.causes = { ...record.lesefassung.funnel.causes, verweigert: 1234, 'anhang-ungeteilt': 77, 'anhang-schweigt': 66 }
    record.laender.stations = { ...record.laender.stations, unread: 44, withheld: 33 }
    const text = datenlageBedarf(record).flatMap((g) => g.needs.map((x) => x.today)).join(' ')
    for (const figure of ['1.234', '77', '66', '44', '33']) expect(text).toContain(figure)
  })

  /* A first reader's test (04.12.2026): the panel said „Kärnten: liest der Monitor teilweise"
   * above and a list of four without Kärnten below. Each list from its own data. */
  const landsNeed = (groups: { from: string; needs: readonly { what: string; today: string }[] }[]) =>
    groups.find((g) => g.from === 'Von den Ländern')!.needs.find((x) => x.what.startsWith('Eine Textgegenüberstellung'))!.today

  it('names the Länder whose Textgegenüberstellung the record reads, then those the matrix says it reads in part', async () => {
    const { datenlageBedarf } = await import('../shared/utils/datenlage')
    expect(landsNeed(datenlageBedarf())).toBe('Der Monitor liest sie bei Oberösterreich, Salzburg, Tirol und Wien, zum Teil bei Kärnten.')
  })

  it('drops the clause when no Land reads its Textgegenüberstellung in part, and never names a Land of the record twice', async () => {
    const { datenlageBedarf } = await import('../shared/utils/datenlage')
    const { GENAUIGKEIT } = await import('../shared/utils/genauigkeit')
    const none = DATENLAGE_SOURCES.map((s) => (s.cells.tgu.state === 'partlyRead' ? { ...s, cells: { ...s.cells, tgu: { state: 'published' as const } } } : s))
    expect(landsNeed(datenlageBedarf(GENAUIGKEIT, none))).toBe('Der Monitor liest sie bei Oberösterreich, Salzburg, Tirol und Wien.')
    const record = structuredClone(GENAUIGKEIT)
    record.laender.tgu.lands = [...record.laender.tgu.lands, 'ktn']
    expect(landsNeed(datenlageBedarf(record))).toBe('Der Monitor liest sie bei Oberösterreich, Salzburg, Tirol, Wien und Kärnten.')
  })

  it('names a need and what happens today, each a closed sentence, for Bund and Länder', async () => {
    const { datenlageBedarf } = await import('../shared/utils/datenlage')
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
    const keys = [...DATENLAGE_SOURCES.map((s) => s.key), 'laender'] as const
    const reached = keys.flatMap((source) => DATENLAGE_STEP_KEYS.flatMap((step) => datenlageFiguresAt(source, step)))
    // Eighteen in the matrix (seventeen at a source's cell, one on the Länder's line), each once:
    // eight until the counts of „Was der Monitor selbst erschließt" (eight) and of „Was wieder
    // verschwindet" (two) came to their cells (04.12.2026).
    expect(reached).toHaveLength(18)
    expect(new Set(reached)).toEqual(new Set(DATENLAGE_FIGURES))
    for (const f of DATENLAGE_FIGURES) expect(datenlageFiguresAt(f.source, f.step), `${f.source}/${f.step}`).toContain(f)
    expect(reached.filter((f) => f.source === 'laender').map((f) => f.step)).toEqual(['eu'])
    // The ninth, the EU's, at its cell of the EU's table beside the one it had; two counts
    // of its two samples since 04.12.2026, in this order.
    expect(DATENLAGE_EU_FIGURES.map((f) => f.step)).toEqual(['vorhaben', 'vorhaben', 'umsetzungsfrist'])
    expect(DATENLAGE_EU_FIGURES.slice(0, 2)).toEqual([
      { step: 'vorhaben', rows: ['eu'], joint: null, text: 'Zu 29 fand der Monitor im Portal das Vorhaben.', population: '36 Vorschläge der Kommission ab 2017, eine Stichprobe', date: '14.11.2026' },
      { step: 'vorhaben', rows: ['eu'], joint: null, text: 'Zu keinem fand der Monitor im Portal das Vorhaben.', population: '15 Vorschläge der Kommission aus der Zeit vor 2017, eine Stichprobe', date: '14.11.2026' },
    ])
    expect(DATENLAGE_EU_FIGURES[2]).toMatchObject({ text: 'Bei 50 nennt EUR-Lex mehrere Daten, ohne zu sagen, welches die allgemeine Frist ist.', population: '168 Richtlinien mit Umsetzungsdatum', date: '04.11.2026' })
    // The drafts' sheet carries the same eighteen, the Länder's on a line of its own and in no Land's row.
    expect(DATENLAGE_DRAFT_SHEET.figures).toHaveLength(18)
    expect(DATENLAGE_DRAFT_SHEET.figures.filter((f) => f.joint !== null)).toEqual([expect.objectContaining({ step: 'eu', joint: 'Länder', rows: [] })])
  })

  it('shows the Bund\'s four figures at steps in its opened row, one per step', () => {
    const bund = DATENLAGE_STEP_KEYS.filter((step) => datenlageFiguresAt('bund', step).length > 0)
    expect(bund).toEqual(['tgu', 'eu', 'statements', 'kundmachung'])
  })
})

describe('what the text comparison would need, in its steps (03.12.2026)', () => {
  const needs = datenlageBedarf().flatMap((g) => g.needs)

  it('attaches every need to exactly one step: the Textgegenüberstellung and the whole Paragraph to „Textgegenüberstellung", the text to „Texte"', () => {
    expect(needs.map((n) => n.step)).toEqual(['tgu', 'tgu', 'tgu', 'tgu', 'texts'])
    const shown = DATENLAGE_STEP_KEYS.flatMap((step) => datenlageBedarfAt(step).flatMap((g) => g.needs.map((n) => ({ step, what: n.what }))))
    expect(shown.map((n) => n.what).sort()).toEqual(needs.map((n) => n.what).sort())
    for (const n of shown) expect(needs.find((x) => x.what === n.what)!.step).toBe(n.step)
  })

  it('keeps a step\'s groups in their order, leaving out a group without a need for it', () => {
    expect(datenlageBedarfAt('tgu').map((g) => [g.from, g.needs.length])).toEqual([['Vom Bund', 3], ['Von den Ländern', 1]])
    expect(datenlageBedarfAt('texts').map((g) => [g.from, g.needs.length])).toEqual([['Von den Ländern', 1]])
    expect(datenlageBedarfAt('frist')).toEqual([])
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

  it('names the thing needed in eight steps, the three recast from what a Land does among them', () => {
    const needed = Object.fromEntries(DATENLAGE_STEPS.filter((s) => s.needed).map((s) => [s.key, s.needed]))
    expect(Object.keys(needed)).toEqual(['verordnungen', 'archive', 'tgu', 'frist', 'statements', 'statementCount', 'way', 'kundmachung'])
    expect(needed.archive).toBe('Eine Liste der abgeschlossenen Begutachtungen, in der die Entwürfe dauerhaft stehen.')
    expect(needed.way).toBe('Im Registereintrag die Regierungsvorlage, die aus dem Entwurf wurde.')
    expect(needed.kundmachung).toBe('Im Registereintrag das Gesetzblatt, sobald das Ergebnis kundgemacht ist.')
    for (const text of Object.values(needed)) expect(text).not.toMatch(/\b(nennt|bleiben)\b/)
  })
})
