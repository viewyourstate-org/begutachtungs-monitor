import { describe, expect, it } from 'vitest'
import { WFA_NEGATIVE, WFA_POSITIVE, combineVorblaetter, combineWirkungsdimensionen, readWirkungsdimensionen, wirkungsdimensionenParts } from '../server/utils/wfa/wirkungsdimensionen'

/*
 * Short line arrays in the shape `linesOfPages` hands the reader: the WFA
 * tool's lines as unpdf extracts them, cut around the heading „Wesentliche
 * Auswirkungen". The forms are the corpus run's (`pnpm
 * corpus:wirkungsdimensionen`, 03.12.2026).
 */
const head = ['Vorblatt', 'Ziel(e)', 'Inhalt', 'Wesentliche Auswirkungen']

describe('readWirkungsdimensionen', () => {
  it('reads the positive sentence and the one name after it', () => {
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Finanzielle Auswirkungen', 'Finanzielle Auswirkungen auf den Bundeshaushalt und andere öffentliche Haushalte']))
      .toEqual({ kind: 'named', dimensions: ['Finanzielle Auswirkungen'] })
  })

  it('reads several names in document order, and the list ends at the body heading', () => {
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Finanzielle Auswirkungen', 'Kinder und Jugend', 'Unternehmen', 'Finanzierungshaushalt für die ersten fünf Jahre:', 'Umwelt']))
      .toEqual({ kind: 'named', dimensions: ['Finanzielle Auswirkungen', 'Kinder und Jugend', 'Unternehmen'] })
  })

  it('drops a page footer between the sentence and the list, and blank lines', () => {
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, '', '2 von 12', ' ', 'Klima', 'Gleichstellung ', 'Finanzielle Auswirkungen pro Maßnahme']))
      .toEqual({ kind: 'named', dimensions: ['Klima', 'Gleichstellung'] })
  })

  it('reads the positive sentence broken over two lines', () => {
    expect(readWirkungsdimensionen([...head, 'Das Vorhaben hat wesentliche Auswirkungen auf folgende', 'Wirkungsdimension(en):', 'Soziales', 'Verhältnis zu den Rechtsvorschriften der Europäischen Union']))
      .toEqual({ kind: 'named', dimensions: ['Soziales'] })
  })

  it('ends the list at „Finanzielle Auswirkungen pro Maßnahme", which looks like a name and is a heading', () => {
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Finanzielle Auswirkungen', 'Finanzielle Auswirkungen pro Maßnahme', 'Unternehmen']))
      .toEqual({ kind: 'named', dimensions: ['Finanzielle Auswirkungen'] })
  })

  it('reads the negative sentence on one line, verbatim', () => {
    expect(readWirkungsdimensionen([...head, WFA_NEGATIVE, 'Finanzielle Auswirkungen auf den Bundeshaushalt und andere öffentliche Haushalte']))
      .toEqual({ kind: 'none', sentence: 'In den Wirkungsdimensionen gemäß § 17 Abs. 1 BHG 2013 treten keine wesentlichen Auswirkungen auf.' })
  })

  it('reads the negative sentence broken over two lines, and quotes it on one', () => {
    expect(readWirkungsdimensionen([...head, 'In den Wirkungsdimensionen gemäß § 17 Abs. 1 BHG 2013 treten keine wesentlichen Auswirkungen', 'auf.', 'Finanzielle Auswirkungen auf den Bundeshaushalt und andere öffentliche Haushalte']))
      .toEqual({ kind: 'none', sentence: WFA_NEGATIVE })
  })

  it('never reads a heading: a negative Vorblatt with a later section „Unternehmen" stays none (113/ME XXVIII)', () => {
    expect(readWirkungsdimensionen([...head, WFA_NEGATIVE, 'Finanzielle Auswirkungen auf den Bundeshaushalt und andere öffentliche Haushalte', 'Unternehmen', 'Auswirkungen auf Phasen des Unternehmenszyklus']))
      .toEqual({ kind: 'none', sentence: WFA_NEGATIVE })
  })

  it('does not read „In den weiteren Wirkungsdimensionen …" after a cost table', () => {
    expect(readWirkungsdimensionen(['Wesentliche Auswirkungen', 'Die wesentlichen Auswirkungen betreffen die Einrichtung eines neuen Studiums.', '0 0 7 7 7', 'In den weiteren Wirkungsdimensionen gemäß § 17 Abs. 1 BHG 2013 treten keine wesentlichen', 'Auswirkungen auf.']))
      .toEqual({ kind: 'unknown' })
  })

  it('does not read a ministry\'s free text', () => {
    expect(readWirkungsdimensionen(['Wesentliche Auswirkungen', 'Durch das Gesetz kommt es daher in keiner Wirkungsdimension direkt und', 'unmittelbar zu einer additiven Erhöhung der Kostenbelastung für Unternehmen und Haushalte.']))
      .toEqual({ kind: 'unknown' })
  })

  it('is unknown without any mention, as in the older simplified form', () => {
    expect(readWirkungsdimensionen(['Vereinfachte wirkungsorientierte Folgenabschätzung', 'Anmerkungen zu sonstigen, nicht wesentlichen Auswirkungen:', 'Unternehmen']))
      .toEqual({ kind: 'unknown' })
  })

  it('is unknown where an unknown short line follows the positive sentence', () => {
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Tourismus', 'Finanzielle Auswirkungen']))
      .toEqual({ kind: 'unknown' })
  })

  it('reads a sentence only directly under the heading: the 187c0491 shape, a negative sentence in the body after a named part', () => {
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Finanzielle Auswirkungen', 'Finanzielle Auswirkungen auf den Bundeshaushalt und andere öffentliche Haushalte', 'Aus dem Vorhaben ergeben sich keine finanziellen', 'Auswirkungen für Länder, Gemeinden und Sozialversicherungsträger.', WFA_NEGATIVE]))
      .toEqual({ kind: 'named', dimensions: ['Finanzielle Auswirkungen'] })
  })

  it('does not read a negative sentence under „Sonstige wesentliche Auswirkungen" alone', () => {
    expect(readWirkungsdimensionen(['Vorblatt', 'Unternehmen', 'Sonstige wesentliche Auswirkungen', WFA_NEGATIVE, 'Soziale Auswirkungen']))
      .toEqual({ kind: 'unknown' })
    expect(wirkungsdimensionenParts(['Sonstige wesentliche Auswirkungen', WFA_NEGATIVE])).toEqual([])
  })

  it('reads each section as one part, and combines the parts', () => {
    // named + none → named
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Finanzielle Auswirkungen', 'Soziales', 'Maßnahme 2', 'Wesentliche Auswirkungen', WFA_NEGATIVE]))
      .toEqual({ kind: 'named', dimensions: ['Finanzielle Auswirkungen', 'Soziales'] })
    // none + none → none
    expect(readWirkungsdimensionen([...head, WFA_NEGATIVE, 'Maßnahme 1', 'Wesentliche Auswirkungen', WFA_NEGATIVE]))
      .toEqual({ kind: 'none', sentence: WFA_NEGATIVE })
    // two lists → their union in first-seen order
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Finanzielle Auswirkungen', 'Teil 2', 'Wesentliche Auswirkungen', WFA_POSITIVE, 'Umwelt', 'Finanzielle Auswirkungen', 'Klima', 'Finanzierungshaushalt für die ersten fünf Jahre:']))
      .toEqual({ kind: 'named', dimensions: ['Finanzielle Auswirkungen', 'Umwelt', 'Klima'] })
  })

  it('makes a heading followed by free text an unknown part beside the named one', () => {
    const lines = [...head, WFA_POSITIVE, 'Umwelt', 'Teil 2', 'Wesentliche Auswirkungen', 'Mit der Einführung eines Bietermechanismus können die Ziele erreicht werden.']
    expect(wirkungsdimensionenParts(lines)).toEqual([{ kind: 'named', dimensions: ['Umwelt'] }, { kind: 'unknown' }])
    expect(readWirkungsdimensionen(lines)).toEqual({ kind: 'named', dimensions: ['Umwelt'] })
    expect(combineVorblaetter([wirkungsdimensionenParts(lines)])).toEqual({ reading: { kind: 'named', dimensions: ['Umwelt'] }, gap: 'part-unread' })
  })

  it('is unknown where a positive part lists no known name, and where no section is there', () => {
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Tourismus'])).toEqual({ kind: 'unknown' })
    expect(readWirkungsdimensionen([WFA_POSITIVE, 'Umwelt'])).toEqual({ kind: 'unknown' })
  })
})

