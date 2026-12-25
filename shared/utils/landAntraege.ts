/**
 * The Landtag motions that carry a draft law (19.12.2026,
 * `docs/research/umsetzungsplan-landtag-initiativantraege.md`, section 0):
 * which Länder are followed, their words, their page's address, the cut by
 * a span and the join to the laws they became. The readers are in
 * `server/utils/laender/antraege/`; the rows and their facets in
 * `app/utils/landAntraege.ts`.
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { DraftStation, LandAntraegeReason, LandAntrag, LandAntragJoin, LandAntragState, LandCode, LandLaw } from '../types'
import { isClosedSource } from './closedSources'
import { listDe } from './draftList/listDe'
import { formatDateDe } from './format'
import { gapDe, type GapKind } from './gaps'
import { LAND_CODES, LAND_DRAFTS_CLOSED, LAND_NAME, LAND_SLUG, landDraftPath, landLawPath } from './laender'
import { landPagePath } from './pagePaths'
import { inDateWindow, type DateWindow } from './periodCalendar'

/**
 * The Länder whose Landtag's motions have a reader and a page, by decision
 * 2A of 18.12.2026 (all readable registers): the seven of the plan. Which
 * of them are read now is `LAND_ANTRAEGE_READ`; the page of one that is not
 * says so (`/api/laender/:land/antrag/:id`). A Land here without a reader in
 * `LAND_ANTRAG_READERS` answers `notFollowed`, with its gap sentence
 * (`landAntraegeGapNotesDe`); `tests/landAntraege.test.ts` holds every
 * reader to this list.
 */
export const LAND_ANTRAEGE_FOLLOWED: readonly LandCode[] = ['bgld', 'noe', 'ooe', 'sbg', 'stmk', 'vbg', 'w']

/** Of those, the Länder whose register is not read (`closedSources.ts`). */
export const LAND_ANTRAEGE_CLOSED: readonly LandCode[] = LAND_ANTRAEGE_FOLLOWED.filter((land) => isClosedSource(`antraege-${land}`))

/** Of those, the Länder whose register is read now: what the lists offer and what the pages name as read. */
export const LAND_ANTRAEGE_READ: readonly LandCode[] = LAND_ANTRAEGE_FOLLOWED.filter((land) => !LAND_ANTRAEGE_CLOSED.includes(land))

/**
 * The Länder the monitor does not follow, each with its reason, as the
 * rest of a „Nicht im Monitor" sentence (`landAntraegeGapNotesDe`):
 * Kärnten's website lets no program read it (`LAND_DRAFTS_CLOSED`),
 * Tirol's Landtag lets no program read its Landtagsevidenz (15.12.2026).
 * Each reason names its Land, so all of them follow one sentence
 * (20.12.2026: two sentences of the same gap read as clutter).
 */
export const LAND_ANTRAEGE_NOT_FOLLOWED_DE: Readonly<Partial<Record<LandCode, string>>> = {
  // The Landtag's lists stand on the Land's website, which lets no program read it. Before that was known, one session's
  // list was read (18.12.2026): no motion carrying a draft law on it, which is the reason once the website opens.
  ktn: LAND_DRAFTS_CLOSED.includes('ktn')
    ? 'Die Website des Landes Kärnten ist für Programme gesperrt.'
    : 'Kärntens Sitzungslisten führen Anträge ohne Nummer und ohne ihren weiteren Weg.',
  t: 'Tirols Landtag lässt seine Landtagsevidenz nicht von Programmen lesen.',
}

/** The words (19.12.2026): the house's word for a member's motion, as the Bund's rows and the hint under „Klubs" say it. */
export const LAND_ANTRAG_DE = {
  one: 'Initiativantrag',
  many: 'Initiativanträge',
  /** The page's identity line and title: „Initiativantrag im Landtag". */
  page: 'Initiativantrag im Landtag',
  /** The link to the register's own page of the motion. */
  source: 'Im Landtag ansehen',
} as const

/** A motion's page: `/laender/steiermark/antraege/xix-1784-1`, beside the Land's drafts and laws. */
export function landAntragPath(land: LandCode, id: string): string {
  return landPagePath(LAND_SLUG[land], 'antrag', id)
}

