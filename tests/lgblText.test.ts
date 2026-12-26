import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { lgblReading } from '../server/utils/laender/lgblText'

/**
 * The text a law's own page prints (`lgblText.ts`), and the parts it names
 * as not read. The markup is RIS's, the law is made up but for the fixture.
 */
const head = (typ: string, text: string) => `<ueberschrift typ="${typ}">${text}</ueberschrift>`
const abs = (text: string, typ = 'abs') => `<absatz typ="${typ}">${text}</absatz>`
const enacting = abs('Der Landtag hat beschlossen:', 'promkleinlsatz')
const changes = abs('Das Erste Gesetz, LGBl. Nr. 1/2020, wird wie folgt geändert:', 'promkleinlsatz')
const doc = (...xml: string[]) => `<abschnitt>${xml.join('')}</abschnitt>`
const print = (...xml: string[]) => lgblReading(doc(...xml)).text

describe('Burgenland LGBl. Nr. 4/2025, as RIS publishes it', () => {
  const { units, text, unread } = lgblReading(readFileSync('tests/fixtures/laender/lgbl-bgld-4-2025.xml', 'utf8'))

  it('has its two §§, for a comparison and on the page, and nothing unread', () => {
    expect(units.map((u) => [u.id, u.heading])).toEqual([['§1', 'Rettungsbeitrag'], ['§2', 'Inkrafttreten, Außerkrafttreten']])
    expect(text).toEqual([{
      article: null,
      units: [
        { id: '§1', heading: 'Rettungsbeitrag', text: 'Für das Kalenderjahr 2025 wird der Rettungsbeitrag je Einwohner mit 55,50 Euro festgesetzt.' },
        { id: '§2', heading: 'Inkrafttreten, Außerkrafttreten', text: '(1) Diese Verordnung tritt mit dem der Kundmachung folgenden Tag in Kraft. (2) Gleichzeitig tritt die Burgenländische Rettungsbeitragsverordnung 2024, LGBl. Nr. 19/2024, außer Kraft.' },
      ],
    }])
    expect(unread).toEqual([])
  })
})

describe('the text of the law', () => {
  it('prints an Artikel without a § or an instruction under its number and title', () => {
    expect(print(head('g1', 'Artikel I'), changes, abs('1. § 5 entfällt.', 'novao2'), head('g1', 'Artikel II'), head('g2', 'Inkrafttreten'), abs('Dieses Gesetz tritt am 1. Jänner 2027 in Kraft.'))).toEqual([
      { article: 'Artikel I', units: [{ id: 'Z1', heading: null, text: '§ 5 entfällt.' }] },
      { article: 'Artikel II – Inkrafttreten', units: [{ id: null, heading: null, text: 'Dieses Gesetz tritt am 1. Jänner 2027 in Kraft.' }] },
    ])
  })

  it('numbers the instruction under an Artikel whose clause stands above it, as a comparison does (Kärnten LGBl. Nr. 52/2025)', () => {
    const { units, text } = lgblReading(doc(changes, head('g1', 'Artikel I'), abs('§ 5 entfällt.', 'novao1'), head('g1', 'Artikel II'), abs('In Kraft.')))
    expect(units.map((u) => u.id)).toEqual(['Z1'])
    expect(text).toEqual([
      { article: 'Artikel I', units: [{ id: 'Z1', heading: null, text: '§ 5 entfällt.' }] },
      { article: 'Artikel II', units: [{ id: null, heading: null, text: 'In Kraft.' }] },
    ])
  })

  it('keeps each instruction\'s text to itself where two read alike', () => {
    const text = print(changes, abs('1. Im § 5 wird geändert:', 'novao1'), abs('1.1. Abs. 3 entfällt.', 'novao2'), abs('2. Abs. 3 entfällt.', 'novao1'), abs('2a. Abs. 3 entfällt.', 'novao1'))
    expect(text[0]!.units).toEqual([
      { id: 'Z1', heading: null, text: 'Im § 5 wird geändert: 1.1. Abs. 3 entfällt.' },
      { id: 'Z2', heading: null, text: 'Abs. 3 entfällt.' },
      { id: 'Z2a', heading: null, text: 'Abs. 3 entfällt.' },
    ])
  })

  it('prints every instruction where the count starts anew (Burgenland LGBl. Nr. 92/2020)', () => {
    const units = print(changes, abs('1. § 5 entfällt.', 'novao1'), abs('2. § 6 entfällt.', 'novao1'), abs('1. § 7 entfällt.', 'novao1'))[0]!.units
    expect(units.map((u) => [u.id, u.text])).toEqual([['Z1', '§ 5 entfällt.'], ['Z2', '§ 6 entfällt.'], ['Z1#dup', '§ 7 entfällt.']])
  })

  it('prints a law of one sentence, without the line that enacts it', () => {
    expect(print(head('titel', 'Gesetz vom 1. Juli 2026'), enacting, abs('Der Beitrag wird mit 2 Euro festgesetzt.')))
      .toEqual([{ article: null, units: [{ id: null, heading: null, text: 'Der Beitrag wird mit 2 Euro festgesetzt.' }] }])
  })

  it('prints a Präambel before the first § (Burgenland LGBl. Nr. 24/2017), the enacting line not', () => {
    expect(print(enacting, head('para', 'Präambel'), abs('Das Wild ist ein Naturerbe.'), head('para', '§ 1<br />Ziele'), abs('Erstens.'))[0]!.units)
      .toEqual([{ id: null, heading: 'Präambel', text: 'Das Wild ist ein Naturerbe.' }, { id: '§1', heading: 'Ziele', text: 'Erstens.' }])
  })

  it('prints a first sentence of its own, not the clause that opens the instructions', () => {
    const clause = abs('Das Gesetz wird wie folgt geändert:')
    expect(print(abs('Dieses Gesetz gilt befristet.'), clause, abs('1. § 5 entfällt.', 'novao2'))[0]!.units.map((u) => u.text)).toEqual(['Dieses Gesetz gilt befristet.', '§ 5 entfällt.'])
  })

  it('prints nothing of what stands before the first Artikel: the list of them in a package', () => {
    expect(print(enacting, abs('Artikel 1 Änderung des Ersten Gesetzes'), head('g1', 'Artikel 1'), changes, abs('1. § 5 entfällt.', 'novao2')).map((g) => g.article)).toEqual(['Artikel 1'])
  })

  it('leaves the next division\'s heading out of the Artikel above it, and an Anlage in', () => {
    const texts = print(head('g1', 'Artikel 1'), abs('Erstens.'), head('g1', 'Schlussbestimmungen'), head('g1', 'Artikel 2'), abs('Zweitens.'), head('anlage', 'Anlage 1')).map((g) => g.units[0]!.text)
    expect(texts).toEqual(['Erstens.', 'Zweitens. Anlage 1'])
  })

  it.each([
    ['a division\'s heading', '1. Die Überschrift des 2. Abschnitts lautet:', head('g1min', '„2. Abschnitt<br />Verfahren“'), 'Die Überschrift des 2. Abschnitts lautet: "2. Abschnitt Verfahren"'],
    ['a division\'s heading with the note on it', '1. Vor § 5 wird eingefügt:', head('g1', '„2. Abschnitt') + head('para', '(Verfassungsbestimmung)“'), 'Vor § 5 wird eingefügt: "2. Abschnitt (Verfassungsbestimmung)"'],
    ['a line of the table of contents', '1. Im Inhaltsverzeichnis lautet der Eintrag zu § 5:', '<inhaltsvz typ="eintrag">„§ 5 Verfahren“</inhaltsvz>', 'Im Inhaltsverzeichnis lautet der Eintrag zu § 5: "§ 5 Verfahren"'],
    ['the law\'s title', '1. Der Titel lautet:', head('titel', '„Zweites Gesetz“'), 'Der Titel lautet: "Zweites Gesetz"'],
    ['a §\'s heading, its marks off as a comparison takes them', '1. Nach § 5 wird eingefügt:', head('para', '„§ 5a<br />Neues“') + abs('Erstens.'), 'Nach § 5 wird eingefügt: § 5a Neues Erstens.'],
    ['a § whose number RIS sets apart (Wien)', '1. Nach § 5 wird eingefügt:', abs('<gldsym>„§ 5a.</gldsym> Neu.“'), 'Nach § 5 wird eingefügt: "§ 5a. Neu."'],
  ])('prints what an instruction quotes: %s', (_what, instruction, quoted, text) => {
    expect(print(changes, abs(instruction, 'novao1'), quoted, abs('2. § 6 entfällt.', 'novao2'))[0]!.units.map((u) => u.text)).toEqual([text, '§ 6 entfällt.'])
  })
})

