/**
 * The whole text of a Landesgesetzblatt for the law's own page, Artikel by
 * Artikel, and what of it was not read (26.12.2026).
 *
 * PURE MODULE — the XML comes in as text.
 *
 * `lgblUnits` answers what a comparison needs, the §§ and the instructions.
 * A page that prints the law needs the rest too: „Artikel II Dieses Gesetz
 * tritt am 1. Jänner 2027 in Kraft." has neither, and 102 of the 775 cached
 * Landesgesetzblätter hold such an Artikel; a law of one sentence has not
 * even an Artikel (Salzburg LGBl. Nr. 40/2022).
 */
import type { LandLawDetail, LandLawUnread } from '#shared/types'
import { segmentUnits, type LawUnit, type TextBlock } from '../lawtext/lawUnits'
import { parseRisXml } from '../lawtext/risXml'
import { lgblByArticle, namedInHeadings } from './lgblUnits'

type TextGroup = NonNullable<LandLawDetail['text']>[number]

/** The line above the law's first sentence: „Der Salzburger Landtag hat beschlossen:". */
const ENACTING_RE = /\b(?:beschlossen|verordnet)\s*:$/

/** „Artikel I – Änderung des …" where the Artikel has a title of its own, its number alone where it has none. */
const groupTitle = (number: string | null, title: string | null): string | null =>
  (number && title && title !== number ? `${number} – ${title}` : number)

const joined = (blocks: readonly TextBlock[]): string => blocks.map((b) => b.text).join(' ').trim()

/** The heading of the next division („2. Abschnitt") stands behind an Artikel's last sentence and is not its text; an Anlage's is. */
const isNextDivision = ({ kind, cls }: TextBlock): boolean => kind === 'section' && cls !== 'ueberschrift/anlage'

/**
 * What a part says before its first § or instruction, under its own heading:
 * the Präambel of the Burgenland Jagdgesetz (LGBl. Nr. 24/2017), a first
 * sentence of Wien's LGBl. Nr. 40/2023, Artikel III. The clause that opens
 * the instructions („… wird wie folgt geändert:") says nothing of its own.
 */
function openingText(blocks: readonly TextBlock[]): TextGroup['units'] {
  const before = blocks.slice(0, blocks.findIndex((b) => b.kind === 'novao' || b.gld))
  const isText = (b: TextBlock): boolean => b.kind === 'abs' && !b.text.endsWith(':')
  const text = joined(before.filter(isText))
  const heading = before.slice(0, before.findIndex(isText)).findLast((b) => b.kind === 'para_head')
  return text ? [{ id: null, heading: heading?.text ?? null, text }] : []
}

/** A part of §§ or instructions. */
function unitGroup(blocks: readonly TextBlock[], units: readonly LawUnit[]): TextGroup {
  const { articleNumber, article } = units[0]!
  return {
    article: groupTitle(articleNumber, article),
    // An instruction's heading is its own first line, which its text repeats.
    units: [...openingText(blocks), ...units.map((u) => ({ id: u.id, heading: u.id.startsWith('§') ? u.heading : null, text: u.text.trim() }))],
  }
}

/** A part without a § or an instruction, as one entry: an Artikel, or the law where it has none. Null where it says nothing. */
function plainGroup(blocks: readonly TextBlock[]): TextGroup | null {
  const article = blocks[0]?.kind === 'article' ? blocks[0].text : null
  const title = article && blocks[1]?.kind === 'section' ? blocks[1].text : null
  const from = article ? (title ? 2 : 1) : blocks.findIndex((b) => ENACTING_RE.test(b.text)) + 1
  if (!from) return null
  const said = blocks.slice(from).filter((b) => b.kind !== 'toc')
  const text = joined(said.slice(0, said.findLastIndex((b) => !isNextDivision(b)) + 1))
  return text ? { article: groupTitle(article, title), units: [{ id: null, heading: null, text }] } : null
}

const designation = (article: string | null): string | null => /^Artikel\s+[\dIVXLC]+[a-z]?/.exec(article ?? '')?.[0] ?? null

/** What the headings name and the groups lack: a § by its number, an Artikel as a whole where nothing of it was read. */
function unreadIn(xml: string, groups: readonly TextGroup[]): LandLawUnread[] {
  const open = [...groups]
  return namedInHeadings(xml).flatMap(({ article, paragraphs }): LandLawUnread[] => {
    const at = open.findIndex((g) => designation(g.article) === article)
    if (at < 0 && article) return [{ article, id: null }]
    const read = at < 0 ? [] : open.splice(at, 1)[0]!.units.filter((u) => u.text).map((u) => u.id)
    return paragraphs.filter((id) => !read.includes(id)).map((id) => ({ article, id }))
  })
}

/**
 * What a Novelle quotes behind its first instruction, all of it as text: a
 * line of the table of contents, the heading of a division, a law's title,
 * a §'s own number where RIS sets it apart. A comparison leaves them out on
 * both sides; on the page „Die Überschrift des 2. Abschnittes lautet:"
 * ended there (26.12.2026).
 */
function withQuotedHeadings(blocks: readonly TextBlock[]): TextBlock[] {
  const first = blocks.findIndex((b) => b.kind === 'novao')
  const isDropped = ({ kind, gld }: TextBlock): boolean => kind === 'toc' || kind === 'section' || kind === 'title' || gld !== null
  return blocks.map((b, i) => (first >= 0 && i > first && isDropped(b) ? { ...b, kind: 'ziff', gld: null, text: b.gld ? `${b.gld} ${b.text}` : b.text } : b))
}

/** The text of a Landesgesetzblatt and the parts of it that were not read, from its RIS XML. */
export function lgblText(xml: string): { text: TextGroup[]; unread: LandLawUnread[] } {
  const parts = lgblByArticle(xml).map(parseRisXml)
  const groups = parts.flatMap((blocks) => {
    const units = segmentUnits(withQuotedHeadings(blocks))
    // What stands before the first Artikel is the law's title and its enacting line, unless the law has no Artikel.
    const plain = units.length || (parts.length > 1 && blocks[0]?.kind !== 'article') ? null : plainGroup(blocks)
    return units.length ? [unitGroup(blocks, units)] : plain ? [plain] : []
  })
  return { text: groups, unread: unreadIn(xml, groups) }
}