/**
 * The Länder `?land=` names (`/api/laender/antraege`): one, repeated or
 * comma-separated, in `LAND_CODES` order; every Land where it names none;
 * null where it names a code the monitor does not know (400).
 */
export function landsOfQuery(value: unknown): LandCode[] | null {
  const raw = (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value])
    .flatMap((v) => String(v).split(','))
    .map((v) => v.trim())
    .filter(Boolean)
  if (!raw.length) return [...LAND_CODES]
  if (raw.some((v) => !(LAND_CODES as readonly string[]).includes(v))) return null
  return LAND_CODES.filter((l) => raw.includes(l))
}

/** A law row's key (`lawRow`), so a motion that stands for its law keeps the row's place when the laws arrive. */
export function landLawRowKey(land: LandCode, law: { year: number; number: number }): string {
  return `law-${land}-${law.year}-${law.number}`
}

/** A motion's own row's key: its law's where it became one, so nothing jumps when the laws arrive. */
export function landAntragRowKey(a: Pick<LandAntrag, 'land' | 'id'>, join: Pick<LandAntragJoin, 'law' | 'draftId'> | null | undefined): string {
  return join ? landLawRowKey(a.land, join.law) : `landantrag-${a.land}-${a.id}`
}

/** „LGBl. Nr. 57/2026", the gazette's own spelling. */
export function lgblCitationDe(law: { year: number; number: number }): string {
  return `LGBl. Nr. ${law.number}/${law.year}`
}

/** The page that stands for a motion that became a law: its draft's, else its law's. Null for one that did not. */
export function landAntragMovedTo(land: LandCode, join: LandAntragJoin | null | undefined): string | null {
  if (!join) return null
  return join.draftId ? landDraftPath(land, join.draftId) : landLawPath(land, join.law)
}

/** The station a motion stands at (the tabs): the Landtag until promulgated, then the Landesgesetzblatt. */
export function landAntragStationOf(state: LandAntragState): DraftStation {
  return state === 'promulgated' ? 'bgbl' : 'parlament'
}

/**
 * A reader's motions cut to a span by the day they were brought in
 * (`/api/laender/antraege`). A reader returns whole Landtag periods; a
 * motion without that day stays, since the register put it in a period
 * the span overlaps and nothing places it outside.
 */
export function landAntraegeInWindow<T extends Pick<LandAntrag, 'date'>>(items: readonly T[], window: DateWindow): T[] {
  return items.filter((a) => !a.date || inDateWindow(a.date, window))
}

/**
 * One row per item (19.12.2026, as the Bund's `joinAntragLaws`): a motion
 * that became a law is the row of that law, carrying the motion's facts
 * (`antragOfLaw`, by the law row's key), and no row of its own; one whose
 * law is a draft's of the register is that draft's row, and none of its
 * own. The rest are rows of their own (`own`): among them a motion whose
 * law is not among `laws` — the laws on their way (`null`), or a law of
 * another span — under its law's key, so it becomes the law's row without
 * a jump. Joined on the server only (`LandAntragJoin`), never by title.
 */
export function joinLandAntraege(
  motions: readonly LandAntrag[],
  joins: Partial<Record<LandCode, Record<string, LandAntragJoin>>>,
  laws: readonly Pick<LandLaw, 'land' | 'year' | 'number'>[] | null,
): { antragOfLaw: Map<string, LandAntrag>; own: LandAntrag[] } {
  const lawKeys = new Set((laws ?? []).map((l) => landLawRowKey(l.land, l)))
  const antragOfLaw = new Map<string, LandAntrag>()
  const own: LandAntrag[] = []
  for (const a of motions) {
    const join = joins[a.land]?.[a.id]
    if (join?.draftId) continue
    const key = join ? landLawRowKey(a.land, join.law) : null
    if (key && lawKeys.has(key) && !antragOfLaw.has(key)) antragOfLaw.set(key, a)
    else own.push(a)
  }
  return { antragOfLaw, own }
}

