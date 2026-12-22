/**
 * The count line of a list of drafts (moved from `app/utils/draftFilters.ts`,
 * 22.12.2026), so the filtered feed says what the line says failed
 * (`draftCountFailedDe`).
 */
import type { AntragKind, LandCode, OpenVorlage, RisConsultationKind } from '../../types'
import { countLabelDe } from '../format'
import { gapDe } from '../gaps'
import { type DraftCountInput, emptyTermOf, laenderFailedTerm, laenderPendingTerm, RIS_PENDING } from './notes'
import { ALL_ARTS, type NormFilter } from './view'

/* The count line's terms, one per kind and in the Art filter's words. A
 * kind that counts none stays out; „andere" is the RIS kind `unbestimmt`,
 * none in GP XXVIII. */
const KIND_TERM: Record<RisConsultationKind, [one: string, many: string]> = {
  gesetz: ['Gesetzesentwurf', 'Gesetzesentwürfe'],
  verordnung: ['Verordnungsentwurf', 'Verordnungsentwürfe'],
  unbestimmt: ['anderer Entwurf', 'andere Entwürfe'],
}
const KIND_ORDER: readonly RisConsultationKind[] = ['gesetz', 'verordnung', 'unbestimmt']

/* The RIS half's failure, named by what it would have brought: the Bund's
 * Verordnungsentwürfe and the few law drafts that never reached
 * Parliament. By the norm: the only facet the RIS half's rows answer.
 * Each failed part by its subject alone: the count line says it as a term
 * („… sind gerade nicht abrufbar"), the feed as a gap sentence
 * („Gerade nicht abrufbar: …."), both from these words. */
const RIS_FAILED: Record<NormFilter, string> = {
  '': 'die Verordnungs- und einzelne Gesetzesentwürfe des Bundes',
  gesetz: 'einzelne Gesetzesentwürfe des Bundes',
  verordnung: 'die Verordnungsentwürfe des Bundes',
  andere: 'die anderen Entwürfe des Bundes',
  // Under „Staatsverträge" the RIS half counts nothing; the words of
  // „Alle Arten" stand in should they ever be asked.
  staatsvertrag: 'die Verordnungs- und einzelne Gesetzesentwürfe des Bundes',
}

/* The laws without a draft on their way (14.11.2026): the same register,
 * named by what the chip „Ohne Entwurf" calls them. */
const LAWS_PENDING = 'die Gesetze des Bundes ohne Entwurf werden noch geladen'

/* The motions of `/api/antraege`, on their way or failed, in the same register, by the kinds the view holds (22.12.2026). */
function antraegeNounDe(kinds: readonly AntragKind[] | undefined): string {
  const committee = kinds?.includes('ausschussantrag') ?? false
  const members = !kinds || kinds.includes('initiativantrag')
  return committee && members ? 'die Initiativ- und Ausschussanträge' : committee ? 'die Ausschussanträge' : 'die Initiativanträge'
}
/* The treaties of „Staatsverträge" (`/api/staatsvertraege`), likewise. */
const TREATIES_PENDING = 'die Staatsverträge werden noch geladen'
const TREATIES_FAILED = 'die Staatsverträge'
/* The Landtag motions of a list of the Länder (`/api/laender/antraege`), their request failed as a whole. */
const LAND_ANTRAEGE_FAILED = 'die Initiativanträge der Landtage'

/* The open Regierungsvorlagen without a draft (14.11.2026): on their way in
 * the laws' register, failed in the RIS half's — the count line's place for a
 * source that could not be read. */
const VORLAGEN_PENDING = 'die Regierungsvorlagen ohne Entwurf werden noch geladen'
const VORLAGEN_FAILED = 'die Regierungsvorlagen ohne Entwurf'
/* Vorlagen whose own record did not answer (05.12.2026): the fetch came,
 * but whether their form is open is unknown for these. */
const vorlagenUnread = (n: number): FailedPart => ({ subject: countLabelDe(n, 'Vorlage', 'Vorlagen'), one: n === 1 })

/** A part of the list that failed: its subject, and whether it is one (the verb's number). */
interface FailedPart {
  subject: string
  one?: boolean
}

/** A failed part as the count line's term: „die Staatsverträge sind gerade nicht abrufbar". */
const failedTermOf = (p: FailedPart) => `${p.subject} ${p.one ? 'ist' : 'sind'} gerade nicht abrufbar`

