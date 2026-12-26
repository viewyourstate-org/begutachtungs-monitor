/**
 * The articles of the Parlamentskorrespondenz about one item, each placed at
 * the step of Parliament's procedure it reports on (08.12.2026,
 * `docs/research/debatte-um-entwuerfe.md` §5.1, decision A1).
 *
 * THE FIELD. `content.correspondence[]` of the detail JSON:
 * `{ additional, title, date: "dd.mm.yyyy", url: "/aktuelles/pk/jahr_2021/pk1022#XXVII_I_01042" }`.
 * The anchor leads to the article's section about this item: 43 % of the
 * articles cover several items, and the title can be about another of them
 * (1042 d.B. XXVII links „Bundesrat gibt grünes Licht für umfassende Novelle
 * zum Telekommunikationsgesetz"). `additional` is false on every link in the
 * caches (5,817 on 1,357 records of Vorlagen and Anträge, 4,228 on 1,227
 * Anliegen, 08.12.2026), so what true would mean cannot be read off the
 * data; it is not read, and an article is shown whatever it says.
 *
 * THE STEP. Parliament places most articles itself: a phase of the Verlauf
 * carries its own `correspondence[]`, a subset of the item's (none outside
 * it). What it leaves out — mostly the „Neu im …ausschuss" of the arrival,
 * which no phase lists — is placed by the monitor (`assignArticles`), in
 * this order:
 *   1. Parliament's phase;
 *   2. an arrival's title („Neu im …", „Vorlagen: …") → the arrival;
 *   3. the first of „Bundesrat", „Nationalrat", „…ausschuss" in the title →
 *      that chamber's or committee's step, where the record has it (a
 *      committee „des Bundesrates" is the Bundesrat's);
 *   4. the day, where it falls in exactly one step's span of stage dates;
 *   5. else unplaced: the page lists it apart and says nothing of a step
 *      („Ab Oktober in Kraft: …", after the procedure).
 * Over 744 Vorlagen and 183 Anträge a phase places 3,304 of 4,238 articles
 * (08.12.2026).
 *
 * PURE MODULE — only relative imports.
 */
import type { CorrespondenceArticle, ParliamentStep } from '../../../shared/types'
import { parliamentPathname } from '../../../shared/utils/safeExternalUrl'
import { parseGermanDate } from './dates'
import { absolutizeUrl, stripHtmlToText } from './htmlText'
import { stepOfPhase, type RawVerlaufPhase } from './phases'

/** One link of `correspondence[]` as the record gives it. */
export interface RawCorrespondence {
  additional?: boolean | null
  title?: string | null
  date?: string | null
  url?: string | null
}

/** A phase as the placing reads it: its name, its stages' days, and its own articles. */
export interface RawCorrespondencePhase extends RawVerlaufPhase {
  correspondence?: RawCorrespondence[] | null
}

const ARTICLE_PATH = /^\/aktuelles\/pk\//
const ARRIVAL_TITLE = /^(?:Neu im\b|Vorlagen?\s*[:.])/i
/**
 * The words of a title that name a step, by where they stand: the first one
 * wins. A committee named as the Bundesrat's („EU-Ausschuss des
 * Bundesrates: …") is the Bundesrat's, not the Nationalrat's committee: its
 * word stands where „Ausschuss" stands, and at a tie the earlier entry here
 * wins, so it comes before the plain committee.
 */
const STEP_WORDS: readonly { cue: 'br' | 'nr' | 'ausschuss'; re: RegExp }[] = [
  { cue: 'br', re: /\bBundesr(?:at|ates|äte|ätin)\b/ },
  { cue: 'nr', re: /\bNationalr(?:at|ates|äte|ätin)\b/ },
  { cue: 'br', re: /ausschuss(?:es)?(?=\s+des\s+Bundesrate?s\b)/i },
  { cue: 'ausschuss', re: /ausschuss(?:es)?\b/i },
]

/** An article's link: absolute, on Parliament's path of the Korrespondenz, anchor kept; else null. */
export function articleUrlOf(url: unknown): string | null {
  if (typeof url !== 'string') return null
  const abs = absolutizeUrl(url)
  const path = parliamentPathname(abs)
  return abs && path && ARTICLE_PATH.test(path) ? abs : null
}

interface Span {
  step: ParliamentStep
  from: string
  to: string
}

