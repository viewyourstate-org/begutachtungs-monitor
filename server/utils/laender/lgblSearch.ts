/**
 * The Kundmachung of a Land's draft, found by the monitor itself in the
 * Landesgesetzblatt (22.10.2026) — for the Länder whose own pages stop at
 * the Begutachtung (Salzburg, Wien, Oberösterreich's Verordnungen).
 *
 * BY TITLE, and measured before it was built:
 * on the 83 Oberösterreich Gesetze whose Landtag record names the LGBl, 77
 * right, 2 wrong, 4 not found; on Salzburg's closed drafts since 2015,
 * 91,5 % found. Held against the texts (a law's Regierungsvorlage, which RIS
 * links, and a Verordnung's own Landesgesetzblatt), the title search is right
 * on 262 of 267 Salzburg laws and 355 of 357 Verordnungen (22.10.2026). The
 * rule that carried it:
 *
 * - Candidates: the Land's LGBl of the matching type (a Gesetz is a
 *   Landes(verfassungs)gesetz, a Verordnung a Verordnung or Kundmachung),
 *   kundgemacht 0–730 days after the draft's start (or Fristende).
 * - Similarity on the DISTINCTIVE words only — law names, places, the
 *   subject. The template („Gesetz, mit dem das Salzburger … geändert
 *   wird") is stop words: whole-string similarity made the
 *   Wettunternehmergesetz look like the Landwirtschaftskammergesetz.
 * - Accepted when at least 80 % of the draft's words stand in the LGBl's
 *   title; the best by F1, and among equals the earliest.
 * - A law the Landtag passed on or before the draft's Frist is not its
 *   outcome (04.12.2026, `lawDecidedAt`): laws only, and only where the
 *   draft has a Frist. Asked of the rest it removes right finds: Burgenland
 *   issues Verordnungen before its own Frist ends, and Salzburg's register
 *   dates some drafts after their law's Beschluss.
 *
 * - Where the Land says so little that a wrong find cannot be told
 *   (Oberösterreich's Verordnungen, 26.12.2026), one Landesgesetzblatt
 *   carries out one draft (`ONE_DRAFT_PER_LGBL`).
 *
 * Two guards were built and taken out again the same day, each refuted by
 * the oracle:
 * - An F1 floor against omnibus laws: all seven oracle finds below F1 0,4
 *   are RIGHT — a short-named law („Oö. Deregulierungsgesetz 2025") is
 *   kundgemacht under a title that lists every law it amends.
 * - One LGBl, one draft, for every Land: the oracle holds two
 *   Begutachtungen of the Feuerwehrgesetz (2023, 2024) and one
 *   Kundmachung. A second round shares the first one's LGBl. (The twelve
 *   Salzburg „drafts" claiming one LGBl were one draft filed as twelve
 *   annexes — `salzburgDrafts`.)
 *
 * What it cannot see: the same law amended twice inside the window takes
 * the earlier Kundmachung (both oracle errors). Hence the asymmetry the
 * page keeps, as for the Bund's Verordnungen: a find stands with
 * its link, to be checked; a miss is „keine Kundmachung gefunden", never
 * „nicht kundgemacht".
 */
import type { LandCode, LandConsultation, LandStage } from '#shared/types'
import type { LgblLawMeta } from './landLaws'
import { landDate } from './draftKind'

export interface LgblEntry {
  /** „LGBl. Nr. 57/2026" */
  nr: string
  /** RIS's type: Landesgesetz, Landesverfassungsgesetz, Verordnung, Kundmachung, Sonstiges. */
  typ: string
  titel: string
  /** ISO date of the Kundmachung. */
  datum: string
  /** The ELI link RIS gives. */
  url: string | null
  /** A law's further fields — route, Beschluss, materials (`lawMetaOf`, 10.11.2026); absent on Verordnungen. */
  meta?: LgblLawMeta
}