function sameLands(a: readonly LandCode[], b: readonly LandCode[]): boolean {
  return a.length === b.length && a.every((land) => b.includes(land))
}

/**
 * The count line: the rows of the list by KIND — law, Verordnung — summed
 * over every source, since 24.10.2026. It speaks the Art filter's words,
 * the axis right above it; where a row comes from is the source chips'
 * question and each row's own line.
 *
 * Until then it counted by source: „148 Ministerialentwürfe · 4 weitere
 * Gesetzesentwürfe · 206 Verordnungsentwürfe · 282 Entwürfe aus den
 * Ländern" — the Bund split by data half and kind, the Länder by neither,
 * and „weitere" asked the reader to know where Parliament's data ends. The
 * sum pools no figure only one half carries (the Stellungnahmen), and a count of law drafts is a
 * count of law drafts wherever they were published.
 *
 * As the list shows it (20.12.2026, maintainer): what is
 * counted and what failed, in words; what is still on its way is no term
 * of the line but the stripe over the rows (`LoadingStripe`) and, for a
 * screen reader, `pending` in a sentence of its own. Each is '' where
 * there is nothing to say.
 */
export function draftCountLineDe(c: DraftCountInput): { shown: string; pending: string } {
  const { counted, failedParts, pending } = draftCountParts(c)
  const failed = failedParts.map(failedTermOf)
  // Each pending term a sentence of its own: the hidden line is heard, and „·" is no word.
  return { shown: countLineDe([...counted, ...failed], counted.length > 0), pending: pending.map((term) => `${term.charAt(0).toUpperCase()}${term.slice(1)}.`).join(' ') }
}

/** Terms joined; nothing counted before them, the first opens the line as a sentence. */
function countLineDe(parts: readonly string[], counted: boolean): string {
  const label = parts.join(' · ')
  return counted ? label : label.charAt(0).toUpperCase() + label.slice(1)
}

