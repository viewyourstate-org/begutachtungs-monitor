/**
 * What the Land's one-column Textgegenüberstellung marks as new and as
 * deleted, as the page's segments (03.12.2026).
 *
 * Oberösterreich, Tirol and Vorarlberg print one text and mark it:
 * underlined is new, struck is deleted. Until now the page took the two
 * texts the marks give and computed a word diff of its own between them,
 * and where several instructions met in one sentence the diff aligned
 * otherwise than the document: Vorarlberg's Landesbedienstetengesetz § 57
 * showed kept words („sind zugleich … nächsten") as new, and the draft
 * check withheld the § for words the draft never added (`landTguStrict.ts`,
 * `shownTokens`). The document already says which words change; the page
 * now shows that.
 *
 * The marks are taken only where they rebuild both compared texts word for
 * word (`withOwnMarks`); anywhere else the word diff stays. They are the
 * anchors, not the last word: the words the document leaves unmarked stay
 * as it prints them, and the diff can no longer align across them — but a
 * stretch it strikes and underlines anew, between two such words, says only
 * that the stretch is replaced. Inside it the word diff says which words
 * differ (`refined`). Taken as a block, Oberösterreich's Feuerwehrgesetz
 * § 10 showed its whole first sentence struck and written again where the
 * draft changes two words in it, and the struck words no instruction names
 * put „nicht geprüft" on 21 §§ the draft check holds (03.12.2026). A § the
 * document prints twice, struck whole and then underlined whole, is one such
 * stretch: it comes out as the diff of the two texts.
 */
import type { LawDiffSegment, LawDiffUnit } from '../../../shared/types'
import { displayTokens } from '../lawtext/normalize'
import { diffTokens, isEditorialChange } from '../diff/wordDiff'

/** A character of a marked line: underlined (`ins`), struck (`del`). */
export interface MarkedChar { c: string; ins: boolean; del: boolean }

/** One word of one side, by the characters it is made of. */
interface SideWord { text: string; at: number; key: string }

/**
 * A side's words, each with the characters of the line it is made of —
 * null where the side's text is not the kept characters in order (a reader
 * that rewrote more than its spacing).
 */
function sideWords(chars: readonly MarkedChar[], text: string, keep: (c: MarkedChar) => boolean): SideWord[] | null {
  const kept: number[] = []
  chars.forEach((c, i) => {
    if (keep(c) && !/\s/.test(c.c)) kept.push(i)
  })
  let k = 0
  const out: SideWord[] = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const at: number[] = []
    for (const ch of word) {
      const i = kept[k++]
      if (i === undefined || chars[i]!.c !== ch) return null
      at.push(i)
    }
    out.push({ text: word, at: at[0]!, key: at.join(',') })
  }
  return k === kept.length ? out : null
}

/** A word, or words, onto a list of segments: onto the last one where it is of the same type. */
function pushSegment(out: LawDiffSegment[], type: LawDiffSegment['type'], text: string): void {
  const last = out.at(-1)
  if (last?.type === type) last.text += ` ${text}`
  else out.push({ type, text })
}

/**
 * One line's words in reading order, each equal, removed or inserted, as
 * the document marks them. A word is equal where both sides hold it made of
 * the same characters; one with a mark inside it stands as removed in its
 * old form and inserted in its new, as the word diff shows a changed word.
 * Null where a side's text cannot be traced to the line's characters.
 */
export function lineSegments(chars: readonly MarkedChar[], old: string, neu: string): LawDiffSegment[] | null {
  const a = sideWords(chars, old, (c) => !c.ins)
  const b = sideWords(chars, neu, (c) => !c.del)
  if (!a || !b) return null
  const out: LawDiffSegment[] = []
  const emit = (type: LawDiffSegment['type'], text: string) => pushSegment(out, type, text)
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    const x = a[i]
    const y = b[j]
    if (x && y && x.key === y.key) {
      emit('equal', x.text)
      i++
      j++
    } else if (x && (!y || x.at <= y.at)) {
      // At the same first character the old form first, as the diff reads a replaced word.
      emit('removed', x.text)
      i++
    } else {
      emit('inserted', y!.text)
      j++
    }
  }
  return out
}

interface Token { type: LawDiffSegment['type']; text: string }

/** A line that continues the word above it, as `joinLines` reads one. */
const continues = (before: string | undefined, next: string | undefined) => !!before && /\p{L}-$/u.test(before) && !!next && !/^(?:und|oder|bzw\.|sowie)\b/.test(next)

/**
 * A §'s marked lines as one run of words, joined as `joinLines` joins its
 * texts: a word broken at a line's end is one word. Null where the break
 * falls between words the document marks differently — the two sides would
 * join otherwise than the marks can say.
 */