/** Each phase of a known name with the span of its stages' days, in the record's order. */
function spansOf(phases: readonly RawCorrespondencePhase[]): Span[] {
  const spans: Span[] = []
  for (const p of phases) {
    const step = stepOfPhase(p?.name)
    if (!step) continue
    const days = (Array.isArray(p.stages) ? p.stages : [])
      .map((s) => parseGermanDate(s?.date))
      .filter((d): d is string => d !== null)
      .sort()
    if (days.length) spans.push({ step, from: days[0]!, to: days.at(-1)! })
  }
  return spans
}

/** The step a title's first step word names, where the record has such a step. */
function stepOfTitle(title: string, date: string | null, spans: readonly Span[]): ParliamentStep | null {
  const has = (s: ParliamentStep) => spans.some((x) => x.step === s)
  const within = (s: ParliamentStep) => date !== null && spans.some((x) => x.step === s && x.from <= date && date <= x.to)
  if (ARRIVAL_TITLE.test(title)) return has('einlangen-nr') ? 'einlangen-nr' : has('einlangen-br') ? 'einlangen-br' : null
  const first = STEP_WORDS
    .map((w) => ({ cue: w.cue, at: title.search(w.re) }))
    .filter((w) => w.at >= 0)
    .sort((a, b) => a.at - b.at)[0]
  switch (first?.cue) {
    case 'br': {
      const steps: ParliamentStep[] = ['plenum-br', 'ausschuss-br', 'einlangen-br']
      return steps.find(within) ?? steps.find(has) ?? null
    }
    case 'nr': {
      const steps: ParliamentStep[] = ['plenum-nr', 'erste-lesung-nr']
      return steps.find(within) ?? steps.find(has) ?? null
    }
    case 'ausschuss':
      return has('ausschuss-nr') ? 'ausschuss-nr' : has('ausschuss-br') ? 'ausschuss-br' : null
    default:
      return null
  }
}

/** The one step whose span holds the day; null where none or several do. */
function stepOfDate(date: string | null, spans: readonly Span[]): ParliamentStep | null {
  if (!date) return null
  const steps = new Set(spans.filter((s) => s.from <= date && date <= s.to).map((s) => s.step))
  return steps.size === 1 ? [...steps][0]! : null
}

/**
 * The record's articles, each with its step and who placed it, in the
 * record's order. An entry without a link on Parliament's path of the
 * Korrespondenz or without a title is no article and goes.
 */
export function assignArticles(content: {
  correspondence?: RawCorrespondence[] | null
  phase?: RawCorrespondencePhase[] | null
} | null | undefined): CorrespondenceArticle[] {
  const raw = Array.isArray(content?.correspondence) ? content.correspondence : []
  if (!raw.length) return []
  const phases = Array.isArray(content?.phase) ? content.phase : []
  // Parliament's own placing: the phases' lists, by the link.
  const byParliament = new Map<string, ParliamentStep>()
  for (const p of phases) {
    const step = stepOfPhase(p?.name)
    if (!step || !Array.isArray(p.correspondence)) continue
    for (const a of p.correspondence) {
      const url = articleUrlOf(a?.url)
      if (url && !byParliament.has(url)) byParliament.set(url, step)
    }
  }
  const spans = spansOf(phases)
  const articles: CorrespondenceArticle[] = []
  for (const a of raw) {
    const url = articleUrlOf(a?.url)
    const title = stripHtmlToText(a?.title ?? '')
    if (!url || !title) continue
    const date = parseGermanDate(a?.date)
    const placed = byParliament.get(url)
    if (placed) {
      articles.push({ date, title, url, step: placed, placedBy: 'parlament' })
      continue
    }
    const step = stepOfTitle(title, date, spans) ?? stepOfDate(date, spans)
    articles.push({ date, title, url, step, placedBy: step ? 'monitor' : null })
  }
  return articles
}

/**
 * The record's list as a cache may keep it (the Anliegen's reduced record):
 * the item's articles and each phase's, cut to the four fields.
 */
export function reduceCorrespondence(list: RawCorrespondence[] | null | undefined): RawCorrespondence[] | null {
  if (!Array.isArray(list) || !list.length) return null
  return list
    .filter((a) => articleUrlOf(a?.url))
    .map((a) => ({ additional: a.additional ?? null, title: a.title ?? null, date: a.date ?? null, url: a.url ?? null }))
}