/** The count line's terms in three groups: counted, failed (by subject, `FailedPart`), on their way. */
function draftCountParts(c: DraftCountInput): { counted: string[]; failedParts: FailedPart[]; pending: string[] } {
  const view = c.view ?? ALL_ARTS
  /* Under a station filter the RIS half does not count — neither as rows
   * nor as „gerade nicht abrufbar". Both would answer a question nobody
   * asked: it is neither empty nor broken, it does not belong to this axis.
   * The sentence above the list says why. The Länder do count there:
   * Oberösterreich's drafts reach the later stations (22.10.2026). */
  const ris = c.laterStationsOnly ? null : c.ris
  const kinds: Partial<Record<RisConsultationKind, number>> = {}
  const add = (kind: RisConsultationKind, n: number) => { kinds[kind] = (kinds[kind] ?? 0) + n }
  if (c.me !== null) add('gesetz', c.me)
  if (ris && ris !== 'failed' && ris !== 'pending') for (const kind of KIND_ORDER) add(kind, ris[kind] ?? 0)
  const laenderPending = c.laender && 'pending' in c.laender ? c.laender.pending : null
  if (c.laender && !laenderPending) {
    const laender = c.laender as Partial<Record<RisConsultationKind, number>>
    for (const kind of KIND_ORDER) add(kind, laender[kind] ?? 0)
  }

  const parts = KIND_ORDER
    .filter((kind) => (kinds[kind] ?? 0) > 0)
    .map((kind) => countLabelDe(kinds[kind]!, ...KIND_TERM[kind]))
  /* A third term, never added up: a Regierungsvorlage without a
   * Begutachtung is no draft in Begutachtung — folding it into the law
   * drafts would claim about it what holds for them. */
  /* The addition „ohne Begutachtung" only where it is evidenced for EVERY
   * counted row. It is the aggregate form of the statement that stands in the
   * row, so it must not reach further either: as soon as one Vorlage is in
   * whose history is merely unevidenced (`unknown`), the number counts rows
   * and claims nothing about them. */
  /* A Vorlage whose committee invited Stellungnahmen (10.11.2026) is
   * counted in a term of its own: „ohne Begutachtung" would be false about
   * it, and the two are never added up. */
  /* A committee's motion in the second round (14.11.2026) is counted as
   * what it is, by the same two rules, never added to the Vorlagen. */
  const open = typeof c.vorlagen === 'string' ? [] : c.vorlagen
  const openTerms: [OpenVorlage['kind'], string, string][] = [
    ['regierungsvorlage', 'Regierungsvorlage', 'Regierungsvorlagen'],
    ['ausschussantrag', 'Ausschussantrag', 'Ausschussanträge'],
  ]
  for (const [kind, one, many] of openTerms) {
    const vorlagen = open.filter((v) => (v.kind ?? 'regierungsvorlage') === kind)
    const committeeVorlagen = vorlagen.filter((v) => v.consultation.kind === 'committee').length
    const otherVorlagen = vorlagen.filter((v) => v.consultation.kind !== 'committee')
    /* The committee's motions that are no longer open (22.12.2026) carry
     * no Begutachtung class: one plain term with the open ones where theirs
     * is plain, a term of their own beside „ohne Begutachtung". */
    const closed = kind === 'ausschussantrag' ? c.ausschussantraege ?? 0 : 0
    const allChecked = otherVorlagen.length > 0 && otherVorlagen.every((v) => v.consultation.kind === 'none')
    if (allChecked) parts.push(`${countLabelDe(otherVorlagen.length, one, many)} ohne Begutachtung`)
    const plain = (allChecked ? 0 : otherVorlagen.length) + closed
    if (plain) parts.push(countLabelDe(plain, one, many))
    if (committeeVorlagen) parts.push(`${countLabelDe(committeeVorlagen, one, many)} mit Ausschussbegutachtung`)
  }
  /* The enacted laws, in the same two terms, never added up: an enacted law
   * is no draft, and only a law whose every check ran stands in the list —
   * so each addition holds for every row it counts by construction. */
  const lawsPending = c.laws === 'pending'
  const laws = lawsPending ? undefined : c.laws as Exclude<typeof c.laws, 'pending'>
  const landLawsPending = c.landLaws && 'pending' in c.landLaws ? c.landLaws.pending : null
  const landLaws = landLawsPending ? undefined : c.landLaws as Exclude<typeof c.landLaws, { pending: readonly LandCode[] }>
  const landNone = landLaws?.filter((l) => l.begutachtung.kind === 'none').length ?? 0
  /* Where the register does not reach back, „ohne zugeordneten Entwurf"
   * would say what nobody can see: a plain count of its own, never added
   * to the other (second round, 10.11.2026). */
  const landPlain = landLaws?.filter((l) => l.begutachtung.kind !== 'none' && l.registerCovers !== true).length ?? 0
  const landOther = (landLaws?.length ?? 0) - landNone - landPlain
  const lawsNone = (laws?.filter((l) => l.consultation === 'none').length ?? 0) + landNone
  const lawsCommittee = laws?.filter((l) => l.consultation === 'committee').length ?? 0
  if (lawsNone) parts.push(`${countLabelDe(lawsNone, 'Gesetz', 'Gesetze')} ohne Begutachtung`)
  if (lawsCommittee) parts.push(`${countLabelDe(lawsCommittee, 'Gesetz', 'Gesetze')} mit Ausschussbegutachtung`)
  /* Each class a term of its own, in the row's words (10.12.2026): never
   * added to „ohne Begutachtung", which would claim it of them. */
  const lawsBudget = laws?.filter((l) => l.consultation === 'exempt').length ?? 0
  const lawsUnknown = laws?.filter((l) => l.consultation === 'unknown').length ?? 0
  if (lawsBudget) parts.push(`${countLabelDe(lawsBudget, 'Gesetz', 'Gesetze')} im Budgetverfahren`)
  if (lawsUnknown) parts.push(`${countLabelDe(lawsUnknown, 'Gesetz', 'Gesetze')}, Begutachtung nicht feststellbar`)
  if (landOther) parts.push(`${countLabelDe(landOther, 'Landesgesetz', 'Landesgesetze')} ohne zugeordneten Entwurf`)
  if (landPlain) parts.push(countLabelDe(landPlain, 'Landesgesetz', 'Landesgesetze'))
  /* A term of their own, never added to the drafts: an Initiativantrag is
   * no draft in Begutachtung (14.11.2026). */
  if (typeof c.antraege === 'number' && c.antraege > 0) parts.push(countLabelDe(c.antraege, 'Initiativantrag', 'Initiativanträge'))
  if (typeof c.landAntraege === 'number' && c.landAntraege > 0) parts.push(countLabelDe(c.landAntraege, 'Initiativantrag', 'Initiativanträge'))
  if (typeof c.treaties === 'number' && c.treaties > 0) parts.push(countLabelDe(c.treaties, 'Staatsvertrag', 'Staatsverträge'))
  /* Something was asked for and nothing came: one zero, in the Art's noun. */
  const asked = c.me !== null || ris !== null || (c.laender !== null && c.laender !== undefined) || c.laws !== undefined || c.landLaws !== undefined || c.antraege !== undefined || c.landAntraege !== undefined || c.treaties !== undefined
  /* No zero while a half is on its way (12.11.2026): „0 Entwürfe" is a
   * claim about the whole list, and the late half may falsify it a second
   * later. The pending term then stands alone. */
  const landAntraegePending = typeof c.landAntraege === 'object' ? c.landAntraege.pending : c.landAntraegeRetrying?.length ? c.landAntraegeRetrying : null
  const pending = ris === 'pending' || !!laenderPending || lawsPending || !!landLawsPending || c.vorlagen === 'pending' || c.antraege === 'pending' || c.treaties === 'pending' || !!landAntraegePending
  /* Nor beside a part that failed (18.12.2026): „0 Anträge · die
   * Initiativanträge sind gerade nicht abrufbar" would claim a zero of what
   * nobody could read; the failure then stands alone. */
  const failedPart = ris === 'failed' || c.vorlagen === 'failed' || c.antraege === 'failed' || c.treaties === 'failed' || c.landAntraege === 'failed'
  if (!parts.length && asked && !pending && !failedPart) parts.push(emptyTermOf(view))
  const counted = parts
  const failed: FailedPart[] = []
  /* `failed` only reaches this line while another source is asked for too.
   * Where the RIS half carries the page alone, its failure is the page's
   * failure and the gate says so. The sum stands without it, and this term
   * says it is short. */
  if (ris === 'failed') failed.push({ subject: RIS_FAILED[view.norm] })
  if (c.vorlagen === 'failed') failed.push({ subject: VORLAGEN_FAILED })
  else if (Array.isArray(c.vorlagen) && c.vorlagenUnread) failed.push(vorlagenUnread(c.vorlagenUnread))
  if (c.antraege === 'failed') failed.push({ subject: antraegeNounDe(c.antraegeKinds) })
  if (c.treaties === 'failed') failed.push({ subject: TREATIES_FAILED })
  if (c.landAntraege === 'failed') failed.push({ subject: LAND_ANTRAEGE_FAILED })
  const pendingTerms: string[] = []
  /* `pending` in the failure's register (12.11.2026): the counts are
   * those of the rows already in the list, and these terms say the sum is
   * not complete yet. Not shown since 20.12.2026: the stripe does, and the
   * hidden line says them (`draftCountLineDe`). */
  if (ris === 'pending') pendingTerms.push(RIS_PENDING[view.norm])
  /* The laws likewise (14.11.2026). A Land whose drafts and laws are both
   * on their way is named once, with both nouns. */
  const together = laenderPending && landLawsPending && sameLands(laenderPending, landLawsPending)
  if (c.vorlagen === 'pending') pendingTerms.push(VORLAGEN_PENDING)
  if (lawsPending) pendingTerms.push(LAWS_PENDING)
  if (c.antraege === 'pending') pendingTerms.push(`${antraegeNounDe(c.antraegeKinds)} werden noch geladen`)
  if (c.treaties === 'pending') pendingTerms.push(TREATIES_PENDING)
  if (landAntraegePending) pendingTerms.push(`${laenderFailedTerm(landAntraegePending, 'Initiativanträge')} werden noch geladen`)
  if (laenderPending) pendingTerms.push(laenderPendingTerm(laenderPending, together ? 'Entwürfe und Gesetze' : 'Entwürfe'))
  if (landLawsPending && !together) pendingTerms.push(laenderPendingTerm(landLawsPending, 'Gesetze'))
  return { counted, failedParts: failed, pending: pendingTerms }
}

/**
 * The parts of a list the count line says failed, each a gap sentence
 * with its lead word, in the line's words: „Gerade nicht abrufbar: die
 * Initiativanträge." The filtered feed's description carries them
 * (22.12.2026); outside the line they stand alone, so they open as every
 * gap sentence does (`docs/decisions/ui.md`).
 */
export function draftCountFailedDe(c: DraftCountInput): string[] {
  return draftCountParts(c).failedParts.map((p) => gapDe('unavailable', `${p.subject}.`))
}
