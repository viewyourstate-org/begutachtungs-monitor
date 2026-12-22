/**
 * The debates in plenary and the Parlamentskorrespondenz's articles at the
 * step where they happened (08.12.2026, `docs/research/debatte-um-entwuerfe.md`
 * §7): the words, and the pure views both page families read — the
 * sub-sections of „Im Parlament" of a draft, a Vorlage or a motion
 * (`ParliamentStationSection`), and an Anliegen's steps (`anliegenView`).
 * One module of copy, so a second language replaces it, not the templates.
 *
 * WHAT IT NEVER DOES: count, rank or filter per person or per Klub. A
 * debate is counted as a whole („12 Wortmeldungen"); a speaker stands in
 * Parliament's order, with the Klub as the site names Klubs
 * (`CLUB_NAMES`), the Land in the Bundesrat, and the Wortmeldungsart in
 * Parliament's word, which is how they registered to speak, not how they
 * voted (`TERMS.wortmeldungsart`).
 *
 * Pure module: no Nuxt auto-imports, so vitest reads it directly.
 */
import type { CorrespondenceArticle, DebateSpeech, ParliamentDebate, ParliamentStep, ProtocolPage } from '#shared/types'
import { BUNDESRAT_LAND_NAMES, CLUB_NAMES, WITHOUT_KLUB_CODE, WITHOUT_KLUB_LETTER } from '#shared/utils/clubs'
import { formatDateDe } from '#shared/utils/format'
import type { SourceEntry } from '#shared/utils/provenance'
import type { ParliamentItem } from './spine'

/** How many articles a step shows: the newest; the rest are a link to the item's page at Parliament. */
export const ARTICLES_SHOWN = 3

export const PARLIAMENT_RECORD_DE = {
  /** The label over a step's articles: in „Im Parlament" the h4 under the
   *  step's h3, on an Anliegen the h3 under the step's chapter. */
  articlesLabel: 'Parlamentskorrespondenz',
  /** What was placed at no step: „Im Parlament"'s last sub-section, on an
   *  Anliegen the sub-section at the end of the course's last section. */
  unplacedTitle: 'Weitere Meldungen',
  /** The link to the item's page at Parliament, for the articles not shown. */
  articlesMore: (n: number): string => (n === 1 ? 'Eine weitere Meldung beim Parlament' : `${n} weitere Meldungen beim Parlament`),
  /**
   * Before the heading of an article's section about this item, under its
   * title (22.12.2026, `CorrespondenceArticle.section`): „Abschnitt: „Nach
   * 32 Jahren: Neue rechtliche Grundlagen für MTD-Berufe“".
   */
  sectionLead: 'Abschnitt:',
  video: 'Video',
  /** The heads of a debate's table (`SpeechList`, 08.12.2026). */
  headSpeaker: 'Name',
  headAffiliation: 'Klub',
  headAffiliationLand: 'Klub, Land',
  headKind: 'Wortmeldungsart',
  /** The Klub cell of a speaker without one („A", the Bundesrat's „OF"), as
   *  the decisions name them (framing.md, „Club votes"). */
  withoutKlub: 'ohne Klub',
  headProtocol: 'Protokoll',
  /** The credit line's items (`SectionCredits`), as `/quellen` names them. */
  creditCorrespondence: 'Parlamentskorrespondenz',
  creditProtocols: 'Stenographische Protokolle',
  /**
   * The gap under „Stand" where the item's record could not be read
   * (`EnactmentInfo.rvRecordUnread`), after the lead word „Gerade nicht
   * abrufbar" (`GapNote` kind `unavailable`): the item named by its kind
   * (`recordSubjectDe`), as `unlistedVersionsDe` names it.
   */
  recordUnread: (subject: RecordSubject): string => `der Verlauf des Parlaments ${subject}; Debatten, Meldungen und Anhörung fehlen deshalb.`,
  /** The name cell of a speech whose cell failed the member-page check (`speakerOf`). */
  nameNotTaken: 'Name nicht übernommen',
  /** What the credit line claims as the monitor's own where it placed an
   *  article at its step (`placedByMonitor`): „Zuordnung: Begutachtungs-Monitor". */
  creditPlacement: 'Zuordnung',
  /**
   * Where an arrival's article („Neu im …ausschuss") stands, for the
   * „Methode" (`MethodParlamentsbericht`): in „Im Parlament" the committee's
   * sub-section, on an Anliegen its first step, named as the rail names it.
   */
  arrivalAt: {
    parlament: 'dem Ausschuss',
    anliegen: 'der Einbringung',
    volksbegehren: 'dem Einlangen',
  },
} as const

