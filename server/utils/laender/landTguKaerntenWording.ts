/**
 * Kärnten's instructions below a whole Absatz — a word, a sentence, a Ziffer,
 * a citation — carried out on the § its Textgegenüberstellung prints in force
 * (13.12.2026, `landTguKaernten.ts`).
 *
 * PURE MODULE — relative imports only, so vitest runs it directly.
 *
 * The right column prints the Novelle's instructions, never the new wording
 * (see `landTguKaernten.ts`). Until 13.12.2026 a § any such instruction
 * touched was withheld as `because: 'wording'`. This module hands the § and
 * its instructions to the Bund's engine, which reads them (`kons/novao.ts`)
 * and performs them (`kons/lawApply.ts`) — no reader of its own: the
 * engine's grammar is measured over the Bund's corpus and refuses what it
 * does not understand, and its one rule is the one this needs: a phrase it
 * replaces must stand exactly once where the instruction points.
 *
 * WHAT IT TAKES TO SHOW THE §, every condition a refusal:
 *
 *  1. The § in force is read into its Absätze, Ziffern and Literae from the
 *     printed lines (`standingTree`), and that tree read back gives the
 *     printed words, every one, in order. A tree that lost or moved a word
 *     is no § to act on.
 *  2. Every instruction on the § is read by the engine's grammar
 *     (`instructionsFromUnits`), and every operation it reads points into
 *     this § — none at another §, an Anlage or the whole law.
 *  3. The engine carries out every operation (`applyNovelle`): no refusal.
 *  4. The result passes the engine's plausibility guard (`guardParagraph`):
 *     the text changed by what the operands weigh, no seam, no marker in a
 *     text, no word no operand names.
 *
 * Nothing holds the result against a second, independent text: Kärnten
 * publishes none in the Begutachtung (the Bund's gate has the ministry's
 * Textgegenüberstellung, `kons/konsGate.ts`). Every § shown carries „nicht
 * geprüft" (`noDraftCheck`), as every changed Kärnten § does. The measured
 * reach and its check against the law the Landtag passed: the commit of
 * 13.12.2026 and `docs/decisions/laender.md`.
 */
import { joinLines, comparableWords } from './landTgu'
import { bodyText, makeNode, type LawNode } from '../lawtext/konsTree'
import type { LawUnit, TextBlock } from '../lawtext/lawUnits'
import { applyNovelle, instructionsFromUnits, resolveTarget, type StandingLaw } from '../kons/lawApply'
import { guardParagraph } from '../kons/applyGuard'
import { opAddress, type NovaoOp } from '../kons/novao'
import { bareParaId } from '../text/designation'

/** One printed line, as `landTguKaernten.ts` reads it: its text and where it starts. */
export interface WordingLine {
  text: string
  x0: number
}

/** One instruction on the §: its head as printed and the lines it carries after its colon. */
export interface WordingInstruction {
  head: string
  payload: readonly WordingLine[]
}

/** The § composed — `neu` its lines for `TguParagraph.neu`, heading first, `body` the same without the heading — or why not. */
export type WordingResult = { neu: string[]; body: string[] } | { refused: string }

/**
 * The text as the engine reads it: quotes, spaces and invisible marks as
 * `normalizeText` sets them — but the dash as printed, so a „–" the § prints
 * is not shown as „-" in the new text. The engine finds an operand's dash
 * whichever dash the § prints (`tolerantPattern` in `kons/lawApply.ts`).
 */
