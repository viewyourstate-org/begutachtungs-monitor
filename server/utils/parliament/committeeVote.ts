/**
 * How a committee of the Nationalrat voted on an item, from the committee's
 * own report (26.12.2026). The rule stands here once: the page reads it
 * through `committeeReportService.ts`, and the measuring script
 * (`scripts/harness/committeeVote.ts`) counts with it.
 *
 * TWO WITNESSES IN ONE REPORT. The Ausschussbericht is an item of its own
 * (`/gegenstand/<GP>/I/<n>`), and its RECORD carries the vote as a stage:
 * „Budgetausschuss: Antrag auf Annahme des veränderten Gesetzesvorschlags
 * <br>Dafür: ÖVP, SPÖ, NEOS, dagegen: FPÖ, GRÜNE" (100 d.B. XXVIII). Its
 * „Berichterstattung" DOCUMENT says it again in prose: „Bei der Abstimmung
 * wurde der in der Regierungsvorlage enthaltene Gesetzentwurf … mit
 * Stimmenmehrheit (dafür: V, S, N, dagegen: F, G) beschlossen." The item's
 * own record carries neither, and the report's `vote` field is empty.
 *
 * THE STAGE IS READ, THE SENTENCE MAY VETO IT. The two contradict each other
 * in four of 477 reports on a Vorlage (XXVII, XXVIII), and nothing in the
 * report says which one is the slip. The third reading does not decide it: the
 * Klubs vote anew there. So no vote is shown and the page says why. A sentence
 * that is not found, or states no Klubs (common before GP XXV: „mit
 * Stimmenmehrheit angenommen"), vetoes nothing.
 *
 * A REFUSING REPORT turns the words round. „Antrag auf Kenntnisnahme eines
 * ablehnenden Ausschussberichts Dafür: ÖVP, GRÜNE, dagegen: SPÖ, FPÖ": there
 * „Dafür" is for refusing the motion. The report's sentence says the same
 * vote on the motion itself: „fand der gegenständliche Initiativantrag keine
 * Mehrheit (für den Antrag: S, F, dagegen: V, G)" — the exact inverse in 69
 * of 70 reports. What is returned is always the vote on the ITEM.
 *
 * FAIL-SAFE. Every stage of the bill has to be read in full by a closed
 * grammar, with every name a Klub's and every Klub on one side. A remark
 * beside the list („(nicht anwesend: N)", „tlw. N") leaves the whole vote
 * unread, never half of it.
 *
 * PURE MODULE — only relative imports.
 */
import type { CommitteeVote, RecordedVote } from '../../../shared/types'
import { CLUB_NAMES, KLUB_NAMES } from '../../../shared/utils/clubs'
import { readClubVote } from './clubVote'
import type { RawStage } from './detailJson'
import { stripHtmlToText } from './htmlText'
import type { MainItem } from './mergedInto'

/** What a report recommends to the Nationalrat: to adopt its item, or to refuse it. */
export type Recommendation = 'adoption' | 'refusal'

// ---------------------------------------------------------------------------
// The stage
// ---------------------------------------------------------------------------

/** The committee's name before a stage's motion: „Budgetausschuss : ", „Ausschuß für innere Angelegenheiten: ". */
const COMMITTEE = '(?:[^:]*[Aa]ussch(?:uss|uß)[^:]*:\\s*)?'

/** The motion that carries the bill, as it came or as the committee changed it, or a treaty's Genehmigung. */
const ADOPTING = new RegExp(`^${COMMITTEE}Antrag auf (?:Annahme des (?:un)?veränderten Gesetzesvorschlags(?: - Verfassungsbestimmungen)?|Genehmigung(?: des Abschlusses)?)(?=\\s|$)\\s*(.*)$`, 's')

/** The motion that carries a refusing report (header). */
const REFUSING = new RegExp(`^${COMMITTEE}Antrag auf Kenntnisnahme eines ablehnenden Ausschussberichts?(?=\\s|$)\\s*(.*)$`, 's')

/** The committee did not vote on the item but asked for another committee to have it (4 reports on Anträge, XXVII and XXVIII): no vote is missing. */
const PASSED_ON = /Ersuchen des Ausschusses um Zuweisung an\b/

/** Klub codes as the letter lists write them. */
const LETTER = `[${Object.keys(CLUB_NAMES).join('')}]`
/** A list of them: „V, S, N", „-" for nobody. */
const LETTERS = `(?:${LETTER}(?:\\s*,\\s*${LETTER})*|-)`
/** One vote in letters: „einstimmig", or both sides. „dafür:" is missing once in 477 reports (2375 d.B. XXVII). */
const LETTER_VOTE = new RegExp(`^(?:einstimmig|(?:mit Stimmenmehrheit |mehrstimmig )?(?:dafür:\\s*)?(${LETTERS})\\s*[,;]\\s*dagegen:\\s*(${LETTERS}))$`)
/** What opens a vote in parts. */
const SPLIT_LEAD = /^(?:(?:in )?[Gg]etrennter? Abstimmung|(?:mit )?wechselnden? Mehrheiten)\b\s*/

