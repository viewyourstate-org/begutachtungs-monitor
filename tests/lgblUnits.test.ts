import { describe, expect, it } from 'vitest'
import { lgblUnits } from '../server/utils/laender/lgblUnits'

/**
 * What the Länder set otherwise in their Landesgesetzblatt than the Bund in
 * its Bundesgesetzblatt (`lgblUnits.ts`), a case per pass. The markup is
 * RIS's, the law is made up.
 */
const head = (typ: string, text: string) => `<ueberschrift typ="${typ}">${text}</ueberschrift>`
const abs = (text: string, typ = 'abs') => `<absatz typ="${typ}">${text}</absatz>`
const article = (number: string, title = '') => head('g1', `Artikel ${number}`) + (title ? head('g2', title) : '')
const enacting = abs('Der Landtag hat beschlossen:', 'promkleinlsatz')
const changes = (law: string) => abs(`Das ${law}, LGBl. Nr. 1/2020, wird wie folgt geändert:`, 'promkleinlsatz')

const read = (...xml: string[]) => lgblUnits(`<abschnitt>${xml.join('')}</abschnitt>`).map((u) => [u.articleNumber, u.id, u.heading, u.text])

describe('the heading of a §', () => {
  it('is one whatever RIS types it: number and title as an Artikel\'s and a §\'s heading (Burgenland LGBl. Nr. 79/2025)', () => {
    expect(read(enacting, head('art', '§ 1'), head('para', 'Ziele'), abs('(1) Erstens.'), head('art', '§ 2'), head('para', 'Begriffe'), abs('Zweitens.')))
      .toEqual([[null, '§1', 'Ziele', '(1) Erstens.'], [null, '§2', 'Begriffe', 'Zweitens.']])
  })

  it('may hold the title above the number (Salzburg LGBl. Nr. 108/2024)', () => {
    expect(read(enacting, head('para', 'Ziele<br />§ 1'), abs('Erstens.'), head('para', '§ 2<br />Begriffe'), abs('Zweitens.')))
      .toEqual([[null, '§1', 'Ziele', 'Erstens.'], [null, '§2', 'Begriffe', 'Zweitens.']])
  })

  it('is the title above a § that sets its number apart (Wien LGBl. Nr. 21/2017), a division\'s is not', () => {
    const own = (n: number, text: string) => abs(`<gldsym>§ ${n}.</gldsym> ${text}`)
    expect(read(enacting, head('art', '1. Abschnitt'), own(1, 'Erstens.'), head('art', 'Ausweispflicht'), own(2, 'Zweitens.')))
      .toEqual([[null, '§1', null, 'Erstens.'], [null, '§2', 'Ausweispflicht', 'Zweitens.']])
  })

  it.each([
    ['an Absatz of another type (Kärnten LGBl. Nr. 40/2026)', abs('Zweitens.', 'satz')],
    ['a list (Salzburg LGBl. Nr. 123/2024)', '<liste><aufzaehlung ebene="1" art="normal"><listelem><symbol stellen="1">1.</symbol>Zweitens.</listelem></aufzaehlung></liste>'],
    ['a table', `<table><tr><td>${abs('Zweitens.', 'tabtext')}</td></tr></table>`],
  ])('opens its § over %s', (_what, below) => {
    const units = read(enacting, head('para', '§ 1<br />Ziele'), abs('Erstens.'), head('para', '§ 2<br />Begriffe'), below, head('para', '§ 3<br />Schluss'), abs('Drittens.'))
    expect(units.map(([, id, heading]) => [id, heading])).toEqual([['§1', 'Ziele'], ['§2', 'Begriffe'], ['§3', 'Schluss']])
    expect(units[0]![3]).toBe('Erstens.')
    expect(units[1]![3]).toContain('Zweitens.')
  })
})