describe('combineWirkungsdimensionen', () => {
  const none = { kind: 'none' as const, sentence: WFA_NEGATIVE }
  const named = (...dimensions: ('Finanzielle Auswirkungen' | 'Umwelt' | 'Klima' | 'Unternehmen')[]) => ({ kind: 'named' as const, dimensions })
  const unknown = { kind: 'unknown' as const }

  it('takes one Vorblatt as it is', () => {
    expect(combineWirkungsdimensionen([named('Umwelt')])).toEqual({ reading: named('Umwelt'), gap: null })
    expect(combineWirkungsdimensionen([none])).toEqual({ reading: none, gap: null })
  })

  it('joins the names of several in first-seen order, and none counts for nothing beside a name (14/ME XXVIII: Art. I none, Art. II named)', () => {
    expect(combineWirkungsdimensionen([named('Finanzielle Auswirkungen', 'Klima'), named('Umwelt', 'Finanzielle Auswirkungen')]))
      .toEqual({ reading: named('Finanzielle Auswirkungen', 'Klima', 'Umwelt'), gap: null })
    expect(combineWirkungsdimensionen([none, named('Finanzielle Auswirkungen')])).toEqual({ reading: named('Finanzielle Auswirkungen'), gap: null })
  })

  it('says none only where all say none, with the sentence kept', () => {
    expect(combineWirkungsdimensionen([none, none, none])).toEqual({ reading: none, gap: null })
  })

  it('shows what was read beside one that could not be read', () => {
    expect(combineWirkungsdimensionen([named('Unternehmen'), unknown])).toEqual({ reading: named('Unternehmen'), gap: 'partly-unread' })
    expect(combineWirkungsdimensionen([null, none])).toEqual({ reading: none, gap: 'partly-unread' })
  })

  it('has no reading where none is readable, and the gap that fits', () => {
    expect(combineWirkungsdimensionen([])).toEqual({ reading: null, gap: 'no-vorblatt' })
    expect(combineWirkungsdimensionen([null])).toEqual({ reading: null, gap: 'no-text' })
    expect(combineWirkungsdimensionen([null, null])).toEqual({ reading: null, gap: 'no-text' })
    expect(combineWirkungsdimensionen([unknown])).toEqual({ reading: null, gap: 'unknown-form' })
    expect(combineWirkungsdimensionen([null, unknown])).toEqual({ reading: null, gap: 'unknown-form' })
  })
})

