/**
 * A Land's draft against its Kundmachung, § by § (22.10.2026): the draft
 * from the Land's PDF (`draftPdfLaw`), the Kundmachung from the
 * Landesgesetzblatt's RIS XML, and the comparison the Bund's drafts use
 * (`diffLawUnits`).
 *
 * PURE MODULE — the units come in as read (`draftPdfLaw.ts` for a PDF,
 * `lgblUnits.ts` for the XML).
 *
 * One adjustment, on the Land's path only: quote marks are dropped on both
 * sides after the units are cut, and a compound split at a line end is
 * closed up. The PDF has „§ 5 where the XML keeps the opening quote in an
 * element the parser leaves out; compared as they come, every quoted § read
 * as changed.
 */
import type { LawDiffUnit } from '#shared/types'
import { articlePairs, diffAtSamePlace, namesNoLaw } from '../diff/lawDiff'
import { segmentUnits, type LawUnit } from '../lawtext/lawUnits'
import { lawBlocksFromPdfPages } from './draftPdfLaw'
import { printedPowers } from './raisedPowers'

/* Double quotes, and the single inner ones Salzburg nests („‚erneuerbare
   Energie‘"); not the apostrophe ’, which is part of a word. */
const QUOTES_RE = /[„“”"»«‚‘]/g

/* Quotes out, and a compound split at a line end closed up again
   („Median- Entgelthöhe" in the XML): a hyphen, a space, a capital. „Land-
   und Forstwirtschaft" keeps its space — the next word is lower case.
   Exported as `comparedText`: a unit's `fromText`/`toText` is this of its
   text, which is how the comparison finds a unit as read again
   (`announcedText.ts`). */
function clean(text: string): string {
  return printedPowers(text).replace(QUOTES_RE, '').replace(/(\p{L})- (?=\p{Lu})/gu, '$1-').replace(/\s*&\s*/g, '&')
    // One bullet glyph („•" in the PDF, „●" in RIS), and no image path RIS
    // leaves in the text of a table („/Dokumente/LgblAuth/…/image002.jpg").
    .replace(/[•●▪◦]/g, '•').replace(/\S*\/Dokumente\/\S+\.(?:jpe?g|png|gif)\b/gi, ' ').replace(/\s+/g, ' ').trim()
}

export const comparedText = clean

/* The Artikel names too: RIS writes „Artikel\u00a0I" with a no-break
   space, the PDF „Artikel I" — equal to the eye, not to the map the units
   are grouped by, so an untitled Artikel paired by number held no unit
   (Salzburg 29779). */
const sameSpaces = (s: string | null) => (s === null ? null : s.replace(/\s+/g, ' ').trim())

const ROMAN: readonly [number, string][] = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
function roman(n: number): string {
  let out = ''
  for (const [value, digits] of ROMAN) while (n >= value) { out += digits; n -= value }
  return out
}
const ARABIC_ARTICLE_RE = /^(Art(?:ikel|\.)\s*)(\d{1,2})(?!\d)/
const romanArticle = (s: string | null) => (s === null ? null : s.replace(ARABIC_ARTICLE_RE, (_m, art: string, n: string) => `${art}${roman(Number(n))}`))

/**
 * One numbering for the Artikel: the Land's PDFs write „Artikel 1", the
 * Landesgesetzblatt „Artikel I" (Salzburg 32923, 23.10.2026). Paired as they
 * came, no Artikel met its partner — not by name, not by number — and the
 * comparison of two identical texts read as two texts with nothing in common.
 * Roman, as RIS prints them.
 */
function romanArticles(units: readonly LawUnit[]): LawUnit[] {
  return units.map((u) => ({ ...u, article: romanArticle(u.article), articleNumber: romanArticle(u.articleNumber) }))
}

function unquoted(units: LawUnit[]): LawUnit[] {
  return units.map((u) => ({
    ...u,
    article: sameSpaces(u.article),
    articleNumber: sameSpaces(u.articleNumber),
    text: clean(u.text),
    blocks: u.blocks.map((b) => ({ ...b, text: clean(b.text) })),
  }))
}

/** The draft's units, from its PDF's pages; null where no legal text was found. */
export function landDraftUnits(pages: readonly string[]): LawUnit[] | null {
  const blocks = lawBlocksFromPdfPages(pages)
  return blocks ? segmentUnits(blocks) : null
}

/** Half of an Artikel's instructions, word for word, in the other: the same law. */
const SAME_CONTENT_SHARE = 0.5

/**
 * The Artikel the names do not pair, paired by what they say (23.10.2026):
 * a draft of one law carries no Artikel, and the Vorlage made a package of
 * it — 33388, whose Artikel I is the draft word for word and Artikel II–IV
 * are laws the Land added. Neither title nor number nor § address pairs
 * the draft's single text with „Artikel I", and the comparison said the two
 * had nothing in common. An Artikel still unpaired goes to the unpaired one
 * that holds at least half of its instructions word for word, and the most.
 *
 * An instruction counts as word for word where its whole text is, or its
 * instruction line without the quoted text (`heading`, 19.11.2026): the new
 * text of a draft and its Kundmachung differ in what the Kundmachung fills
 * in („LGBl Nr …/2025" → „126/2025") and in typesetting („–" for „-"). Sbg
 * 33358 prints no „Artikel I"; its three instructions matched one of three
 * by whole text and stood as removed and inserted beside an Artikel I that
 * holds them, once the Kundmachung's Artikel II was read as well.
 */
function landArticlePairs(from: readonly LawUnit[], to: readonly LawUnit[]): { from: string | null; to: string | null }[] {
  const pairs = contentOverNumber(articlePairs(from, to), from, to)
  // `articlePairs` returns what it paired; the rest of the earlier text's
  // Artikel stand unpaired — which `packageChanges` reports as dropped.
  const paired = new Set(pairs.map((p) => p.from))
  for (const article of new Set(from.map((u) => u.article))) if (!paired.has(article)) pairs.push({ from: article, to: null })
  const used = new Set<string | null>(pairs.map((p) => p.to).filter((a) => a !== null))
  const textsOf = (units: readonly LawUnit[], article: string | null) =>
    new Set(units.filter((u) => u.article === article).map((u) => clean(u.text).toLowerCase()))
  const headsOf = (units: readonly LawUnit[], article: string | null) =>
    new Set(units.filter((u) => u.article === article && u.heading).map((u) => clean(u.heading!).toLowerCase()))
  /** Each unit's whole text and instruction line, for the share below. */
  const linesOf = (units: readonly LawUnit[], article: string | null) =>
    [...new Map(units.filter((u) => u.article === article).map((u) => [clean(u.text).toLowerCase(), u.heading ? clean(u.heading).toLowerCase() : null] as const))]
  const open = [...new Set(to.map((u) => u.article))].filter((a) => !used.has(a))
  for (const p of pairs) {
    if (p.to !== null) continue
    const mine = linesOf(from, p.from)
    if (!mine.length) continue
    let best: { article: string | null; share: number } | null = null
    for (const article of open) {
      if (used.has(article)) continue
      const theirs = textsOf(to, article)
      const theirHeads = headsOf(to, article)
      let hits = 0
      for (const [text, head] of mine) if (theirs.has(text) || (head !== null && theirHeads.has(head))) hits++
      const share = hits / mine.length
      if (share >= SAME_CONTENT_SHARE && (!best || share > best.share)) best = { article, share }
    }
    if (best) {
      p.to = best.article
      used.add(best.article)
    }
  }
  return pairs
}

/**
 * The Artikel pairs without the number's guesses that the content refutes
 * (26.12.2026). Vorarlberg's Artikel carry no title: where the Vorlage took
 * one out of the package, every later one moved up a number and was held
 * against its neighbour, and 35 provisions of 30112569 stood as new or gone
 * that both texts hold word for word. The §§ check of `articlePairs` does not
 * see it (small Artikel share a § by chance, and a bare numeral of three
 * letters, „Artikel XXI", pairs as a title).
 *
 * Refuted only by an Artikel that is the same law from BOTH sides: half of
 * the instructions of each stand in the other, word for word. One side alone
 * is no proof here: the single instruction of a small Artikel („Der § 5
 * entfällt.") stands in a large one of another law as well. Nor is the line
 * without the quoted text: „Der § 2 Abs. 1 lautet:" stands in any law. It
 * speaks for the number's own pair only.
 */
function contentOverNumber(named: ReturnType<typeof articlePairs>, from: readonly LawUnit[], to: readonly LawUnit[]): { from: string | null; to: string | null }[] {
  const guessed = named.filter((p) => p.via === 'number' || (p.via !== 'only' && namesNoLaw(p.from) && namesNoLaw(p.to)))
  const pairs = named.filter((p) => !guessed.includes(p)).map((p) => ({ from: p.from, to: p.to }))
  if (!guessed.length) return pairs
  const usedFrom = new Set(pairs.map((p) => p.from))
  const usedTo = new Set(pairs.map((p) => p.to))
  const numberOf = new Map(guessed.map((p) => [p.from, p.to]))
  const theirs = instructionsByArticle(to)
  const same = [...instructionsByArticle(from)].filter(([article]) => !usedFrom.has(article))
    .flatMap(([a, mine]) => [...theirs].filter(([article]) => !usedTo.has(article))
      .map(([b, other]) => {
        const byLine = numberOf.has(a) && numberOf.get(a) === b
        return { from: a, to: b, share: Math.min(shareIn(mine, other, byLine), shareIn(other, mine, byLine)) }
      }))
    .filter((p) => p.share >= SAME_CONTENT_SHARE)
    // The larger share first; on a tie the pair the number made as well.
    .sort((p, q) => q.share - p.share || Number(numberOf.get(q.from) === q.to) - Number(numberOf.get(p.from) === p.to))
  for (const p of [...same, ...guessed]) {
    if (usedFrom.has(p.from) || usedTo.has(p.to)) continue
    pairs.push({ from: p.from, to: p.to })
    usedFrom.add(p.from)
    usedTo.add(p.to)
  }
  return pairs
}

/** Per Artikel its instructions: the whole text, each with its line without the quoted text. */
function instructionsByArticle(units: readonly LawUnit[]): Map<string | null, Map<string, string | null>> {
  const out = new Map<string | null, Map<string, string | null>>()
  for (const u of units) {
    const known = out.get(u.article) ?? new Map<string, string | null>()
    out.set(u.article, known.set(clean(u.text).toLowerCase(), u.heading ? clean(u.heading).toLowerCase() : null))
  }
  return out
}

/** What share of one Artikel's instructions the other holds by their whole text, with `byLine` by their line as well (as `landArticlePairs` counts). */
function shareIn(mine: Map<string, string | null>, other: Map<string, string | null>, byLine: boolean): number {
  const heads = new Set(byLine ? other.values() : [])
  return [...mine].filter(([text, head]) => other.has(text) || (head !== null && heads.has(head))).length / mine.size
}

const PAIR_MARK = 'artikelpaar'
const PAIR_MARK_RE = / artikelpaar\d+$/

/**
 * The comparison, with the engine's pass that pairs an instruction reworded
 * at the same place (`diffAtSamePlace`; first measured here, 16101).
 */
export function diffLandDraft(draftAsRead: LawUnit[], kundmachungAsRead: LawUnit[]): LawDiffUnit[] {
  const draft = romanArticles(draftAsRead)
  const kundmachung = romanArticles(kundmachungAsRead)
  // The Artikel are paired on the texts AS THEY ARE: pairing by number
  // checks which §§ each side's instructions address, and a quoted § is new
  // wording, not an address — without the quotes every quoted § counted as
  // one, and Salzburg 29779 paired no Artikel I. The draft's Artikel then
  // take their partners' names, so the comparison of the cleaned texts
  // pairs them again by title.
  // A shared marker word per pair carries the decision through: untitled
  // Artikel („Artikel I" on both sides) have no other word for the title
  // rule to match. Taken off again before anything leaves this function.
  const pairs = landArticlePairs(draft, kundmachung).filter((p) => p.to !== null)
  const markFrom = new Map(pairs.map((p, k) => [p.from, k]))
  const markTo = new Map(pairs.map((p, k) => [p.to, k]))
  const marked = (name: string | null, k: number | undefined) => (k === undefined ? sameSpaces(name) : `${sameSpaces(name) ?? ''} ${PAIR_MARK}${k}`)
  const from = unquoted(draft).map((u, i) => ({ ...u, article: marked(pairs[markFrom.get(draft[i]!.article) ?? -1]?.to ?? draft[i]!.article, markFrom.get(draft[i]!.article)) }))
  const to = unquoted(kundmachung).map((u, i) => ({ ...u, article: marked(kundmachung[i]!.article, markTo.get(kundmachung[i]!.article)) }))
  // Past the word diff's ceiling, as the Bund's § comparison (21.11.2026):
  // this comparison only shows the segments, no guard decides on them. With
  // the ceiling, 17 changed units of the cached station pairs stood unmarked
  // under „Texte dieser Länge …", and a fault set into one went unmarked
  // too (`landStations.ts`, fault injection). Cost: at most 70 ms a pair.
  const result = diffAtSamePlace(from, to, { beyondCeiling: true })
  const unmark = (s: string | null | undefined) => (s == null ? s : s.replace(PAIR_MARK_RE, ''))
  return result.map((u) => ({ ...u, article: unmark(u.article) ?? null, ...(u.fromArticle ? { fromArticle: unmark(u.fromArticle)! } : {}) }))
}

/**
 * The Artikel only one side has: a law the Landtag added to the package, or
 * one it dropped. Paired as the comparison pairs them (`landArticlePairs`), by
 * title before number. `replaced`: one it dropped whose number a later
 * Artikel has moved up to, so both stand under one name (Vorarlberg
 * 30112569, 26.12.2026).
 */
export function packageChanges(draftAsRead: LawUnit[], kundmachungAsRead: LawUnit[]): { added: string[]; dropped: string[]; replaced: string[] } {
  const draft = romanArticles(draftAsRead)
  const kundmachung = romanArticles(kundmachungAsRead)
  const pairs = landArticlePairs(draft, kundmachung)
  const paired = new Set(pairs.map((p) => p.to).filter((a): a is string => a !== null))
  // Not where the other text has an Artikel of the same name: the list groups
  // by name, so that group holds both sides, and „added" or „dropped" would
  // contradict it (Salzburg 32879: „Artikel IV" in both, renumbered § 8 → § 7).
  // An Artikel of the draft that moved to another number stands there, and leaves the name to the one put in its place.
  const moved = new Set(pairs.flatMap((p) => (p.to === null ? [] : [p.from])))
  const before = new Set(draft.map((u) => u.article).filter((a) => !moved.has(a)))
  const after = new Set(kundmachung.map((u) => u.article))
  const added = [...new Set(kundmachung.map((u) => u.article).filter((a): a is string => a !== null && !paired.has(a) && !before.has(a)))]
  const unpaired = pairs.flatMap((p) => (p.from !== null && p.to === null ? [p.from] : []))
  return { added, dropped: unpaired.filter((a) => !after.has(a)), replaced: unpaired.filter((a) => paired.has(a)) }
}