const klubsOf = (letters: string) => (letters === '-' ? [] : letters.split(/\s*,\s*/).map((l) => CLUB_NAMES[l]!))

/** A vote as a comparable key, whatever the order of its Klubs. */
const sidesOf = (vote: RecordedVote) => ('einstimmig' in vote ? 'einstimmig' : `${[...vote.infavor].sort().join('+')}|${[...vote.against].sort().join('+')}`)

function addVote(votes: RecordedVote[], vote: RecordedVote): void {
  if (!votes.some((v) => sidesOf(v) === sidesOf(vote))) votes.push(vote)
}

/** Whether a vote can have been held as read: somebody voted, and no Klub stands on both sides. */
const holds = (vote: RecordedVote) =>
  'einstimmig' in vote || (vote.infavor.length + vote.against.length > 0 && !vote.infavor.some((k) => vote.against.includes(k)))

/**
 * The votes a text in letters states, in its order, each once, or null where
 * any word is left over. „Getrennte Abstimmung (mit wechselnden Mehrheiten
 * (dafür: V, G, N, dagegen: S, F bzw. einstimmig))": the outer words and the
 * brackets go, the rest falls apart at „bzw." and „teils". Which part of the
 * bill got which vote, neither the record nor the report says.
 */
function letterVotesOf(text: string): RecordedVote[] | null {
  let rest = text.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim()
  for (let m = SPLIT_LEAD.exec(rest); m; m = SPLIT_LEAD.exec(rest)) rest = rest.slice(m[0].length)
  const votes: RecordedVote[] = []
  for (const raw of rest.split(/\s*,?\s*\bbzw\.\s*|(?:^|\s*,\s*)teils\s+/)) {
    const part = raw.trim()
    if (!part) continue
    const m = LETTER_VOTE.exec(part)
    if (!m) return null
    addVote(votes, m[1] ? { infavor: klubsOf(m[1]), against: klubsOf(m[2]!) } : { einstimmig: true })
  }
  return votes.length ? votes : null
}

/** The votes a stage states after its motion: the plain list by Klub names, else the letters. */
function stageVotesOf(said: string): RecordedVote[] | null {
  const { vote } = readClubVote(said)
  const votes = vote && said.startsWith('Dafür:') && [...vote.for, ...vote.against].every((k) => KLUB_NAMES.has(k))
    ? [{ infavor: vote.for, against: vote.against }]
    : letterVotesOf(said)
  return votes?.every(holds) ? votes : null
}

// ---------------------------------------------------------------------------
// The sentence
// ---------------------------------------------------------------------------

const SENTENCE_START = /^Bei der Abstimmung (?:wurde|fand)\b/
/** The sentence on the item's own text; on a treaty, „… einstimmig beschlossen, dem Nationalrat die Genehmigung … zu empfehlen." */
const ADOPTING_SENTENCE = /^Bei der Abstimmung wurde (?:(?:der (?:in der Regierungsvorlage\b.*?\benthaltene )?Gesetzentwurf|der Entwurf des Bundesfinanzgesetzes)\b.*(?:beschlossen|angenommen)\s*\.?$|(?:einstimmig|mit Stimmenmehrheit\s*\([^)]*\))\s+beschlossen,)/
/** The sentence of a refusing report, with its two sides. */
const REFUSING_SENTENCE = /^Bei der Abstimmung fand der gegenständliche Initiativantrag\b.*\bkeine (?:Stimmenm|M)ehrheit \(für den Antrag:\s*(.*?)\s*[,;]?\s*dagegen\s*:\s*(.*?)\s*\)/

/** The report's sentence on its item, one that breaks across two paragraphs put together (2375 d.B. XXVII); null where none has the form. */
export function voteSentenceOf(paragraphs: readonly string[], recommends: Recommendation): string | null {
  const rule = recommends === 'adoption' ? ADOPTING_SENTENCE : REFUSING_SENTENCE
  const texts = paragraphs.map((p) => p.replace(/\u00AD/g, '').replace(/\s+/g, ' ').trim())
  for (const [i, text] of texts.entries()) {
    if (!SENTENCE_START.test(text)) continue
    if (rule.test(text)) return text
    const joined = `${text} ${texts[i + 1] ?? ''}`
    if (rule.test(joined)) return joined
  }
  return null
}

