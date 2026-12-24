/**
 * Steiermark's side-by-side Textgegenüberstellung, „Geltende Fassung" |
 * „Vorgeschlagene Fassung" (23.12.2026): the Bund's template, read by the
 * Bund's reader (`annex/annexPdf.ts`) as Salzburg's is. The survey of
 * 24.11.2026 saw five documents, all in one column and in colour
 * (`landTguColour.ts`), and none of this form: 29 of the 36 documents of the
 * XIX. period (since 2025) have it, none of 21 older ones. What the Bund's
 * reader has to be told of it:
 *
 * A § STANDS ALONE ON ITS LINE, centred in its column, without a full stop,
 * and its heading below it. „§ 5 Rechte an Fischwässern" on one line is the
 * table of contents, which most of these documents print, or a citation;
 * read as §§, its entries ran into the §§ themselves and RIS confirmed none
 * of them (Fischereigesetz, 22.05.2025: 22 of 40 §§).
 *
 * A DIVISION'S HEADING STANDS ABOVE THE § and says where in the law it is:
 * „2. Abschnitt Landesarchiv" over § 4, with § 3, where that division opens,
 * left out. RIS prints a division over its first § only, so the same line in
 * both columns is taken for orientation and not as the §'s text. The same
 * where the § below is left out too: „[…]", then the names of the divisions
 * passed over, then „[…]" (Raumordnungsgesetz, 08.08.2025, § 14).
 */
import type { AnnexPage } from '../annex/annexPdf'
import type { ColumnRow } from './landTgu'

/** The two columns' items of a page. */
const columnsOf = (page: AnnexPage): AnnexPage['items'][] => [page.items.filter((i) => i.x < page.width / 2), page.items.filter((i) => i.x >= page.width / 2)]

/**
 * The pages as the Bund's reader takes them: a designation that is all of
 * its column's line gets the full stop that opens a § there („§ 64" →
 * „§ 64."); one with text beside it stays as it is and opens none.
 */
export function stmkColumnPages(pages: readonly AnnexPage[]): AnnexPage[] {
  return pages.map((page) => {
    const swap = new Map<AnnexPage['items'][number], AnnexPage['items'][number] | null>()
    for (const column of columnsOf(page)) {
      const inked = column.filter((i) => i.text.trim() !== '')
      for (const sign of inked) {
        if (!sign.text.trim().startsWith('§') || swap.has(sign)) continue
        const line = inked.filter((i) => Math.abs(i.y - sign.y) < 2).sort((a, b) => a.x - b.x)
        const number = /^§(\d+[a-z]*)$/.exec(line.map((i) => i.text).join('').replace(/\s+/g, ''))?.[1]
        if (!number) continue
        const last = line.at(-1)!
        for (const i of line) swap.set(i, null)
        swap.set(line[0]!, { ...line[0]!, width: last.x + last.width - line[0]!.x, text: `§ ${number}.` })
      }
    }
    return { ...page, items: page.items.flatMap((i) => (swap.has(i) ? (swap.get(i) ? [swap.get(i)!] : []) : [i])) }
  })
}

/** A column's text of a § in two: what stands above its designation, and the § from its designation on. */
function atDesignation(text: string): [above: string, rest: string] {
  const at = /§\s*\d+[a-z]*\./.exec(text)?.index ?? 0
  return [text.slice(0, at).replace(/\s+/g, ' ').trim(), text.slice(at)]
}

/** After an omission, the headings of divisions whose §§ are left out — up to the column's end, and with no Absatz of a § in it. */
const DIVISIONS_AFTER_OMISSION_RE = /(?<=(?:…|\.\.\.)\]?)\s+(?:(?:\d+[a-z]?|[IVXL]+)\.\s*(?:Teil|Hauptstück|Abschnitt|Unterabschnitt)|(?:Teil|Hauptstück|Abschnitt|Unterabschnitt)\s+(?:\d+|[IVXL]+)[a-z]?)(?=\s)(?!.*\(\d).*$/su

/** Both columns without those headings, where they print the same ones. */
function withoutDivisionsAfter(old: string, proposed: string): [string, string] {
  const [a, b] = [old, proposed].map((t) => DIVISIONS_AFTER_OMISSION_RE.exec(t))
  return a && b && a[0].replace(/\s+/g, ' ').trim() === b[0].replace(/\s+/g, ' ').trim() ? [old.slice(0, a.index), proposed.slice(0, b.index)] : [old, proposed]
}

/**
 * The rows without what stands above a § and is not its text: the division's
 * heading both columns print alike, the divisions passed over after it, and
 * the table of contents. A heading the columns print differently stays: the
 * draft changes or adds the division.
 */
export function withoutOrientation(rows: readonly ColumnRow[]): ColumnRow[] {
  return rows.map((r) => {
    if (r.kind !== 'pair' || !r.para) return r
    const [current, right] = withoutDivisionsAfter(r.current, r.proposed)
    const [aboveOld, old] = atDesignation(current)
    const [aboveNew, proposed] = atDesignation(right)
    const contents = (above: string) => /^Inhaltsverzeichnis\b/i.test(above)
    if (aboveOld === aboveNew) return { ...r, current: old, proposed }
    return { ...r, current: contents(aboveOld) ? old : current, proposed: contents(aboveNew) ? proposed : right }
  })
}