/** Per draft: the find, or why there is none. */
export type LgblResult =
  | { state: 'gefunden'; stage: LandStage }
  | { state: 'nicht-gefunden' }
  /** Begun before the authentic Landesgesetzblatt in RIS (2015; Wien 2014). */
  | { state: 'vor-ris' }

const WINDOW_DAYS = 730
const MIN_CONTAINMENT = 0.8

const TYPES: Record<LandConsultation['kind'], ReadonlySet<string>> = {
  gesetz: new Set(['Landesgesetz', 'Landesverfassungsgesetz']),
  verordnung: new Set(['Verordnung', 'Kundmachung']),
}

/** The months as Austrian law writes them, for a day in a title. */
export const MONTHS = 'jänner|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember'
const STOP = new Set(`gesetz gesetzes landesgesetz verordnung kundmachung landesverfassungsgesetz mit dem der die das des den wird werden
geändert geaendert änderung aenderung erlassen erlassung und sowie über ueber zur zum von vom für fuer ein eine einer eines im in an auf
salzburger salzburg oö oberösterreichische oberösterreich wiener wien tiroler tirol kärntner kärnten
burgenländische burgenländischen burgenländisches burgenland bgld nö niederösterreichische niederösterreichischen niederösterreich
steiermärkische steiermärkischen steiermärkisches steiermark stmk vorarlberger vorarlberg landesregierung landeshauptmannes landeshauptfrau landeshauptmann land landes
inkl textgegenüberstellung tgü erläuterungen novelle betreffend durch`.split(/\s+/))