/**
 * A motion's state in the house's row grammar (`ANTRAG_STATE_DE` of the
 * Bund's Initiativanträge): the Landtag's place of the step, never a word
 * the register did not give. „Im Landtag in Behandlung" while the register
 * says it is open; `committee` claims the committee's report and nothing
 * of the plenary (Salzburg's and Oberösterreich's registers prove the
 * report only), so it says the report with its day, never „im Ausschuss"
 * or „noch nicht beschlossen"; an unknown state the weakest the evidence
 * carries, „Im Landtag eingebracht", with the register's own word beside
 * it, verbatim.
 */
const LAND_ANTRAG_STATE_DE: Record<LandAntragState, string> = {
  open: 'Im Landtag in Behandlung',
  committee: 'Ausschussbericht',
  decided: 'Im Landtag beschlossen',
  rejected: 'Im Landtag abgelehnt',
  withdrawn: 'Zurückgezogen',
  ended: 'Im Landtag erledigt',
  promulgated: 'Kundgemacht',
  unknown: 'Im Landtag eingebracht',
}

/** Line 1 and line 2 of a motion's state, for its row and its page. */
export function landAntragStateDe(a: Pick<LandAntrag, 'state' | 'stateLabel' | 'stateDate' | 'date' | 'lgbl'>, join?: LandAntragJoin | null): { label: string; detail: string | null } {
  const filed = a.date ? `eingebracht am ${formatDateDe(a.date)}` : null
  const on = a.stateDate ? `am ${formatDateDe(a.stateDate)}` : filed
  const label = LAND_ANTRAG_STATE_DE[a.state]
  switch (a.state) {
    case 'open':
      return { label, detail: filed }
    case 'committee':
      return { label, detail: a.stateDate ? `vom ${formatDateDe(a.stateDate)}` : filed }
    case 'promulgated': {
      const law = join?.law ?? a.lgbl
      return { label, detail: law ? lgblCitationDe(law) : on }
    }
    case 'unknown':
      return { label, detail: a.stateLabel ? `Stand laut Landtag: „${a.stateLabel}“` : filed }
    default:
      return { label, detail: on }
  }
}

/** „im Landtag Steiermark", „in den Landtagen Burgenland und Wien". */
export function landtageDe(lands: readonly LandCode[]): string {
  const names = listDe(lands.map((l) => LAND_NAME[l]))
  return lands.length === 1 ? `im Landtag ${names}` : `in den Landtagen ${names}`
}

/**
 * The state of one Land's motions, as the list knows it: the answer's, or
 * that of a Land not asked. `pending`: the register's read is still on its
 * way; it is no gap, and the list says so in its own words.
 */
export type LandAntraegeState = 'ok' | 'pending' | 'unavailable' | 'unreadable' | 'notFollowed'

/**
 * A reason a Land's motions of the span are not all shown, as its „Nicht
 * im Monitor" sentence (`LandAntraegeReason`); `joinsUnread` is said with
 * the other Länder's in one sentence (`landAntraegeGapNotesDe`), so null.
 */
export function landAntraegeReasonDe(land: LandCode, reason: LandAntraegeReason): string | null {
  const motions = `${LAND_ANTRAG_DE.many} im Landtag ${LAND_NAME[land]}`
  switch (reason.kind) {
    case 'beforeFloor':
      return gapDe('outOfScope', `${motions}, eingebracht vor dem ${formatDateDe(reason.from)}, dem Beginn der ersten Landtagsperiode, die der Monitor liest.`)
    case 'olderForm':
      return gapDe('outOfScope', `${motions}, eingebracht vor dem ${formatDateDe(reason.from)}. Das Register des Landtags ${LAND_NAME[land]} zeigt diese Anträge nur in einer älteren Seitenform, die der Monitor nicht liest.`)
    case 'joinsUnread':
      return null
  }
}

/**
 * Why the motions in registers of `closedSources.ts` are not read, after the
 * Landtage it is said of (maintainer, 24.12.2026). „Sie" are the motions, not
 * the registers: Oberösterreich's and Salzburg's documents on drafts and laws
 * stand in the same registers and are read (maintainer, 25.12.2026).
 */