function engineText(t: string): string {
  return t
    .replace(/[\u00a0\u200b]/g, ' ')
    .replace(/\p{Cf}/gu, '')
    .replace(/[„“”]/g, '"')
    .replace(/[‚‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * German quotation marks back where the engine set straight ones: „ where a
 * quotation opens (at the start, after a space or a bracket), “ where it
 * closes. Kärnten prints its quotations so.
 */
function printedQuotes(t: string): string {
  return t.replace(/"/g, (_, at: number) => (at === 0 || /[\s([/–-]/.test(t[at - 1]!) ? '„' : '“'))
}

const ABS_RE = /^\((\d+[a-z]*)\)\s*/
const Z_RE = /^(\d+[a-z]*)\.(?:\s+(?=\S)|$)/
const LIT_RE = /^([a-z]{1,2})\)\s+(?=\S)/

/** A line after which a list item may begin: it ends a clause, or a unit printed as repealed („7. (entfällt)"). */
const ENDS_CLAUSE_RE = /(?:[:;,.]|\b(?:und|oder|sowie|bzw\.)|\((?:entfällt|aufgehoben)\))$/

/**
 * „3" → „4", „3" → „3a", „3a" → „3b", „3a" → „4"; „a" → „b", „i" → „k"
 * (an Austrian list skips „j"), „d" → „da", „da" → „db", „da" → „e".
 */
function follows(level: 'z' | 'lit', a: string, b: string): boolean {
  if (level === 'lit') {
    const next = (c: string) => (c === 'i' ? ['j', 'k'] : [String.fromCharCode(c.charCodeAt(0) + 1)])
    if (!/^[a-z]{1,2}$/.test(a) || !/^[a-z]{1,2}$/.test(b)) return false
    if (a.length === 1) return (b.length === 1 && next(a).includes(b)) || b === `${a}a`
    return (b.length === 2 && b[0] === a[0] && next(a[1]!).includes(b[1]!)) || (b.length === 1 && next(a[0]!).includes(b))
  }
  const pa = /^(\d+)([a-z]*)$/.exec(a)
  const pb = /^(\d+)([a-z]*)$/.exec(b)
  if (!pa || !pb) return false
  if (+pb[1]! === +pa[1]! + 1) return true
  return pb[1] === pa[1] && pb[2]!.length === 1 && (pa[2] === '' ? pb[2] === 'a' : pb[2]!.charCodeAt(0) === pa[2]!.charCodeAt(0) + 1)
}

/**
 * An Absatz printed off its indent: „(6) §§ 1 Abs. 4 …" at the column's
 * margin (2193/2019, § 27 K-BSFG), „(4) Soweit …" set in 36 pt (§ 73 of the
 * law of 16. Dezember 2011 in six drafts). It is the next Absatz all the
 * same where its number follows the open one's and the line before ends a
 * sentence. Read by both paths — the whole Absatz (`landTguKaernten.ts`,
 * `absaetzeOf`) and below it (`standingTree`); until 13.12.2026 the first
 * took it as the open Absatz's text, and „Abs. 5 lautet" replaced both.
 */
export function absatzOffIndent(text: string, open: string | null, previous: string): boolean {
  const absatz = ABS_RE.exec(text)
  return !!absatz && open !== null && /[.:;]$/.test(previous) && follows('z', open, absatz[1]!)
}

/** „1. Jänner 2020", „6. 2009" (of „11. 6. 2009") wrapped onto a line of their own: a date, not a Ziffer. */
const DATE_RE = /^\d+\.\s+(?:(?:Jänner|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b|\d{4}\b)/

/**
 * The units of a list without a hanging indent that took a line set back
 * left of their marker (`standingTree`): where such a unit is its list's
 * last, the line may be the Absatz's Schlussteil read into it. Replacing or
 * repealing the unit would take the Schlussteil with it, and a unit added
 * behind it would stand behind the Schlussteil — „§ 25 Abs. 6 lit. c wird
 * durch folgende lit. c und d ersetzt" lost the sentence after the list
 * (18119/2023, K-LVBG, 13.12.2026). Such operations are refused.
 */
const UNSURE_END = new WeakSet<LawNode>()

/**
 * The § in force as a tree of the engine's nodes, from the lines the left
 * column prints under its heading. Null where the lines do not read as one.
 *
 * An Absatz begins where `absatzAt` says (the reader's own test, by the
 * Absatz indent). A Ziffer („3.") or Litera („b)") begins a unit only as the
 * next of a list: the successor of an open unit of its kind, after a line
 * that ends a clause, to which it is a sibling — or the first of a new list
 * („1.", „a)"), which it opens below the unit before, after a colon, after a
 * Ziffer printed bare on its own line („1." over „a) …"), or set in: where no
 * list is open, from the column's margin where the running text starts
 * (`margin`; „(1) Allgemeine Ernennungserfordernisse sind" over „1. …",
 * K-GBG § 4), where one is, deeper than its open unit's marker. So „2. Juli" wrapped onto a line of its own stays text, and
 * Kärnten's Ziffern inside a Litera (K-TAG § 5 Abs. 1 lit. a) stand where
 * they are printed. A line without a marker that starts left of the
 * outermost open unit's marker is the Absatz's Schlussteil, behind its list
 * — only where the list sets its lines in from their markers. A line that
 * opens with a marker after a clause's end and is no unit refuses the tree:
 * the § is then built otherwise than this reads it.
 */
export function standingTree(number: string, heading: string | null, body: readonly WordingLine[], absatzAt: (l: WordingLine) => boolean, margin: number): LawNode | null {
  const para = makeNode('para', number, `§ ${number}.`, '', heading ? engineText(heading) : null)
  let abs: LawNode | null = null
  /** The open list units, outermost first, with where each one's marker stands. */
  let open: { node: LawNode; level: 'z' | 'lit'; x0: number }[] = []
  /** Whether the open list sets its units' lines in from their marker (a hanging indent): only then is a line further left its Schlussteil. */
  let hanging = false
  /** The node the next line of running text belongs to. */
  let last: LawNode | null = null
  let previous = ''
  const append = (node: LawNode, text: string) => { node.text = joinLines([node.text, text].filter(Boolean)) }
  for (const l of body) {
    const text = engineText(l.text)
    if (!text) continue
    const absatz = ABS_RE.exec(text)
    const nextAbsatz = absatzOffIndent(text, abs?.id ?? null, previous)
    if (absatzAt(l) || nextAbsatz) {
      // Text before the first Absatz of a § that has Absätze: not a § this reads.
      if (para.children.length && !abs) return null
      abs = makeNode('abs', absatz![1]!, `(${absatz![1]})`, text.slice(absatz![0].length))
      para.children.push(abs)
      open = []
      last = abs
      previous = text
      continue
    }
    if (!abs) {
      // A § without Absatz numbering: one Absatz without a designation, as `lawtext/konsTree.ts` files it.
      if (para.children.length) return null
      abs = makeNode('abs', '', '', '')
      para.children.push(abs)
      last = abs
    }
    // An exponent set on a line of its own, far right („m" over „2", 35244/2025 § 7): the line above's, as the column reads it.
    if (/^\d{1,2}$/.test(text) && l.x0 - margin > 100) {
      append(last!, text)
      continue
    }
    const z = DATE_RE.test(text) ? null : Z_RE.exec(text)
    const lit = z ? null : LIT_RE.exec(text)
    const marker = z ?? lit
    const top = open.at(-1)
    const afterBare = !!top && last === top.node && top.node.text === '' && !top.node.children.length
    if (marker) {
      const level = z ? 'z' : 'lit'
      const id = marker[1]!
      const node = makeNode(level, id, z ? `${id}.` : `${id})`, text.slice(marker[0].length))
      const sibling = [...open].reverse().find((o) => o.level === level)
      const isSibling = !!sibling && ENDS_CLAUSE_RE.test(previous) && follows(level, sibling.node.id, id)
      // A first unit opens a list after a colon, below a bare marker, or set in: from the margin where
      // no list is open, deeper than the open unit's marker where one is („1. die zur Betreuung" over „a) eines …").
      const setIn = !open.length ? l.x0 - margin >= 15 : l.x0 > top!.x0 + 5
      const opens = !isSibling && (id === '1' || id === 'a') && (/:$/.test(previous) || afterBare || setIn)
      if (isSibling || opens) {
        if (isSibling) open = open.slice(0, open.indexOf(sibling!))
        else if (!open.length) hanging = false
        ;(open.at(-1)?.node ?? abs).children.push(node)
        open.push({ node, level, x0: l.x0 })
        last = node
        // „1. a) …": a Ziffer that opens straight into its first Litera, as RIS prints it.
        const inner = level === 'z' ? LIT_RE.exec(node.text) : null
        if (inner && inner[1] === 'a') {
          const first = makeNode('lit', 'a', 'a)', node.text.slice(inner[0].length))
          node.text = ''
          node.children.push(first)
          open.push({ node: first, level: 'lit', x0: l.x0 })
          last = first
        }
        previous = text
        continue
      }
      // A marker after a clause's end that is no unit here: the lines do not read as this § is built.
      if (ENDS_CLAUSE_RE.test(previous)) return null
    }
    if (absatz && /[.:;]$/.test(previous)) return null
    // Kärnten sets some lists with a hanging indent, others from the Absatz
    // indent with their lines back at the margin (1248/2020, § 18 K-BPG). Only
    // in the first is a line left of the markers a Schlussteil; in the second
    // it is the unit's own next line.
    if (open.length && hanging && l.x0 < open[0]!.x0 - 2) {
      const schluss = makeNode('schluss', 'schluss', '', text)
      abs.children.push(schluss)
      open = []
      hanging = false
      last = schluss
      previous = text
      continue
    }
    if (top && last === top.node && l.x0 >= top.x0 + 5) hanging = true
    // A line back left of its unit's marker, in a list without a hanging indent: the unit's own, or the
    // Absatz's Schlussteil — the column does not say which (`UNSURE_END`).
    if (top && last === top.node && !hanging && l.x0 < top.x0 - 2) UNSURE_END.add(top.node)
    append(last!, text)
    previous = text
  }
  return para.children.length ? para : null
}

/**
 * An instruction's payload as the blocks `instructionsFromUnits` reads: one
 * per Absatz, Ziffer or Litera, a wrapped line joined to the block above.
 * A line opens a block where it begins with a marker after a line that ends
 * a clause, or with „(2)" anywhere.
 */
function payloadBlocks(lines: readonly WordingLine[]): TextBlock[] {
  const blocks: string[] = []
  // „Die Überschrift von § 18 lautet:" over a centred „§ 18" and the heading: the designation is the §'s, not its heading's (1248/2020).
  const from = /^[„"]?§\s*\d+[a-z]*\.?$/.test(lines[0]?.text.trim() ?? '') ? 1 : 0
  for (const l of lines.slice(from)) {
    const text = l.text.trim()
    if (!text) continue
    const bare = text.replace(/^[„"]/, '')
    const opens = ABS_RE.test(bare) || ((Z_RE.test(bare) || LIT_RE.test(bare)) && ENDS_CLAUSE_RE.test(blocks.at(-1) ?? ':'))
    if (opens || !blocks.length) blocks.push(text)
    else blocks[blocks.length - 1] = joinLines([blocks.at(-1)!, text])
  }
  return blocks.map((text) => ({ kind: 'abs', cls: '', text, gld: null }))
}

/**
 * The verbs of an instruction outside its quotes: each says one thing done,
 * and the grammar must have read at least as many operations. „In § 89
 * Abs. 6 wird nach dem Wort „teilzunehmen" ein Beistrich gesetzt und vor dem
 * Punkt die Wortfolge „…" eingefügt" was read as one insertion — before
 * „teilzunehmen", the comma lost (38532/2024, 13.12.2026). Several pairs
 * under one verb („die Wortfolge A durch B und C durch D ersetzt") are not
 * held against it: more operations than verbs pass. A line without any verb
 * is cut short and read as nothing.
 */
const CLAUSE_VERB_RE = /(?<![\p{L}])(?:ersetzt|eingefügt|angefügt|vorangestellt|entfällt|entfallen|gestrichen|gesetzt|lautet|lauten|aufgehoben|erhält|erhalten)(?![\p{L}])/gu
function clausesOf(line: string): number {
  return (unquotedPart(line).match(CLAUSE_VERB_RE) ?? []).length
}
/** A line without what it quotes, „…“ as printed or "…" as the engine reads it. */
const unquotedPart = (line: string) => line.replace(/[„"][^“”"]*[“”"]/g, ' ')

/** A line that announces new text, as an instruction's head does: „… folgender Satz angefügt:". */
const INSTRUCTION_IN_PAYLOAD_RE = /(?<![\p{L}])(?:eingefügt|angefügt|ersetzt|lautet|lauten|vorangestellt)\s*:$/u

/**
 * „Abs. 2", „Z 3", „lit. b" in a line outside its quotes: each place it
 * names, as „abs 2". „§ 18 Abs. 2 lit. 7 lautet:" was read as „§ 18 Abs. 2
 * lautet:", the Absatz replaced by the new Ziffer 7 (1248/2020, 13.12.2026);
 * a place the grammar drops is a place the engine does not act on.
 */
const PLACE_RE = /(?<![\p{L}])(?:(Abs\.|Absatz|Z)\s*(\d+[a-z]*)|(lit\.)\s*(\d+[a-z]*|[a-z]{1,2}))(?![\p{L}\d])/gu
const PLACE_LEVEL: Record<string, string> = { 'Abs.': 'abs', Absatz: 'abs', Z: 'z', 'lit.': 'lit' }
function placesNamed(line: string): string[] {
  return [...unquotedPart(line).matchAll(PLACE_RE)].map((m) => `${PLACE_LEVEL[m[1] ?? m[3]!]} ${m[2] ?? m[4]}`)
}
/** The places an operation acts on or by, in the form `placesNamed` gives them. */
function placesOf(op: NovaoOp): string[] {
  const out: string[] = []
  const address = opAddress(op)
  if (address) {
    for (const level of ['abs', 'z', 'lit'] as const) if (address[level] !== null) out.push(`${level} ${address[level]}`)
    for (const id of address.siblings) out.push(`${address.level} ${id}`)
  }
  if ('childIds' in op) for (const id of op.childIds) out.push(`${op.child} ${id}`)
  if (op.kind === 'append' && op.behind) out.push(`${op.behind.level} ${op.behind.id}`)
  return out
}

/** Whether an operation replaces, repeals or adds behind the last unit of a list whose end the column leaves open (`UNSURE_END`). */
function endsUnsure(standing: StandingLaw, op: NovaoOp): boolean {
  const lastOfList = (node: LawNode | null, parent: LawNode | null) => {
    if (!node || !parent || !UNSURE_END.has(node)) return false
    const same = parent.children.filter((c) => c.level === node.level)
    return same.at(-1) === node
  }
  const parentOf = (node: LawNode): LawNode | null => {
    const walk = (p: LawNode): LawNode | null => (p.children.includes(node) ? p : p.children.reduce<LawNode | null>((found, c) => found ?? walk(c), null))
    return walk(standing.paragraphs[0]!)
  }
  if ((op.kind === 'replace' || op.kind === 'delete') && (op.target.level === 'z' || op.target.level === 'lit')) {
    const ids = [op.target[op.target.level]!, ...op.target.siblings]
    return ids.some((id) => {
      const node = resolveTarget(standing, op.target, id)
      return !!node && lastOfList(node, parentOf(node))
    })
  }
  if ((op.kind === 'append' || op.kind === 'insertAfter') && (op.child === 'z' || op.child === 'lit')) {
    const host = op.kind === 'append' ? resolveTarget(standing, op.target) : resolveTarget(standing, op.anchor)
    if (!host) return false
    const lastChild = [...host.children].reverse().find((c) => c.level === op.child) ?? null
    // Inserted behind a unit: that unit; appended to a unit: its last unit of the kind.
    return op.kind === 'insertAfter' ? lastOfList(host, parentOf(host)) : lastOfList(lastChild, host)
  }
  return false
}

/**
 * The § with every instruction on it carried out by the engine, as lines for
 * `TguParagraph.neu` — its heading, then its body as `bodyText` prints it —
 * or why not (see the head comment). `number` is the § as the reader keys
 * it („5", „12a"); an Artikel („Art. 19") is not asked here.
 */
export function composeWording(number: string, heading: readonly string[], body: readonly WordingLine[], instructions: readonly WordingInstruction[], absatzAt: (l: WordingLine) => boolean, margin: number): WordingResult {
  if (!/^\d+[a-z]*$/.test(number)) return { refused: 'kein Paragraph' }
  const printedHeading = heading.length ? joinLines(heading) : null
  const tree = standingTree(number, printedHeading, body, absatzAt, margin)
  if (!tree) return { refused: 'geltender Text nicht gegliedert lesbar' }
  // Condition 1: the tree holds the printed words, in order — nothing lost, nothing moved.
  const printed = comparableWords(joinLines(body.map((l) => l.text)))
  const read = comparableWords(bodyText(tree))
  if (printed.join(' ') !== read.join(' ')) return { refused: 'geltender Text nicht vollständig gegliedert' }

  // A payload that carries an instruction of its own: „Im § 24b Abs. 1b werden a) nach dem ersten Satz
  // folgender Satz eingefügt: „…“ b) und nach dem letzten Satz folgender Satz angefügt: „…“" — the reader
  // takes b) for a's new text (241/2022, 13.12.2026), and it would stand in the law.
  if (instructions.some((ins) => ins.payload.some((l) => INSTRUCTION_IN_PAYLOAD_RE.test(unquotedPart(l.text).trim())))) return { refused: 'Anweisung im neuen Text' }

  const units: LawUnit[] = instructions.map((ins, k) => ({
    article: null,
    articleNumber: null,
    id: `Z${k + 1}`,
    heading: null,
    quotedHeadings: [],
    text: ins.head,
    blocks: [{ kind: 'novao', cls: '', text: ins.head.replace(/\s+/g, ' ').trim(), gld: null }, ...payloadBlocks(ins.payload)],
    stammnorm: null,
  }))
  const { instructions: read2, refused } = instructionsFromUnits(units)
  // Condition 2: every line read, every operation inside this §.
  if (refused.length) return { refused: `Anweisung nicht gelesen: ${refused[0]!.reason}` }
  const ops = read2.filter((i) => i.op.kind !== 'toc')
  if (!ops.length || ops.length !== read2.length) return { refused: 'Anweisung nicht gelesen' }
  for (const i of ops) {
    const address = opAddress(i.op)
    if (!address || address.artikel !== null || bareParaId(address.para) !== number || address.level === 'document') return { refused: 'Anweisung zielt nicht nur auf diesen Paragraphen' }
    // A whole § anew, or one inserted: the reader's own work, by the column's geometry (`landTguKaernten.ts`).
    if ((i.op.kind === 'replace' && i.op.target.level === 'para') || ((i.op.kind === 'insertAfter' || i.op.kind === 'append') && i.op.child === 'para')) return { refused: 'ganzer Paragraph' }
  }
  // Every clause of a line read, and every place it names: no fewer operations than verbs outside its
  // quotes, and each „Abs.", „Z" and „lit." it names in an operation's address.
  for (const unit of units) {
    const line = unit.blocks[0]!.text
    const mine = ops.filter((i) => i.line === line)
    const clauses = clausesOf(line)
    // No verb at all: a head cut short („… durch das Wort „geht“ und"), whatever the grammar made of it.
    if (!clauses || mine.length < clauses) return { refused: `Anweisung nur zum Teil gelesen: ${line}` }
    const places = new Set(mine.flatMap((i) => placesOf(i.op)))
    const lost = placesNamed(line).find((p) => !places.has(p))
    if (lost) return { refused: `Stelle der Anweisung nicht gelesen (${lost}): ${line}` }
  }
  const standing: StandingLaw = { paragraphs: [tree] }
  for (const i of ops) if (endsUnsure(standing, i.op)) return { refused: 'Ende der Aufzählung nicht abgrenzbar' }
  const { law: after, results, unresolved } = applyNovelle(standing, ops)
  // Condition 3: every operation carried out.
  const failed = results.find((r) => !r.applied)
  if (failed || unresolved.size) return { refused: `Anweisung nicht ausführbar: ${failed?.reason ?? 'verweigert'}` }
  const node = after.paragraphs.length === 1 && after.paragraphs[0]!.id === number ? after.paragraphs[0]! : null
  if (!node) return { refused: 'Ergebnis ist nicht ein Paragraph' }
  // Condition 4: the engine's plausibility guard.
  const guard = guardParagraph(number, standing, tree, node, ops.map((instruction, k) => ({ instruction, result: results[k]! })))
  if (!guard.plausible) return { refused: `Ergebnis unplausibel: ${guard.flags.join(', ')}` }
  const lines = bodyText(node).split('\n').map(printedQuotes)
  return { neu: [...(node.heading ? [printedQuotes(node.heading)] : []), ...lines], body: lines }
}
