import { describe, expect, it } from 'vitest'
import { WFA_NEGATIVE, WFA_POSITIVE, readWirkungsdimensionen } from '../server/utils/wfa/wirkungsdimensionen'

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

  it('is unknown where both sentences stand in one document', () => {
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Finanzielle Auswirkungen', 'Finanzielle Auswirkungen auf den Bundeshaushalt und andere öffentliche Haushalte', 'Aus dem Vorhaben ergeben sich keine finanziellen Auswirkungen.', WFA_NEGATIVE]))
      .toEqual({ kind: 'unknown' })
  })

  it('reads the parts of a Sammelgesetz together: the same sentence again is no contradiction', () => {
    expect(readWirkungsdimensionen([...head, WFA_NEGATIVE, 'Maßnahme 1', 'Wesentliche Auswirkungen', WFA_NEGATIVE]))
      .toEqual({ kind: 'none', sentence: WFA_NEGATIVE })
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Finanzielle Auswirkungen', 'Teil 2', WFA_POSITIVE, 'Umwelt', 'Finanzielle Auswirkungen', 'Klima', 'Finanzierungshaushalt für die ersten fünf Jahre:']))
      .toEqual({ kind: 'named', dimensions: ['Finanzielle Auswirkungen', 'Umwelt', 'Klima'] })
    // A part whose list holds no known name makes the whole unknown.
    expect(readWirkungsdimensionen([...head, WFA_POSITIVE, 'Finanzielle Auswirkungen', 'Teil 2', WFA_POSITIVE, 'Tourismus']))
      .toEqual({ kind: 'unknown' })
  })
})