describe('the Artikel', () => {
  const names = (...xml: string[]) => lgblUnits(`<abschnitt>${xml.join('')}</abschnitt>`).map((u) => u.article)

  it('is the Landesgesetzblatt\'s own under any type of heading (Vorarlberg LGBl. Nr. 45/2018)', () => {
    expect(read(head('art', 'Artikel I'), changes('Erste Gesetz'), abs('1. § 1 entfällt.', 'novao2'), head('g2', 'Artikel II'), changes('Zweite Gesetz'), abs('1. § 2 entfällt.', 'novao2')).map(([a, id]) => [a, id]))
      .toEqual([['Artikel I', 'Z1'], ['Artikel II', 'Z1']])
  })

  it('stays in its instruction where a Novelle quotes it (Tirol LGBl. Nr. 53/2017)', () => {
    const units = read(article('I'), changes('Erste Gesetz'), abs('1. Art. 61 und 62 lauten:', 'novao1'), head('art', '„Artikel 61'), abs('Alt.'), head('art', 'Artikel 62'), abs('Neu.“'), abs('2. § 3 entfällt.', 'novao2'), article('II'), changes('Zweite Gesetz'), abs('1. § 2 entfällt.', 'novao2'))
    expect(units.map(([a, id]) => [a, id])).toEqual([['Artikel I', 'Z1'], ['Artikel I', 'Z2'], ['Artikel II', 'Z1']])
    expect(units[0]![3]).toContain('Artikel 62 Neu.')
  })

  it('goes on after a quotation RIS never closes, where the number does', () => {
    expect(read(article('I'), changes('Erste Gesetz'), abs('1. § 1 lautet: „§ 1. Neu.', 'novao2'), article('II'), changes('Zweite Gesetz'), abs('1. § 2 entfällt.', 'novao2')).map(([a, id]) => [a, id]))
      .toEqual([['Artikel I', 'Z1'], ['Artikel II', 'Z1']])
  })

  it('is not named after its table of contents (Kärnten LGBl. Nr. 40/2026)', () => {
    expect(names(head('art', 'Artikel II<br />Zweites Gesetz'), '<inhaltsvz typ="spalte">Inhaltsverzeichnis</inhaltsvz>', head('para', '§ 1<br />Ziele'), abs('Erstens.'))).toEqual(['Artikel II Zweites Gesetz'])
  })

  it('nor after the division its new law opens with (Kärnten LGBl. Nr. 40/2026, Artikel I)', () => {
    expect(names(head('art', 'Artikel I<br />Erstes Gesetz'), head('g1', '1. Abschnitt<br />Allgemeines'), head('para', '§ 1<br />Ziele'), abs('Erstens.'))).toEqual(['Artikel I Erstes Gesetz'])
  })

  it('nor after a note on it (Salzburg LGBl. Nr. 76/2025)', () => {
    expect(names(head('art', 'Artikel I<br />Erstes Gesetz'), head('para', '(Verfassungsbestimmung)'), head('para', '§ 1<br />Ziele'), abs('Erstens.'))).toEqual(['Artikel I Erstes Gesetz'])
  })
})

describe('a new law', () => {
  it('stays one where a line of its Anlage is typed as an instruction (Salzburg LGBl. Nr. 83/2026)', () => {
    expect(read(enacting, head('para', '§ 1<br />Ziele'), abs('Erstens.'), head('para', '§ 2<br />Schluss'), abs('Zweitens.'), head('anlage', 'Anlage'), abs('1. Der Wert wird gerundet.', 'novao2')).map(([, id]) => id))
      .toEqual(['§1', '§2'])
  })
})

describe('a Verordnung whose § 1 amends another', () => {
  it('opens its instructions behind the clause, and reads its § 2 as the PDF side does', () => {
    const paragraph = head('para', '§ 1<br />Änderung der X-Verordnung')
    const instructions = abs('1. § 3 entfällt.', 'novao1') + abs('2. § 7 entfällt.', 'novao1')
    expect(read(paragraph, abs('Die X-Verordnung, LGBl. Nr. 5/2020, wird wie folgt geändert:'), instructions, head('para', '§ 2'), abs('Diese Verordnung tritt mit 1. Jänner 2027 in Kraft.'))).toEqual([
      [null, '§1', 'Änderung der X-Verordnung', 'Die X-Verordnung, LGBl. Nr. 5/2020, wird wie folgt geändert:'],
      [null, 'Z1', '§ 3 entfällt.', '§ 3 entfällt.'],
      [null, 'Z2', '§ 7 entfällt.', '§ 7 entfällt. § 2 Diese Verordnung tritt mit 1. Jänner 2027 in Kraft.'],
    ])
  })
})