describe('combineVorblaetter', () => {
  const none = { kind: 'none' as const, sentence: WFA_NEGATIVE }
  const umwelt = { kind: 'named' as const, dimensions: ['Umwelt' as const] }
  const unknown = { kind: 'unknown' as const }

  it('combines over the parts of every Vorblatt', () => {
    expect(combineVorblaetter([[none, umwelt], [none]])).toEqual({ reading: umwelt, gap: null })
    expect(combineVorblaetter([[none], [none, none]])).toEqual({ reading: none, gap: null })
  })

  it('says whether a whole Vorblatt or a part of one is unread', () => {
    expect(combineVorblaetter([[umwelt], null])).toEqual({ reading: umwelt, gap: 'partly-unread' })
    expect(combineVorblaetter([[umwelt], []])).toEqual({ reading: umwelt, gap: 'partly-unread' })
    expect(combineVorblaetter([[umwelt], [unknown]])).toEqual({ reading: umwelt, gap: 'partly-unread' })
    expect(combineVorblaetter([[umwelt, unknown], [none]])).toEqual({ reading: umwelt, gap: 'part-unread' })
  })

  it('has no reading where nothing is read', () => {
    expect(combineVorblaetter([])).toEqual({ reading: null, gap: 'no-vorblatt' })
    expect(combineVorblaetter([null])).toEqual({ reading: null, gap: 'no-text' })
    expect(combineVorblaetter([[]])).toEqual({ reading: null, gap: 'unknown-form' })
    expect(combineVorblaetter([[unknown, unknown]])).toEqual({ reading: null, gap: 'unknown-form' })
  })
})