export function landRegisterClosedDe(count: number, subject: 'der Monitor' | 'er' = 'der Monitor'): string {
  return count === 1
    ? `Ob ${subject} sie lesen darf, ist mit dem Landtag noch nicht geklärt.`
    : `Ob ${subject} sie lesen darf, ist mit den Landtagen noch nicht geklärt.`
}

/** The same in a list's gap, beside the reasons of other Länder, so it names whose motions it speaks of. */
function closedReasonDe(lands: readonly LandCode[]): string {
  const names = listDe(lands.map((l) => LAND_NAME[l]))
  const [whose, which] = lands.length === 1 ? ['des Landtags', 'diesem Landtag'] : ['der Landtage', 'diesen Landtagen']
  return `Ob der Monitor die ${LAND_ANTRAG_DE.many} ${whose} ${names} lesen darf, ist mit ${which} noch nicht geklärt.`
}

/** The same for `/quellen`: a source's page, no gap in a list. */
export function landRegistersClosedDe(lands: readonly LandCode[]): string {
  const names = listDe(lands.map((l) => LAND_NAME[l]))
  return `Die Anträge aus ${lands.length === 1 ? `dem Register des Landtags ${names}` : `den Registern der Landtage ${names}`} liest der Monitor nicht. ${landRegisterClosedDe(lands.length, 'er')}`
}

/**
 * The gap sentences of the motions (19.12.2026), each Land named once per
 * sentence, in `LAND_CODES` order: the Länder not followed in one, and
 * after it the reasons there are, each naming its Länder — Kärnten's and
 * Tirol's (`LAND_ANTRAEGE_NOT_FOLLOWED_DE`), and that of the registers not
 * read (24.12.2026, `closedSources.ts`; a sentence apart from the others
 * until 25.12.2026); then each Land's reasons the answer gives (`reasons`: the
 * span reaches before the periods followed, or before the day a register's
 * older page form begins), whatever its state; those whose register did not
 * answer in one; those whose
 * register answered and could not be read in one; those whose laws in RIS
 * could not be read in one (which of their motions became law). A read
 * still on its way is no gap and no sentence: the list's stripe shows it
 * (20.12.2026, maintainer).
 */
export function landAntraegeGapNotesDe(
  states: Partial<Record<LandCode, LandAntraegeState>>,
  reasons: Partial<Record<LandCode, readonly LandAntraegeReason[]>> = {},
): string[] {
  const of = (s: LandAntraegeState) => LAND_CODES.filter((l) => states[l] === s)
  const notes: string[] = []
  const said = (l: LandCode) => (reasons[l] ?? []).map((r) => landAntraegeReasonDe(l, r)).filter((s): s is string => s !== null)
  const closed = of('notFollowed').filter((l) => LAND_ANTRAEGE_CLOSED.includes(l))
  // A Land whose answer says why (`said`) stands in that sentence, not here too.
  const notFollowed = of('notFollowed').filter((l) => LAND_ANTRAEGE_NOT_FOLLOWED_DE[l] || closed.includes(l) || !said(l).length)
  const joinsUnread = LAND_CODES.filter((l) => reasons[l]?.some((r) => r.kind === 'joinsUnread'))
  const say = (kind: GapKind, lands: readonly LandCode[], rest = '') => {
    if (lands.length) notes.push(gapDe(kind, `${LAND_ANTRAG_DE.many} ${landtageDe(lands)}.${rest ? ` ${rest}` : ''}`))
  }
  say('outOfScope', notFollowed, [...notFollowed.map((l) => LAND_ANTRAEGE_NOT_FOLLOWED_DE[l]), closed.length ? closedReasonDe(closed) : null].filter(Boolean).join(' '))
  for (const l of LAND_CODES) if (states[l] !== undefined) notes.push(...said(l))
  say('unavailable', of('unavailable'))
  say('unreadable', of('unreadable'))
  if (joinsUnread.length) notes.push(gapDe('unavailable', `welche ${LAND_ANTRAG_DE.many} ${landtageDe(joinsUnread)} Gesetz wurden.`))
  return notes
}