/**
 * The parts not read, by faults: a heading the reader takes for none (a
 * type and a form no Land uses), which the witness sees all the same.
 */
describe('what of it was not read', () => {
  const lost = (n: number) => `<ueberschrift typ="erll">§ ${n}. Titel<br />Untertitel</ueberschrift>`

  it('is nothing where every § and every Artikel is there', () => {
    expect(lgblReading(doc(head('g1', 'Artikel I'), enacting, head('para', '§ 1<br />Ziele'), abs('Erstens.'), head('g1', 'Artikel II'), abs('In Kraft.'))).unread).toEqual([])
  })

  it('names a § by its number, and by its Artikel', () => {
    expect(lgblReading(doc(enacting, head('para', '§ 1<br />Ziele'), abs('Erstens.'), lost(2), abs('Zweitens.'))).unread).toEqual([{ article: null, id: '§2' }])
    expect(lgblReading(doc(head('g1', 'Artikel I'), abs('Erstens.'), head('g1', 'Artikel II'), head('para', '§ 1<br />Ziele'), abs('Erstens.'), lost(2), abs('Zweitens.'))).unread).toEqual([{ article: 'Artikel II', id: '§2' }])
  })

  it('names a § and an Artikel whose text stands in an element the parser does not know', () => {
    const unread = (below: string) => lgblReading(doc(head('g1', 'Artikel I'), head('para', '§ 1<br />Ziele'), abs('Erstens.'), head('para', '§ 2<br />Karte'), below, head('g1', 'Artikel II'), below)).unread
    expect(unread('<neu>Zweitens.</neu>')).toEqual([{ article: 'Artikel I', id: '§2' }, { article: 'Artikel II', id: null }])
    expect(unread('')).toEqual([])
  })

  it('names no § a Novelle quotes', () => {
    expect(lgblReading(doc(changes, abs('1. Nach § 5 werden eingefügt:', 'novao1'), head('para', '„§ 5a<br />Neu'), abs('Erstens.'), head('para', '§ 5b<br />Neuer'), abs('Zweitens.“'))).unread).toEqual([])
  })
})