/** The item as the gap of an unread record names it (`PARLIAMENT_RECORD_DE.recordUnread`). */
export type RecordSubject = 'zu dieser Vorlage' | 'zu diesem Antrag'

/**
 * A Regierungsvorlage — a treaty's too — is „diese Vorlage"; every motion
 * is „dieser Antrag" (22.12.2026): an Initiativantrag, a committee's
 * motion, the Bundesrat's. A draft's page whose text a motion carried
 * reads the motion's record, and „zu dieser Vorlage" named a Vorlage the
 * page says there was none of.
 */
export function recordSubjectDe(item: ParliamentItem = 'rv'): RecordSubject {
  return item === 'rv' ? 'zu dieser Vorlage' : 'zu diesem Antrag'
}

/** „Debatte am 14.10.2021 in der 127. Sitzung" — what a debate is, before its count or its pages. */
export function debateLeadDe(d: Pick<ParliamentDebate, 'date' | 'sitting'>): string {
  const when = d.date ? ` am ${formatDateDe(d.date)}` : ''
  const where = d.sitting ? ` in der ${d.sitting}. Sitzung` : ''
  return `Debatte${when}${where}`
}

/** „12 Wortmeldungen", „1 Wortmeldung": the debate as a whole, never per person. */
export function speechCountDe(n: number): string {
  return n === 1 ? '1 Wortmeldung' : `${n} Wortmeldungen`
}

/**
 * The heading of a step's fold of debates (`DebateList`): „Debatte (6
 * Wortmeldungen)" for one debate, „Debatte" for one without speeches (the
 * Bundesrat's protocol pages), „Debatten (15)" for several.
 */
export function debateFoldHeadingDe(debates: readonly Pick<ParliamentDebate, 'speeches'>[]): string {
  if (debates.length !== 1) return `Debatten (${debates.length})`
  const n = debates[0]!.speeches.length
  return n ? `Debatte (${speechCountDe(n)})` : 'Debatte'
}

/** The fold's line: „Debatte am 14.10.2021 in der 127. Sitzung: 12 Wortmeldungen". */
export function debateSummaryDe(d: ParliamentDebate): string {
  return `${debateLeadDe(d)}: ${speechCountDe(d.speeches.length)}`
}

/**
 * A speech's name cell (`SpeechList`): the name linked to the member's page
 * at Parliament, where the cell passed the gate (`speakerOf` in
 * `debates.ts`, a link to `/person/<n>`); else „Name nicht übernommen",
 * unlinked, so a missing name never reads as a blank row.
 */
export function speakerNameCellDe(s: Pick<DebateSpeech, 'name' | 'personUrl'>): { text: string; href: string | null } {
  return s.name && s.personUrl ? { text: s.name, href: s.personUrl } : { text: PARLIAMENT_RECORD_DE.nameNotTaken, href: null }
}

/**
 * The Klub as the site names it, and in the Bundesrat the Land:
 * „ÖVP", „ÖVP, Wien"; a speaker without a Klub („A", `WITHOUT_KLUB_LETTER`,
 * or „OF", `WITHOUT_KLUB_CODE`) „ohne Klub". A code the table does not know
 * is left out rather than shown as a bare letter (`CLUB_NAMES`); null where
 * nothing is left.
 */
export function speakerAffiliationDe(s: Pick<DebateSpeech, 'club' | 'land'>): string | null {
  const without = s.club === WITHOUT_KLUB_CODE || s.club === WITHOUT_KLUB_LETTER
  const club = without ? PARLIAMENT_RECORD_DE.withoutKlub : s.club ? CLUB_NAMES[s.club] : undefined
  const parts = [club, s.land ? BUNDESRAT_LAND_NAMES[s.land] : undefined]
    .filter((p): p is string => Boolean(p))
  return parts.length ? parts.join(', ') : null
}

/**
 * The debates of one step as they are drawn (08.12.2026, the budget's
 * fifteen in one sitting, 495 d.B. XXVIII): a debate alone, or the debates
 * of one sitting together. The record says nothing about what each of
 * several debates of a sitting was about (every one links the same agenda),
 * so fifteen lines „Debatte am 08.07.2026 in der 91. Sitzung: 28
 * Wortmeldungen" could not be told apart; one fold holds them, numbered in
 * Parliament's order, and says the gap. Debates of different sittings stay
 * apart; a debate without speeches (the Bundesrat's protocol pages) stays
 * alone.
 */