function joined(lines: readonly (readonly LawDiffSegment[])[]): Token[] | null {
  const out: Token[] = []
  for (const line of lines) {
    const next = line.flatMap((s) => s.text.split(' ').filter(Boolean).map((text) => ({ type: s.type, text })))
    if (!next.length) continue
    const lastOld = out.findLastIndex((t) => t.type !== 'inserted')
    const lastNeu = out.findLastIndex((t) => t.type !== 'removed')
    const firstOld = next.findIndex((t) => t.type !== 'inserted')
    const firstNeu = next.findIndex((t) => t.type !== 'removed')
    const joinOld = lastOld >= 0 && firstOld >= 0 && continues(out[lastOld]!.text, next[firstOld]!.text)
    const joinNeu = lastNeu >= 0 && firstNeu >= 0 && continues(out[lastNeu]!.text, next[firstNeu]!.text)
    if (!joinOld && !joinNeu) {
      out.push(...next)
      continue
    }
    // Both sides break the same equal word, or one side a word only it holds.
    const same = joinOld && joinNeu && lastOld === lastNeu && firstOld === firstNeu && out[lastOld]!.type === 'equal' && next[firstOld]!.type === 'equal'
    const oneSide = joinOld !== joinNeu && (joinOld
      ? out[lastOld]!.type === 'removed' && next[firstOld]!.type === 'removed' && lastOld === out.length - 1 && firstOld === 0
      : out[lastNeu]!.type === 'inserted' && next[firstNeu]!.type === 'inserted' && lastNeu === out.length - 1 && firstNeu === 0)
    if (!(same && lastOld === out.length - 1 && firstOld === 0) && !oneSide) return null
    out[out.length - 1]!.text += next[0]!.text
    out.push(...next.slice(1))
  }
  // Each word in the page's words (`displayTokens`); one that is not one word there is not traced.
  const shown = out.map((t) => ({ ...t, words: displayTokens(t.text) }))
  return shown.every((t) => t.words.length === 1) ? shown.map((t) => ({ type: t.type, text: t.words[0]! })) : null
}

const sameWords = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((w, i) => w === b[i])

/**
 * The document's own marks as a changed unit's segments, where they say
 * exactly the two texts compared: its words in force, its words as the
 * draft has them. The text in front of the compared texts — the § heading
 * `tguUnits` set aside — must be unmarked. Each stretch between two unmarked
 * words is refined by the word diff (`refined`). Null where the marks do not
 * say the two texts word for word.
 */
export function ownSegments(lines: readonly (readonly LawDiffSegment[])[], fromText: string, toText: string): LawDiffSegment[] | null {
  const tokens = joined(lines)
  if (!tokens) return null
  const from = displayTokens(fromText)
  const to = displayTokens(toText)
  // Where the compared texts begin: as many words of each side from the end as each holds.
  let oldLeft = from.length
  let neuLeft = to.length
  let start = tokens.length
  while (start > 0 && (oldLeft > 0 || neuLeft > 0)) {
    const t = tokens[start - 1]!
    if (t.type !== 'inserted') {
      if (oldLeft === 0) break
      oldLeft--
    }
    if (t.type !== 'removed') {
      if (neuLeft === 0) break
      neuLeft--
    }
    start--
  }
  if (oldLeft || neuLeft || tokens.slice(0, start).some((t) => t.type !== 'equal')) return null
  const own = tokens.slice(start)
  const side = (skip: Token['type']) => displayTokens(own.filter((t) => t.type !== skip).map((t) => t.text).join(' '))
  if (!sameWords(side('inserted'), from) || !sameWords(side('removed'), to)) return null
  return refined(own)
}

/**
 * The document's words with each stretch between two unmarked words
 * replaced by the word diff of what it strikes and what it underlines
 * there: the document says that the stretch changes, the diff which of its
 * words do. A stretch that only strikes or only underlines stays as it is.
 */
function refined(tokens: readonly Token[]): LawDiffSegment[] {
  const out: LawDiffSegment[] = []
  const emit = (type: LawDiffSegment['type'], text: string) => pushSegment(out, type, text)
  let run: Token[] = []
  const flush = () => {
    const old = run.filter((t) => t.type === 'removed').map((t) => t.text).join(' ')
    const neu = run.filter((t) => t.type === 'inserted').map((t) => t.text).join(' ')
    run = []
    if (old && neu) {
      const diff = diffTokens(old, neu).segments
      if (diff) {
        for (const s of diff) emit(s.type, s.text)
        return
      }
    }
    if (old) emit('removed', old)
    if (neu) emit('inserted', neu)
  }
  for (const t of tokens) {
    if (t.type === 'equal') {
      flush()
      emit('equal', t.text)
    } else run.push(t)
  }
  flush()
  return out
}

/**
 * The changed units with the document's own marks as their segments, where
 * `ownSegments` takes them; `marksOf` gives a unit's marked lines (by the
 * marker heading `tguUnits` puts on it), undefined where it has none.
 */
export function withOwnMarks(units: readonly LawDiffUnit[], marksOf: (unit: LawDiffUnit) => readonly (readonly LawDiffSegment[])[] | undefined): LawDiffUnit[] {
  return units.map((u) => {
    if (u.change !== 'changed' || u.fromText === null || u.toText === null) return u
    const lines = marksOf(u)
    const segments = lines ? ownSegments(lines, u.fromText, u.toText) : null
    return segments ? { ...u, segments, editorial: isEditorialChange(segments) } : u
  })
}