/** The title reduced to what can match: no date, no years, no punctuation. */
export function lgblNorm(title: string): string {
  return title.toLowerCase()
    .replace(new RegExp(`\\bvom \\d{1,2}\\. (?:${MONTHS}) \\d{4}`, 'gu'), ' ')
    .replace(/\b(?:der|des) (?:oö\. |salzburger |wiener |tiroler |kärntner |burgenländischen |nö |steiermärkischen |vorarlberger )?landesregierung\b/gu, ' ')
    .replace(/\b(?:entwurf|begutachtung)\b/gu, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    // Years wander between draft and Kundmachung („Novelle 2024" → „2025").
    .replace(/\b(?:19|20)\d\d\b/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** The distinctive words: the title without its template. */
export function lgblWords(title: string): Set<string> {
  return new Set(lgblNorm(title).split(' ').filter((w) => w.length > 1 && !STOP.has(w)))
}

/** Whether a Landesgesetzblatt is about the draft's matter: at least half of the draft's distinctive words stand in its title. */
export function sameMatter(draftTitle: string, lgblTitle: string): boolean {
  const words = lgblWords(draftTitle)
  const other = lgblWords(lgblTitle)
  return words.size > 0 && [...words].filter((w) => other.has(w)).length / words.size >= 0.5
}

const LAW_DATE_RE = new RegExp(`^\\s*(?:Landes)?(?:verfassungs)?gesetz\\s+vom\\s+(\\d{1,2})\\.\\s*(${MONTHS})\\s+(\\d{4})`, 'iu')

/**
 * „Gesetz vom 30. September 2026, mit dem …" — the Landtag's Beschluss, as
 * the title of a law carries it in Burgenland, Kärnten, Salzburg, the
 * Steiermark and Tirol; the day Steiermark, Tirol and Kärnten give in no
 * field. A law's title only: a Verordnung's date is the government's, and
 * not always right (Burgenland's LGBl. Nr. 10/2024 is dated a year early).
 * A date that does not exist is none (`landDate`).
 */
export function titleDecisionDate(title: string): string | null {
  const m = LAW_DATE_RE.exec(title)
  return m ? landDate(`${m[1]}. ${m[2]} ${m[3]}`) : null
}

/**
 * The day the Landtag passed a law: RIS's field where it has one, else the
 * title's — the two agree on 850 of the 851 laws that carry both, once a
 * day apart. Null for anything but a law: a Verordnung has no Beschluss.
 */
export function lawDecidedAt(e: LgblEntry): string | null {
  return TYPES.gesetz.has(e.typ) ? e.meta?.beschluss ?? titleDecisionDate(e.titel) : null
}

const DAY_MS = 86_400_000

/**
 * The Länder where one Landesgesetzblatt carries out one Verordnungsentwurf
 * of this search. Oberösterreich's (26.12.2026): of 134 closed ones two
 * claimed another draft's, and nothing on the Land's pages contradicts a
 * wrong find. A second round of the same Verordnung then keeps the
 * Landesgesetzblatt for one of its two drafts, and the other says „keine
 * Kundmachung gefunden", the weaker claim (`docs/decisions/laender.md`).
 */
const ONE_DRAFT_PER_LGBL: readonly LandCode[] = ['ooe']

interface Claim { entry: LgblEntry; f1: number; candidates: number }

/** A draft in the search: its reference day, its claim, and the Landesgesetzblätter another draft holds (`settleDoubleClaims`). */
interface Searched { draft: LandConsultation; ref: string; claim: Claim | null; taken: Set<string> }

/** A search's best candidate, and whether one the words matched was set aside: passed too early, or another draft's. */
interface Search { best: Claim | null; setAside: boolean }

/** The best candidate for one draft. */
function bestFor(draft: LandConsultation, index: readonly IndexedEntry[], ref: string, taken: ReadonlySet<string>): Claim | null {
  const full = bestForWords(lgblWords(draft.title), draft, index, ref, taken)
  if (full.best) return full.best
  // The whole title was found, in a law passed before the Frist ended or in
  // another draft's: a looser search would only find another law, a later
  // amendment of the same one.
  if (full.setAside) return null
  // A draft that explains itself in brackets the Kundmachung leaves out
  // („… Fischereiverordnung geändert wird (Managementmaßnahme Signalkrebs
  // Pacifastacus leniusculus)", „(NG-VO)"): once more without them, where
  // what remains still says what law it is — two distinctive words, or one
  // that is a law's name.
  const core = lgblWords(draft.title.replace(/\([^)]*\)/g, ' '))
  const named = core.size === 1 && /^.{8,}(?:gesetz|verordnung|ordnung|statut)$/.test([...core][0]!)
  return core.size >= 2 || named ? bestForWords(core, draft, index, ref, taken).best : null
}

function bestForWords(words: Set<string>, draft: LandConsultation, index: readonly IndexedEntry[], ref: string, taken: ReadonlySet<string>): Search {
  if (!words.size) return { best: null, setAside: false }
  const from = Date.parse(ref)
  const to = from + WINDOW_DAYS * DAY_MS
  let best: Claim | null = null
  let candidates = 0
  let setAside = false
  for (const e of index) {
    if (!TYPES[draft.kind].has(e.entry.typ)) continue
    const at = Date.parse(e.entry.datum)
    if (at < from || at > to) continue
    let shared = 0
    for (const w of words) if (e.words.has(w)) shared++
    if (shared / words.size < MIN_CONTAINMENT - 1e-9) continue
    // Passed before its Begutachtung ended, a law is not this draft's (see above).
    if (e.decidedAt !== null && draft.deadline !== null && e.decidedAt <= draft.deadline) {
      setAside = true
      continue
    }
    const f1 = (2 * shared) / (words.size + e.words.size)
    candidates++
    // Another draft's, but still a candidate by its title: what is left is not the single one.
    if (taken.has(e.entry.nr)) {
      setAside = true
      continue
    }
    if (!best || f1 > best.f1 + 1e-4 || (Math.abs(f1 - best.f1) <= 1e-4 && e.entry.datum < best.entry.datum)) {
      best = { entry: e.entry, f1, candidates: 0 }
    }
  }
  if (best) best.candidates = candidates
  return { best, setAside }
}

/** Between two drafts for one Landesgesetzblatt: the better fit of the title, at a tie the nearer Frist; 0 where neither says. */
function heldBetter(a: Searched, b: Searched): number {
  const f1 = b.claim!.f1 - a.claim!.f1
  return Math.abs(f1) > 1e-4 ? f1 : b.ref.localeCompare(a.ref)
}

/**
 * One Landesgesetzblatt, one draft (`ONE_DRAFT_PER_LGBL`): of several that
 * claim one, the better holder keeps it and the others search on without
 * it, until no two claim the same. Where nothing tells two apart, neither
 * keeps it. Ends, since each round takes a candidate from a draft for good.
 */
function settleDoubleClaims(searched: readonly Searched[], index: readonly IndexedEntry[]): void {
  for (;;) {
    const holders = new Map<string, Searched[]>()
    for (const s of searched) if (s.claim) holders.set(s.claim.entry.nr, [...(holders.get(s.claim.entry.nr) ?? []), s])
    const doubles = [...holders].filter(([, claimants]) => claimants.length > 1)
    if (!doubles.length) return
    for (const [nr, claimants] of doubles) {
      const [best, second] = claimants.sort(heldBetter)
      const keeper = heldBetter(best!, second!) === 0 ? null : best
      for (const s of claimants) {
        if (s === keeper) continue
        s.taken.add(nr)
        s.claim = bestFor(s.draft, index, s.ref, s.taken)
      }
    }
  }
}

interface IndexedEntry { entry: LgblEntry; words: Set<string>; decidedAt: string | null }

/**
 * The day a draft's search starts from, or null where no search can answer:
 * the Land records its stage itself, its Frist still runs, or the Land
 * names neither start nor Frist and so no window to search.
 */
export function lgblSearchDay(draft: Pick<LandConsultation, 'stage' | 'startedAt' | 'deadline'>, today: string): string | null {
  if (draft.stage !== undefined || (draft.deadline !== null && draft.deadline >= today)) return null
  return draft.startedAt ?? draft.deadline
}

/**
 * Every closed draft of one Land against that Land's Landesgesetzblatt;
 * those no search can answer are left out (`lgblSearchDay`).
 */
export function matchLgbl(
  drafts: readonly LandConsultation[],
  lgbl: readonly LgblEntry[],
  today: string,
): Map<string, LgblResult> {
  const results = new Map<string, LgblResult>()
  if (!lgbl.length) return results
  const index: IndexedEntry[] = lgbl.map((entry) => ({ entry, words: lgblWords(entry.titel), decidedAt: lawDecidedAt(entry) }))
  const risSince = lgbl.reduce((min, e) => (e.datum < min ? e.datum : min), lgbl[0]!.datum)

  const searched: Searched[] = []
  for (const draft of drafts) {
    const ref = lgblSearchDay(draft, today)
    if (!ref) continue
    const taken = new Set<string>()
    searched.push({ draft, ref, claim: bestFor(draft, index, ref, taken), taken })
  }
  settleDoubleClaims(searched.filter((s) => s.draft.kind === 'verordnung' && ONE_DRAFT_PER_LGBL.includes(s.draft.land)), index)

  for (const { draft, ref, claim } of searched) {
    if (claim) {
      results.set(draft.id, {
        state: 'gefunden',
        stage: {
          station: 'bgbl',
          label: 'Kundgemacht',
          detail: claim.entry.nr,
          date: claim.entry.datum,
          url: claim.entry.url,
          via: 'suche',
          unique: claim.candidates === 1,
        },
      })
    } else {
      // A miss means something only where RIS covers the window: a draft
      // begun before the Land's first LGBl in RIS may have been kundgemacht
      // before it too.
      results.set(draft.id, { state: ref < risSince ? 'vor-ris' : 'nicht-gefunden' })
    }
  }
  return results
}
