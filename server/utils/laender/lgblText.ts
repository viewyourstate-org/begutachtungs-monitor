/**
 * A Landesgesetzblatt read once for all who need it: its units for a
 * comparison, its whole text for the law's own page, Artikel by Artikel, and
 * what of it was not read (26.12.2026).
 *
 * PURE MODULE — the XML comes in as text.
 *
 * A comparison needs the §§ and the instructions. A page that prints the law
 * needs the rest too: „Artikel II Dieses Gesetz
 * tritt am 1. Jänner 2027 in Kraft." has neither, and 102 of the 775 cached
 * Landesgesetzblätter hold such an Artikel; a law of one sentence has not
 * even an Artikel (Salzburg LGBl. Nr. 40/2022).
 */
import type { LandLawDetail, LandLawUnread } from '#shared/types'
import { novaoNumber, type LawUnit, type TextBlock } from '../lawtext/lawUnits'
import { stripQuotes } from '../lawtext/normalize'
import { articleDesignation, lgblBlocks, namedInHeadings, unitsOfLgbl } from './lgblUnits'

type TextGroup = NonNullable<LandLawDetail['text']>[number]

/** The line above the law's first sentence: „Der Salzburger Landtag hat beschlossen:". */
const ENACTING_RE = /\b(?:beschlossen|verordnet)\s*:$/

/** „Artikel I – Änderung des …" where the Artikel has a title of its own, its number alone where it has none. */
const groupTitle = (number: string | null, title: string | null): string | null =>
  (number && title && title !== number ? `${number} – ${title}` : number)

const joined = (blocks: readonly TextBlock[]): string => blocks.map((b) => b.text).join(' ').trim()

/** The heading of the next division („2. Abschnitt") stands behind an Artikel's last sentence and is not its text; an Anlage's is. */
const isNextDivision = ({ kind, cls }: TextBlock): boolean => kind === 'section' && cls !== 'ueberschrift/anlage'

/** An Artikel, or what stands before the first: its blocks, and the units that open in it, each with the place of its first block. */
interface Part {
  blocks: TextBlock[]
  units: { unit: LawUnit; at: number }[]
}

/** Whether a block opens a unit: the segmenter keeps a §'s first block, and copies an instruction's without its number. */
function opens(block: TextBlock, { id, blocks: [first] }: LawUnit): boolean {
  if (block === first) return true
  const isInstruction = first!.kind === 'novao' && block.text.endsWith(first!.text)
  return isInstruction && (block.text === first!.text || id.replace('#dup', '') === `Z${novaoNumber(block.text)}`)
}

/** The document cut at its Artikel; units and blocks stand in the same order. */
function partsOf(blocks: readonly TextBlock[], units: readonly LawUnit[]): Part[] {
  const parts: Part[] = [{ blocks: [], units: [] }]
  let next = 0
  for (const block of blocks) {
    if (block.kind === 'article') parts.push({ blocks: [], units: [] })
    const part = parts.at(-1)!
    if (units[next] && opens(block, units[next]!)) part.units.push({ unit: units[next++]!, at: part.blocks.length })
    part.blocks.push(block)
  }
  return parts
}

/**
 * What a part says before its first § or instruction, under its own heading:
 * the Präambel of the Burgenland Jagdgesetz (LGBl. Nr. 24/2017), a first
 * sentence of Wien's LGBl. Nr. 40/2023, Artikel III. The clause that opens
 * the instructions („… wird wie folgt geändert:") says nothing of its own.
 */
function openingText(before: readonly TextBlock[]): TextGroup['units'] {
  const isText = (b: TextBlock): boolean => b.kind === 'abs' && !b.text.endsWith(':')
  const text = joined(before.filter(isText))
  const heading = before.slice(0, before.findIndex(isText)).findLast((b) => b.kind === 'para_head')
  return text ? [{ id: null, heading: heading?.text ?? null, text }] : []
}

/**
 * All that stands from an instruction to the next, also what it quotes of
 * headings: a line of the table of contents, the heading of a division, a
 * law's title, a §'s own number where RIS sets it apart. A comparison leaves
 * them out on both sides; on the page „Die Überschrift des 2. Abschnittes
 * lautet:" ended there (26.12.2026).
 */
function instructionText(first: TextBlock, below: readonly TextBlock[]): string {
  const said = below.map(({ kind, gld, text }) => (kind === 'para_head' ? stripQuotes(text) : gld ? `${gld} ${text}` : text))
  return [first.text, ...said].join(' ').trim()
}

/** A part of §§ or instructions. An instruction's heading is its own first line, which its text repeats. */
function unitGroup({ blocks, units }: Part): TextGroup {
  const { articleNumber, article } = units[0]!.unit
  return {
    article: groupTitle(articleNumber, article),
    units: [
      ...openingText(blocks.slice(0, units[0]!.at)),
      ...units.map(({ unit: { id, heading, text, blocks: [first] }, at }, i) => (id.startsWith('§')
        ? { id, heading, text }
        : { id, heading: null, text: instructionText(first!, blocks.slice(at + 1, units[i + 1]?.at)) })),
    ],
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

/** A group of the page beside the Artikel it stands for, which its title does not tell apart from a name. */
interface ReadArticle {
  article: string | null
  group: TextGroup
}

/** What the page prints of a part; null where it says nothing, and for what stands before the first Artikel: the law's title and its enacting line. */
function readArticle(part: Part, alone: boolean): ReadArticle | null {
  const heading = part.blocks[0]?.kind === 'article' ? part.blocks[0].text : null
  const group = part.units.length ? unitGroup(part) : alone || heading ? plainGroup(part.blocks) : null
  return group && { article: heading && articleDesignation(heading), group }
}

/** What the headings name and the page lacks: a § by its number, an Artikel as a whole where nothing of it was read. */
function unreadIn(xml: string, read: readonly ReadArticle[]): LandLawUnread[] {
  const open = [...read]
  return namedInHeadings(xml).flatMap(({ article, paragraphs }): LandLawUnread[] => {
    const at = open.findIndex((r) => r.article === article)
    if (at < 0 && article) return [{ article, id: null }]
    const ids = at < 0 ? [] : open.splice(at, 1)[0]!.group.units.filter((u) => u.text).map((u) => u.id)
    return paragraphs.filter((id) => !ids.includes(id)).map((id) => ({ article, id }))
  })
}

/** What a Landesgesetzblatt says, read once from its RIS XML. */
export interface LgblReading {
  /** The §§ and instructions, for a comparison. */
  units: LawUnit[]
  /** The whole text, for the law's page. */
  text: TextGroup[]
  /** The parts of it that were not read. */
  unread: LandLawUnread[]
}

export function lgblReading(xml: string): LgblReading {
  const blocks = lgblBlocks(xml)
  const units = unitsOfLgbl(blocks)
  const parts = partsOf(blocks, units)
  const read = parts.flatMap((part) => readArticle(part, parts.length === 1) ?? [])
  return { units, text: read.map((r) => r.group), unread: unreadIn(xml, read) }
}