describe('an instruction', () => {
  const novelle = (first: string) => read(changes('Erste Gesetz'), first, abs('„§ 5 Neu“', 'abs'), abs('2. § 6 entfällt.', 'novao2'))

  it.each([
    ['a heading (Burgenland LGBl. Nr. 35/2025)', head('g2', '<n><i>1. Im Inhaltsverzeichnis lautet der Eintrag zu § 5: </i></n>')],
    ['a list of one (Niederösterreich LGBl. Nr. 9/2022)', '<liste><aufzaehlung ebene="1" art="normal"><listelem><symbol stellen="2">1.</symbol>Im Inhaltsverzeichnis lautet der Eintrag zu § 5:</listelem></aufzaehlung></liste>'],
  ])('is one under the type of %s', (_type, first) => {
    expect(novelle(first).map(([, id]) => id)).toEqual(['Z1', 'Z2'])
  })

  it('keeps the note on a § it quotes, and leaves the one on a division with the division\'s heading (Salzburg LGBl. Nr. 98/2022, Z 84, and 98/2017, Artikel II Z 21)', () => {
    const note = head('para', '(Verfassungsbestimmung)')
    const text = (...above: string[]) => read(changes('Erste Gesetz'), abs('1. § 5 lautet:', 'novao1'), ...above, note, head('para', '§ 5'), abs('Neu.“'))[0]![3]
    expect(text(head('para', '„Wahl'))).toBe('§ 5 lautet: Wahl (Verfassungsbestimmung) § 5 Neu."')
    expect(text(head('g1', '„2. Abschnitt'), head('g2', 'Wahlen'))).toBe('§ 5 lautet: § 5 Neu."')
  })

  it('is not a Ziffer that only ends in a colon (Salzburg LGBl. Nr. 106/2018)', () => {
    const ziffer = '<liste><aufzaehlung ebene="1" art="normal"><listelem><symbol stellen="1">2.</symbol>Im Übrigen können Zuschläge gewährt werden:</listelem></aufzaehlung></liste>'
    expect(read(changes('Erste Gesetz'), abs('1. § 5 lautet:', 'novao1'), abs('„§ 5 Neu.'), ziffer, abs('10 %.“')).map(([, id]) => id)).toEqual(['Z1'])
  })
})

describe('the words', () => {
  it('are the law\'s, not its signature\'s (`lgblSignature.ts`)', () => {
    expect(read(enacting, head('para', '§ 1<br />Ziele'), abs('Erstens.'), abs('Für die Landesregierung:', 'unterschr'), abs('Der Landeshauptmann', 'unterschr'))[0]![3]).toBe('Erstens.')
  })

  it('keep a raised 2 as its sign (`raisedPowers.ts`)', () => {
    expect(read(enacting, head('para', '§ 1<br />Ziele'), abs('Höchstens 30 m<super>2</super>.'))[0]![3]).toBe('Höchstens 30 m².')
  })

  it('closes up a word broken over two lines of a table cell, and leaves „und" behind a hyphen', () => {
    const cell = (...lines: string[]) => `<table><tr><td>${lines.map((l) => abs(l, 'tabtext')).join('')}</td></tr></table>`
    expect(read(changes('Erste Gesetz'), abs('1. § 5 lautet:', 'novao1'), cell('„Entlohnungs-', 'stufe'), cell('Verwendungs-', 'und Funktionsgruppe“'))[0]![3])
      .toBe('§ 5 lautet: "Entlohnungsstufe Verwendungs- und Funktionsgruppe"')
  })
})
