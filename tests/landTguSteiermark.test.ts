import { describe, expect, it } from 'vitest'
import { parseAnnexPdf, type AnnexPage } from '../server/utils/annex/annexPdf'
import { columnParagraphs, type ColumnRow } from '../server/utils/laender/landTgu'
import { stmkColumnPages, withoutOrientation } from '../server/utils/laender/landTguSteiermark'

/**
 * Steiermark's two columns (23.12.2026), in the geometry its documents have:
 * a landscape page 842 pt wide, the columns from 88 to 417 and from 424 to
 * 753, each designation centred and alone on its line, the heading below it.
 */
const LEFT = { from: 88, to: 417 }
const RIGHT = { from: 424, to: 753 }
type Item = AnnexPage['items'][number]
const run = (text: string, x: number, y: number, width = text.length * 5): Item => ({ text, x, y, width, height: 10 } as Item)
const centred = (text: string, y: number, column: typeof LEFT) => run(text, (column.from + column.to) / 2 - text.length * 2.5, y)
/** A paragraph set to the column's measure, 64 characters to a line. */
const body = (text: string, y: number, column: typeof LEFT) => {
  const lines = text.match(/.{1,64}(?:\s|$)/g) ?? []
  return lines.map((l, i) => run(l.trim(), column.from, y - i * 11, i === lines.length - 1 ? l.trim().length * 5 : column.to - column.from))
}
const both = (of: (column: typeof LEFT) => Item[]) => [...of(LEFT), ...of(RIGHT)]
const page = (own: Item[]): AnnexPage => {
  const items = [run('Geltende Fassung', 215, 520), run('Vorgeschlagene Fassung', 540, 520), ...own]
  return { width: 842, items, geometry: { runs: items.length, offTurn: 0, skewed: 0 } }
}
const textsOf = (p: AnnexPage) => p.items.map((i) => i.text)

describe('stmkColumnPages', () => {
  it('gives a designation alone on its column\'s line the full stop that opens a §', () => {
    const [p] = stmkColumnPages([page(both((c) => [centred('§ 8', 480, c)]))])
    expect(textsOf(p!).filter((t) => t.startsWith('§'))).toEqual(['§ 8.', '§ 8.'])
  })

  it('takes a designation set in several runs as one', () => {
    const [p] = stmkColumnPages([page([run('§', 240, 480, 5), run(' ', 245, 480, 3), run('9', 248, 480, 5), run('b', 253, 480, 5)])])
    const inked = p!.items.slice(2).filter((i) => i.text.trim() !== '')
    expect(inked).toEqual([expect.objectContaining({ text: '§ 9b.', x: 240, width: 18 })])
  })

  it('opens no § at a line of the table of contents or a citation', () => {
    const contents = [run('§ 5', 88, 480), run('Rechte an Fischwässern', 130, 480), run('§ 12 Abs. 1 und § 13 Abs. 3 mit dem der Kundmachung folgenden', 424, 480)]
    const [p] = stmkColumnPages([page(contents)])
    expect(textsOf(p!).slice(2)).toEqual(contents.map((i) => i.text))
  })
})

const pair = (current: string, proposed: string, over: Partial<ColumnRow> = {}): ColumnRow => ({ kind: 'pair', law: null, heading: null, para: '§ 4.', current, proposed, changed: true, ...over })

describe('withoutOrientation', () => {
  it('drops a division\'s heading both columns print over the §', () => {
    const [r] = withoutOrientation([pair('2. Abschnitt Landesarchiv § 4. Qualifikation (1) Alt.', '2. Abschnitt Landesarchiv § 4. Qualifikation (1) Neu.')])
    expect([r!.current, r!.proposed]).toEqual(['§ 4. Qualifikation (1) Alt.', '§ 4. Qualifikation (1) Neu.'])
  })

  it('keeps a heading the draft changes, and one over a § it adds', () => {
    const changed = pair('5. Abschnitt Beiträge zu Lehrgängen § 4. (1) Alt.', '5. Abschnitt Beiträge § 4. (1) Neu.')
    const added = pair('', 'XI. Abschnitt Sondervorschriften § 4. Verfahren (1) Neu.')
    expect(withoutOrientation([changed, added])).toEqual([changed, added])
  })

  it('drops the table of contents, whose entries the draft may change', () => {
    const [r] = withoutOrientation([pair('Inhaltsverzeichnis § 1 Ziel § 4 Zweck § 4. (1) Alt.', 'Inhaltsverzeichnis § 1 Ziel § 4 Aufgaben § 4. (1) Neu.')])
    expect([r!.current, r!.proposed]).toEqual(['§ 4. (1) Alt.', '§ 4. (1) Neu.'])
  })

  it('drops the divisions passed over after an omission, where both columns print them', () => {
    const tail = ' […] 3. Teil Örtliche Raumordnung 2. Abschnitt Örtliches Entwicklungskonzept […]'
    const [r] = withoutOrientation([pair(`§ 4. Verfahren (1) Alt.${tail}`, `§ 4. Verfahren (1) Neu.${tail}`)])
    expect([r!.current, r!.proposed]).toEqual(['§ 4. Verfahren (1) Alt. […]', '§ 4. Verfahren (1) Neu. […]'])
  })

  it('keeps them where the columns differ, or an Absatz follows', () => {
    const differ = pair('§ 4. (1) Alt. … 3. Teil Raumordnung', '§ 4. (1) Neu. … 3. Teil Raumplanung')
    const goesOn = pair('§ 4. (1) … 3. Teil der Prüfung ist (2) Alt.', '§ 4. (1) … 3. Teil der Prüfung ist (2) Alt.')
    expect(withoutOrientation([differ, goesOn])).toEqual([differ, goesOn])
  })
})

describe('Steiermark\'s two columns through the Bund\'s reader', () => {
  const absatz = '(1) Die Bewerberin oder der Bewerber hat die für die Aufgaben erforderliche Eignung durch ein Zeugnis nachzuweisen, das nicht älter ist als'
  const read = (items: Item[], laws = ['Steiermärkisches Beispielgesetz']) =>
    columnParagraphs(withoutOrientation(parseAnnexPdf(stmkColumnPages([page(items)]), [], { headingsCentred: true, cutAtGaps: true, hyphensByWord: true }).rows.map((r) => ({ kind: r.kind, law: r.law, heading: r.heading, para: r.para, current: r.current, proposed: r.proposed, changed: r.change !== 'unchanged' }))), laws)

  it('reads a § with its heading below the designation, and no § out of the table of contents', () => {
    const got = read([
      ...both((c) => [centred('Inhaltsverzeichnis', 495, c), run('§ 1 Ziel', c.from, 482), run('§ 4 Qualifikation', c.from, 470), centred('2. Abschnitt', 440, c), centred('Landesarchiv', 426, c), centred('§ 4', 400, c), centred('Qualifikation', 386, c)]),
      ...body(`${absatz} zwei Jahre.`, 370, LEFT),
      ...body(`${absatz} ein Jahr.`, 370, RIGHT),
    ])
    expect(got.map((p) => p.number)).toEqual(['4'])
    expect(got[0]!.old.join(' ')).toBe(`Qualifikation ${absatz} zwei Jahre.`)
    expect(got[0]!.neu.join(' ')).toBe(`Qualifikation ${absatz} ein Jahr.`)
  })
})