export type DebateGroup =
  | { kind: 'single'; debate: ParliamentDebate }
  | { kind: 'sitting'; sitting: number; debates: ParliamentDebate[] }

export function debateGroupsOf(debates: readonly ParliamentDebate[]): DebateGroup[] {
  const groups: DebateGroup[] = []
  const bySitting = new Map<number, Extract<DebateGroup, { kind: 'sitting' }>>()
  for (const debate of debates) {
    const sitting = debate.speeches.length ? debate.sitting : null
    if (sitting === null) {
      groups.push({ kind: 'single', debate })
      continue
    }
    const group = bySitting.get(sitting)
    if (group) {
      group.debates.push(debate)
      continue
    }
    const fresh = { kind: 'sitting' as const, sitting, debates: [debate] }
    bySitting.set(sitting, fresh)
    groups.push(fresh)
  }
  // A sitting with one debate is a debate alone.
  return groups.map((g) => (g.kind === 'sitting' && g.debates.length === 1 ? { kind: 'single', debate: g.debates[0]! } : g))
}

/** „08.07.2026", „08. bis 10.07.2026", „30.06. bis 02.07.2026", „30.12.2025 bis 02.01.2026"; empty where no day is known. */
export function dayRangeDe(days: readonly (string | null)[]): string {
  const known = days.filter((d): d is string => Boolean(d)).sort()
  if (!known.length) return ''
  const from = known[0]!
  const to = known.at(-1)!
  if (from === to) return formatDateDe(from)
  const [fy, fm, fd] = from.split('-')
  const [ty, tm] = to.split('-')
  if (fy === ty && fm === tm) return `${fd}. bis ${formatDateDe(to)}`
  if (fy === ty) return `${fd}.${fm}. bis ${formatDateDe(to)}`
  return `${formatDateDe(from)} bis ${formatDateDe(to)}`
}

/** The fold's line for the debates of one sitting: „15 Debatten in der 91. Sitzung, 08. bis 10.07.2026: 372 Wortmeldungen". */
export function sittingSummaryDe(g: Extract<DebateGroup, { kind: 'sitting' }>): string {
  const range = dayRangeDe(g.debates.map((d) => d.date))
  const total = g.debates.reduce((n, d) => n + d.speeches.length, 0)
  return `${g.debates.length} Debatten in der ${g.sitting}. Sitzung${range ? `, ${range}` : ''}: ${speechCountDe(total)}`
}

/** One debate's label inside the fold: „Debatte 1 · 08.07.2026 · 28 Wortmeldungen". */
export function sittingDebateLabelDe(index: number, d: ParliamentDebate): string {
  return [`Debatte ${index + 1}`, d.date ? formatDateDe(d.date) : null, speechCountDe(d.speeches.length)].filter(Boolean).join(' · ')
}

/**
 * The gap inside the fold (`GapNote`, „Nicht im Monitor"), in three parts so
 * the template links the agenda: before the link, the link's words, after it.
 * „worüber jede dieser Debatten ging. Die [Tagesordnung] der 91. Sitzung
 * nennt es." — or „Die Tagesordnung der [91. Sitzung] nennt es." where the
 * record links the sitting's page, unlinked where it links neither.
 */
export function sittingGapPartsDe(sitting: number, agenda: ParliamentDebate['agenda']): { before: string; link: string | null; href: string | null; after: string } {
  const lead = 'worüber jede dieser Debatten ging.'
  if (agenda?.kind === 'tagesordnung') return { before: `${lead} Die `, link: 'Tagesordnung', href: agenda.url, after: ` der ${sitting}. Sitzung nennt es.` }
  if (agenda?.kind === 'sitzung') return { before: `${lead} Die Tagesordnung der `, link: `${sitting}. Sitzung`, href: agenda.url, after: ' nennt es.' }
  return { before: `${lead} Die Tagesordnung der ${sitting}. Sitzung nennt es.`, link: null, href: null, after: '' }
}

/** „Protokoll, S. 106", or „Protokoll" where the record gives no page. */
export function protocolLabelDe(p: Pick<ProtocolPage, 'page'>): string {
  return p.page ? `Protokoll, S. ${p.page}` : 'Protokoll'
}

/** A further page of the same speech: „S. 120". */
export function protocolPageDe(p: Pick<ProtocolPage, 'page'>): string {
  return p.page ? `S. ${p.page}` : 'Protokoll'
}