/** A list's slips of the pen, put right: „V, S G, N", „V, G; N", „S,V,G.N", and the comma missing before „dagegen". */
const tidyLetters = (text: string) => text
  .replace(/\s+([:,;])/g, '$1')
  .replace(new RegExp(`\\b(${LETTER})\\s*[.,;]?\\s*(?=(?:${LETTER}|dagegen)\\b)`, 'g'), '$1, ')

/** The votes that sentence states, or null where it names no Klubs or is not understood. */
export function sentenceVotesOf(sentence: string, recommends: Recommendation): RecordedVote[] | null {
  if (recommends === 'refusal') {
    const m = REFUSING_SENTENCE.exec(sentence)
    return m ? letterVotesOf(tidyLetters(`dafür: ${m[1]}, dagegen: ${m[2]}`)) : null
  }
  const m = /\b((?:in getrennter Abstimmung |mit wechselnden Mehrheiten |teils |mit Stimmenmehrheit |einstimmig ).*?)(?:beschlossen|angenommen)\b/.exec(sentence)
  return m ? letterVotesOf(tidyLetters(m[1]!.replace(/[()]/g, ' '))) : null
}

/** Whether two readings state the same votes. The sentence says „einstimmig" where the stage lists every Klub in favour: one vote. */
export function sameVotes(a: readonly RecordedVote[], b: readonly RecordedVote[]): boolean {
  const key = (v: RecordedVote) => ('einstimmig' in v || v.against.length === 0 ? 'einstimmig' : sidesOf(v))
  const keysA = new Set(a.map(key))
  const keysB = new Set(b.map(key))
  return keysA.size === keysB.size && [...keysA].every((k) => keysB.has(k))
}

// ---------------------------------------------------------------------------
// The report
// ---------------------------------------------------------------------------

/** A stage that states the committee's vote on its item: what the report recommends, and what stands after the motion. */
export interface VoteStage {
  recommends: Recommendation
  said: string
  text: string
}

/** The stages of a report's record that state its vote on the item. */
export function voteStagesOf(stages: readonly RawStage[] | null | undefined): VoteStage[] {
  return (stages ?? []).flatMap((s): VoteStage[] => {
    const text = stripHtmlToText(s?.text ?? '').trim()
    const adopting = ADOPTING.exec(text)
    if (adopting) return [{ recommends: 'adoption', said: adopting[1]!.trim(), text }]
    const refusing = REFUSING.exec(text)
    return refusing ? [{ recommends: 'refusal', said: refusing[1]!.trim(), text }] : []
  })
}

/**
 * The committee's vote on its report's item, from the record's `stages`, held
 * against the report's own sentence (`paragraphs`, none where the text was not
 * read). Null where the committee passed the item on instead of voting on it.
 */
export function committeeVoteOf(stages: readonly RawStage[] | null | undefined, paragraphs: readonly string[]): CommitteeVote | null {
  const found = voteStagesOf(stages)
  if (!found.length) {
    return (stages ?? []).some((s) => PASSED_ON.test(stripHtmlToText(s?.text ?? ''))) ? null : { votes: null, unread: 'form' }
  }
  const { recommends } = found[0]!
  const votes: RecordedVote[] = []
  for (const stage of found) {
    const said = stage.recommends === recommends ? stageVotesOf(stage.said) : null
    if (!said) return { votes: null, unread: 'form' }
    for (const vote of said) {
      if (recommends === 'adoption') addVote(votes, vote)
      // „einstimmig" is the record's word for the refusal, not for the item.
      else if ('einstimmig' in vote) return { votes: null, unread: 'form' }
      else addVote(votes, { infavor: vote.against, against: vote.infavor })
    }
  }
  const sentence = voteSentenceOf(paragraphs, recommends)
  const stated = sentence ? sentenceVotesOf(sentence, recommends) : null
  if (stated && !sameVotes(votes, stated)) return { votes: null, unread: 'contradiction' }
  return { votes, refused: recommends === 'refusal' }
}

/** What names an item among a report's: no title, no citation. */
export type ItemRef = Pick<MainItem, 'gp' | 'ityp' | 'inr'>

/**
 * The reading `vote` of a report as an answer for the page of `item`: the
 * vote is on the items the report is on (`mainItemsOfReport`). Null where it
 * names others and not this one, which none of 1,286 cached reports does
 * (GP XX to XXVIII, 26.12.2026) and no wrong link may turn into a vote. A
 * record that names none has not said what was voted on: unread, not silent.
 */
export function voteOnItem(vote: CommitteeVote | null, mainItems: readonly ItemRef[], item: ItemRef): CommitteeVote | null {
  if (!vote) return null
  if (!mainItems.length) return { votes: null, unread: 'form' }
  return mainItems.some((m) => m.gp === item.gp && m.ityp === item.ityp && m.inr === item.inr) ? vote : null
}