/** A step's articles as it shows them: the newest `ARTICLES_SHOWN`, oldest first, and how many stay at Parliament. */
export interface ArticlesView {
  shown: CorrespondenceArticle[]
  more: number
}

/** Newest first by day; an undated article counts as the oldest. Stable for one day. */
export function articlesViewOf(articles: readonly CorrespondenceArticle[]): ArticlesView {
  const indexed = articles.map((a, i) => ({ a, i }))
  const newest = [...indexed]
    .sort((x, y) => (y.a.date ?? '').localeCompare(x.a.date ?? '') || y.i - x.i)
    .slice(0, ARTICLES_SHOWN)
    .sort((x, y) => (x.a.date ?? '').localeCompare(y.a.date ?? '') || x.i - y.i)
  return { shown: newest.map((x) => x.a), more: Math.max(0, articles.length - ARTICLES_SHOWN) }
}

/**
 * The parts of „Im Parlament" that hold a step's debates and articles
 * (08.12.2026): its sub-sections „Erste Lesung", „Im Ausschuss", „Im
 * Nationalrat" and „Im Bundesrat", and „Weitere Meldungen" for the articles
 * placed at no step. Rows of one frame until the section got a sub-section
 * per step the same day.
 */
export type ParliamentPartKey = 'erste-lesung' | 'ausschuss' | 'nationalrat' | 'bundesrat' | 'meldungen'

/** A step of „Im Parlament" with a sub-section of its own: every part but „Weitere Meldungen". */
export type ParliamentStepKey = Exclude<ParliamentPartKey, 'meldungen'>

/**
 * A step → its part of „Im Parlament": the arrival belongs to the
 * committee's, the Bundesrat's three steps to its one, and an article placed
 * at no step to „Weitere Meldungen".
 */
export function parliamentPartOf(step: ParliamentStep | null): ParliamentPartKey {
  switch (step) {
    case 'einlangen-nr':
    case 'ausschuss-nr':
      return 'ausschuss'
    case 'erste-lesung-nr':
      return 'erste-lesung'
    case 'plenum-nr':
      return 'nationalrat'
    case 'einlangen-br':
    case 'ausschuss-br':
    case 'plenum-br':
      return 'bundesrat'
    case null:
      return 'meldungen'
  }
}

/** What a step holds of the record: its debates and its articles (a part
 *  of „Im Parlament", a section of an Anliegen's step). */
export interface RowRecord {
  debates: ParliamentDebate[]
  articles: CorrespondenceArticle[]
}

/** The debates and articles grouped by the part they stand in; a part without either is absent. */
export function recordByPart(
  debates: readonly ParliamentDebate[] | null | undefined,
  articles: readonly CorrespondenceArticle[] | null | undefined,
): Partial<Record<ParliamentPartKey, RowRecord>> {
  const out: Partial<Record<ParliamentPartKey, RowRecord>> = {}
  const at = (k: ParliamentPartKey) => (out[k] ??= { debates: [], articles: [] })
  for (const d of debates ?? []) at(parliamentPartOf(d.step)).debates.push(d)
  for (const a of articles ?? []) at(parliamentPartOf(a.step)).articles.push(a)
  return out
}

/**
 * The credit line's items for what a section shows beside Parliament's
 * Verlauf, each as `/quellen` names it with its terms (`provenance.ts`):
 * the Parlamentskorrespondenz, CC BY 4.0 with its text; the
 * Stenographische Protokolle, free works. The speech lists stand on the
 * item's history page and come under its „Verlauf" (CC BY 4.0). The videos
 * are linked only — Parliament's Mediathek has no open licence, and a link
 * needs none — so they are no source of the page.
 */
export function recordSources(record: { debates: readonly ParliamentDebate[]; articles: readonly CorrespondenceArticle[] }): SourceEntry[] {
  const out: SourceEntry[] = []
  if (record.articles.length) out.push({ what: PARLIAMENT_RECORD_DE.creditCorrespondence, publisher: 'parlament', terms: 'cc-by' })
  const protocols = record.debates.some((d) => d.protocol.length > 0 || d.speeches.some((s) => s.protocol.length > 0))
  if (protocols) out.push({ what: PARLIAMENT_RECORD_DE.creditProtocols, publisher: 'parlament', terms: 'freies-werk' })
  return out
}

/** Whether an article shown was placed at its step by the monitor: the credit line then claims the „Zuordnung". */
export function placedByMonitor(articles: readonly CorrespondenceArticle[]): boolean {
  return articles.some((a) => a.placedBy === 'monitor')
}
