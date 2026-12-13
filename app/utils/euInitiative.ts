/**
 * The page of one initiative of the Commission's portal „Ihre Meinung
 * zählt" (step 3 of the EU cycle, 15.11.2026), as words: an initiative
 * before a proposal, or a draft act of the Commission, by the portal's own
 * number (`/eu-recht/initiative/13192`).
 *
 * THE ACT PAGE'S GRAMMAR. The state card (`ProcedureCard`) saying where the
 * initiative stands, the rail of its stations, a section per station in
 * the rail's order (`EuStationSection`). The words of the portal and of
 * the stations are the act page's (`EU_RAIL_DE`), and so are its builders
 * of a period's facts (`periodFacts`, `initiativeFact`, `framed`): an
 * initiative's consultation reads the same on both pages.
 *
 * THE STATIONS AS FAR AS THE PORTAL SHOWS THEM: „Konsultation" (what the
 * Commission asked before it proposed anything) and the Commission's own
 * station — „Vorschlag" for a legislative proposal, „Rechtsakt der
 * Kommission" for a delegated or implementing act, „Annahme durch die
 * Kommission" for anything else. After the Commission the monitor does
 * not follow an initiative yet: the stations a legal act would still pass
 * stand in the rail, not reached, and each section says so in a gap
 * sentence („Nicht im Monitor") — unless a publication of the initiative
 * carries a COM number: then the monitor follows the proposal on a page of
 * its own (`euProposalPath`), the Commission's station links it, and the
 * later stations point there instead of saying „Nicht im Monitor". No
 * redirect from the initiative to the proposal: an initiative can hold
 * several proposals (102 adoption publications in 87 initiatives,
 * 15.11.2026).
 *
 * THE DOOR, while a window is open: a page door (`PageDoor`, drawn by
 * `DoorCard`) leading to the portal's page of the initiative, where the
 * contribution is made, counting down to the window's last day — the
 * reader's own deadline, where rule D6's ban on day counts does not apply.
 * No sentence under its heading: the heading says the day, the button the
 * portal. Above the button the Commission's own sentence for the open stage
 * (`euFeedbackQuote.ts`), where one was read. The door names the section
 * that holds the window (`PageDoor.section`), where the skeleton draws it
 * once more (`DetailSection`).
 *
 * All German copy of the page lives here. Pure: no Vue.
 */
import type { EuInitiative, EuPortalPublication } from '#shared/types'
import { euProposalPathOfReference } from '#shared/utils/eu'
import { euInitiativeCiteDe } from '#shared/utils/citations'
import { formatDateDe } from '#shared/utils/format'
import { gapDe } from '#shared/utils/gaps'
import { actTypeDe } from '#shared/utils/euPortal'
import { EU_FEEDBACK_QUOTE_SOURCE, euFeedbackQuoteFor } from './euFeedbackQuote'
import type { PageDoor } from './pageDoors'
import { EU_RAIL_DE, anchorOf, elementIdOf, fact, feedbackRefOf, framed, initiativeFact, stationGap, periodFacts, periodParts, stageDe, withFeedback, type EuRailSection, type EuRailStation, type EuRailStationId, type EuSectionFact, type EuSectionGroup } from './euRail'

/** What kind of act the Commission foresees decides the stations after it. */
export type EuInitiativeTrack = 'gesetz' | 'kommission' | 'sonstiges'
type Track = EuInitiativeTrack

const COMMISSION_ACTS = new Set(['REG_DEL', 'REG_IMPL', 'DIR_DEL', 'DIR_IMPL', 'DEC_DEL', 'DEC_IMPL', 'REG', 'DIR', 'DEC'])

/** The track of an initiative's rail, from the portal's act type — also what row of the EU's ways it walks (`euWegFor`). */
export function euInitiativeTrackOf(actType: string | null | undefined): Track {
  if (actType?.startsWith('PROP_')) return 'gesetz'
  if (actType && COMMISSION_ACTS.has(actType)) return 'kommission'
  return 'sonstiges'
}

/** A directive needs a national act; anything else applies by itself or binds whom it names. */
const isDirective = (actType: string | null | undefined) => actType === 'PROP_DIR' || actType === 'DIR' || actType === 'DIR_DEL' || actType === 'DIR_IMPL'

/** The stages of „Konsultation": before the Commission proposes or drafts anything. */
const CONSULTATION_STAGES = new Set(['INIT_PLANNED', 'ROADMAP', 'PLANNING_WORKFLOW', 'OPC_LAUNCHED'])
/** The stages of the Commission's own station: its draft act, its adopted proposal or act. */
const COMMISSION_STAGES = new Set(['ISC_WORKFLOW', 'ADOPTION_WORKFLOW'])

const DE = {
  identity: 'Vorhaben der Europäischen Kommission',
  heading: 'Das Vorhaben im Verfahren',
  untitled: (id: number) => `Vorhaben Nr. ${id}`,
  englishTitle: 'Das Portal führt den Titel bisher nur auf Englisch',
  actType: (words: string) => `Vorgesehen: ${words}`,
  source: 'Im Portal „Ihre Meinung zählt“ ansehen',
  name: {
    vorschlag: EU_RAIL_DE.name.vorschlag,
    kommission: 'Rechtsakt der Kommission',
    sonstiges: EU_RAIL_DE.portal.stage.ADOPTION_WORKFLOW!,
  },
  status: {
    openNoEnd: 'Rückmeldung möglich',
    // The card's heading while a window is open: the stage that runs. Until when, and where to answer, is the door card's below it — as a draft's card says „In Begutachtung" and its door the Frist.
    running: (stage: string) => `${stage} läuft`,
    runningOnProposal: 'Rückmeldungen zum Vorschlag laufen',
    runningOnDraft: 'Rückmeldungen zum Entwurf eines Rechtsakts laufen',
    // Nothing open: the stand alone, as a draft's card says „Gesetz geworden". The days stand in the rail below.
    proposal: 'Vorschlag liegt vor',
    draft: 'Entwurf eines Rechtsakts liegt vor',
    // The feedback period is over — not a word on whether the Commission has finished with what it received.
    consulted: 'Konsultation abgeschlossen',
  },
  action: {
    label: 'Rückmeldung im Portal der Kommission geben',
  },
  published: 'Veröffentlicht',
  reference: 'Nummer',
  noProposalYet: 'Das Portal verzeichnet zu diesem Vorhaben noch keinen Vorschlag.',
  noDraftYet: 'Das Portal verzeichnet zu diesem Vorhaben noch keinen Entwurf eines Rechtsakts.',
  noAdoptionYet: 'Das Portal verzeichnet zu diesem Vorhaben noch keine Annahme durch die Kommission.',
  /** The rows those two gaps stand in. */
  draftRow: 'Entwurf eines Rechtsakts',
  adoptionRow: 'Annahme durch die Kommission',
  noConsultation: 'Das Portal verzeichnet zu diesem Vorhaben vor dem Entwurf keine Frist für Rückmeldungen.',
  notFollowedRail: gapDe('outOfScope', 'Nach der Kommission verfolgt der Monitor Vorhaben aus dem Portal noch nicht.'),
  // The heading of a proposal's block where it carries no COM number (`proposalGroupsOf`): its day, which sets it apart from the others.
  proposalOn: (date: string) => `Vorschlag vom ${date}`,
  proposalUndated: 'Vorschlag ohne Nummer',
  // The second and later of two blocks that would read alike.
  proposalCounted: (heading: string, n: number) => `${heading} (${n})`,
  pointer: {
    title: 'Verfahren',
    label: (reference: string) => `Verfahren zu ${reference} im Monitor`,
    rail: (n: number) => (n === 1 ? 'Wie es weitergeht, zeigt die Seite des Vorschlags.' : 'Wie es weitergeht, zeigen die Seiten der Vorschläge.'),
  },
  // Said on the proposal's page, at „Parlament und Rat", while the procedure runs.
  noChannel: 'Bei Parlament und Rat sieht das Verfahren keinen Weg vor, auf dem sich Einzelne zu einem Vorschlag äußern können.',
  // After the lead word the page sets (`GapNote kind="unavailable"`), with the link to the portal.
  unread: 'das Vorhaben; das Portal „Ihre Meinung zählt“ der Kommission hat nicht rechtzeitig oder nicht lesbar geantwortet.',
  unreadLink: 'Das Vorhaben im Portal ansehen',
  unknown: (id: number) => `Im Portal „Ihre Meinung zählt“ gibt es kein Vorhaben mit der Nummer ${id}.`,
  unknownDescription: 'Das Portal hat auf die Frage nach dieser Nummer geantwortet, dass es sie nicht kennt.',
  back: 'Alle offenen Fristen',
  loading: 'Vorhaben wird geladen …',
  seo: {
    fallbackTitle: 'Vorhaben der Europäischen Kommission',
    description: (status: string) => `Ein Vorhaben der Europäischen Kommission im Portal „Ihre Meinung zählt“: ${status}. Wo und bis wann Rückmeldungen möglich sind oder waren, Station für Station.`,
    fallbackDescription: 'Ein Vorhaben der Europäischen Kommission im Portal „Ihre Meinung zählt“: wo und bis wann Rückmeldungen möglich sind oder waren.',
  },
  credits: ['Quelle:', EU_RAIL_DE.portal.credit] as string[],
} as const

export const EU_INITIATIVE_DE = DE

/** What giving feedback brings, in the receiving institution's words (`SourceQuote`). */
export type EuDoorQuote = { text: string; source: string } | null

/**
 * The door of an EU page while a window is open (`PageDoor`, drawn by
 * `DoorCard` under the state card and once more at the end of `section`):
 * the pages of an initiative of the Commission, a proposal and a Citizens'
 * Initiative, so the action reads the same on all three and on every
 * detail page.
 *
 * The heading is the draft door's countdown and date („Noch 56 Tage · bis
 * So., 10.01.2027"); where the source names no last day there is nothing
 * to count, and `heading` stands instead. A body sentence (`note`) only
 * where it says what the button cannot; above the button the receiving
 * institution's words (`quote`), only where there is a button. Where the
 * source names no address to go to there is no button, and `gap` says why:
 * then the door has no action and so no short card at its section's end.
 * `station` names the windows; the skeleton shows it only where a second
 * card stands beside this one (`doorStationsShown`).
 *
 * `section` null: the section that holds the window does not render, so
 * the door stands at the top only (`PageDoor.section`) rather than
 * promising its button to a section that is not there.
 */
export function euDoor(o: {
  id: string
  /** The element id of the section that holds the window (`EuRailSection.elementId`); null where none renders. */
  section: string | null
  /** The window's last day (ISO); null where the source names none. */
  end: string | null
  heading: string | null
  /** Where the button leads; null where the source names no address. */
  href: string | null
  label: string
  note?: string | null
  quote: EuDoorQuote
  gap?: string | null
  station?: string | null
}): PageDoor {
  return {
    id: o.id,
    section: o.section,
    frist: true,
    deadline: o.end,
    heading: o.end ? null : o.heading,
    station: o.station ?? null,
    note: o.note ?? null,
    gap: o.gap ?? null,
    quote: o.href ? o.quote : null,
    actions: o.href ? [{ kind: 'link', href: o.href, label: o.label }] : [],
  }
}

/**
 * The Commission's sentence over the door: the one for the window the door
 * counts down to (`euFeedbackQuote.ts`). Where several windows close on
 * that day, the door quotes only what the Commission says of ALL of them:
 * their one sentence where they agree, or the sentence one of them
 * consists of where every other opens with it, word for word — the
 * Sondierung's is the first sentence of the public consultation's, and
 * the two often run together (16.11.2026). What only one window promises
 * (the consultation's report) is then not on the card. Where the
 * sentences share no such opening, or a window has none, there is no
 * quote: which window the door is for is not clear.
 */
export function feedbackQuoteOf(windows: readonly { stage: string; onProposal: boolean }[]): EuDoorQuote {
  const texts = [...new Set(windows.map((w) => euFeedbackQuoteFor(w.stage, w.onProposal)))]
  if (!texts.length || texts.some((t) => !t)) return null
  const all = texts as string[]
  // The shortest is the only candidate; another sentence must begin after it, not inside a word.
  const shared = all.reduce((a, c) => (c.length < a.length ? c : a))
  return all.every((t) => t === shared || t.startsWith(`${shared} `)) ? { text: shared, source: EU_FEEDBACK_QUOTE_SOURCE } : null
}

export interface EuInitiativeView {
  title: string
  /** „Das Portal führt den Titel bisher nur auf Englisch" where the German title is missing; null otherwise. */
  titleNote: string | null
  /** „Vorgesehen: Delegierte Verordnung"; null where the portal names no kind. */
  actType: string | null
  /** The card's heading: where the initiative stands. */
  status: string
  /** The page's doors, one per closing day, soonest first; empty while no window is open. */
  doors: PageDoor[]
  heading: string
  stations: EuRailStation[]
  sections: EuRailSection[]
  /** The initiative on the portal, for the header's source link. */
  url: string
  /** What „Zitieren" copies (`euInitiativeCiteDe`): the initiative's own reference, its title, the portal's page. */
  citation: string
}

/** A window is open on a day: the portal says so and its last day has not passed. Shared with a proposal's page. */
export const isOpen = (p: EuPortalPublication, today: string) => p.feedbackStatus === 'OPEN' && (p.feedbackEnd === null || p.feedbackEnd >= today)

const withPeriod = (p: EuPortalPublication) => p.feedbackEnd !== null

/**
 * Whether a publication has HAPPENED. The portal lists what the Commission
 * plans beside what it did: an initiative with only a call for evidence
 * open carries its adoption already, without a day and with feedback
 * „UPCOMING" (18953 on 15.11.2026). Such a row is a plan — it is no station
 * reached and never printed as „veröffentlicht".
 */
const happened = (p: EuPortalPublication) => p.published !== null || p.feedbackEnd !== null

/** The feedback period on an adopted proposal is named as that — the adoption is a day, not a period. */
const isProposalFeedback = (p: EuPortalPublication) => p.stage === 'ADOPTION_WORKFLOW' && withPeriod(p)
/**
 * The COM number of a publication, by the same test that joins it to a
 * proposal's page (`euProposalPathOfReference`): a door's name, a block's
 * heading and the „Nummer" row read one predicate, so a card always names
 * a block the page shows.
 */
const comNumberOf = (p: EuPortalPublication) => (euProposalPathOfReference(p.reference) ? p.reference!.trim() : null)
/** A door's name for feedback on a proposal: by its COM number where the publication carries one. */
const proposalDoorName = (p: EuPortalPublication) => {
  const com = comNumberOf(p)
  return com ? EU_RAIL_DE.portal.proposalFeedbackOn(com) : EU_RAIL_DE.portal.proposalFeedback
}

/**
 * A publication of the Commission's own station as a fact: with a period,
 * its period and count (`periodFacts`); without one, the day it was
 * published; a COM number beside it, where the publication carries one.
 */
function commissionFacts(initiativeId: number, pubs: readonly EuPortalPublication[], withNumber = true): EuSectionFact[] {
  return pubs.flatMap((p, i) => {
    // In a proposal's own block the heading is its number: the row would say it twice.
    const com = withNumber && p.reference && /^COM\(/.test(p.reference) ? [fact(`nummer-${i}`, DE.reference, [p.reference])] : []
    if (isProposalFeedback(p)) {
      return [
        ...(p.published ? [fact(`kommission-${i}`, stageDe(p), [`${DE.published.toLowerCase()} am ${formatDateDe(p.published)}`])] : []),
        ...com,
        withFeedback(fact(`rueckmeldungen-${i}`, EU_RAIL_DE.portal.proposalFeedback, periodParts(p)), feedbackRefOf(initiativeId, p)),
      ]
    }
    if (withPeriod(p)) return [...periodFacts(initiativeId, [p], `kommission-${i}`), ...com]
    return [fact(`kommission-${i}`, stageDe(p), p.published ? [`${DE.published.toLowerCase()} am ${formatDateDe(p.published)}`] : [DE.published]), ...com]
  })
}

function statusOf(i: EuInitiative, today: string): string {
  const open = i.publications.filter((p) => isOpen(p, today))
  if (open.length) {
    const words = open.map((p) => (p.stage === 'ADOPTION_WORKFLOW' ? DE.status.runningOnProposal : p.stage === 'ISC_WORKFLOW' ? DE.status.runningOnDraft : DE.status.running(stageDe(p))))
    return [...new Set(words)].join(' · ')
  }
  const last = i.publications.filter(happened).at(-1)
  if (!last) return DE.identity
  if (last.stage === 'ISC_WORKFLOW') return DE.status.draft
  // „Vorschlag" only where a proposal is what the initiative foresees; a communication's adoption keeps the portal's word.
  if (last.stage === 'ADOPTION_WORKFLOW') return euInitiativeTrackOf(i.actType) === 'gesetz' ? DE.status.proposal : stageDe(last)
  if (CONSULTATION_STAGES.has(last.stage) && withPeriod(last)) return DE.status.consulted
  return stageDe(last)
}

const station = (id: EuRailStationId, name: string, facts: string[], gap: string | null, ahead = false): EuRailStation =>
  ({ id, name, current: false, facts, gap, anchor: anchorOf(id), ...(ahead ? { ahead: true } : {}) })

/* The station's gap is a row of its frame, under the title of what is missing (12.12.2026). */
const section = (st: EuRailStation, facts: EuSectionFact[], gapTitle: string, gapFirst = false): EuRailSection =>
  ({ id: st.id, elementId: elementIdOf(st.id), heading: st.name, record: null, credits: [...DE.credits], ...framed(facts, stationGap(st, gapTitle), { gapFirst }) })

/**
 * The proposals of the initiative the monitor has a page for: every
 * publication whose reference is a COM number („COM(2026)780"), each once,
 * in the portal's order — as the join to the Cellar is made, by the number
 * the publication carries and nothing looser.
 */
export function proposalsOf(i: EuInitiative): { reference: string; path: string }[] {
  const out: { reference: string; path: string }[] = []
  for (const p of i.publications) {
    const path = euProposalPathOfReference(p.reference)
    if (path && !out.some((o) => o.path === path)) out.push({ reference: p.reference!.trim(), path })
  }
  return out
}

/** A proposal of the Commission's station, with the publications that carry it (`proposalGroupsOf`). */
interface ProposalGroup {
  key: string
  heading: string
  /** The proposal's page in the monitor; null without a COM number. */
  path: string | null
  reference: string | null
  pubs: EuPortalPublication[]
}

/**
 * The proposals the Commission's station holds, where it holds two or
 * more (maintainer, 06.12.2026): until then their rows stood interleaved in
 * one frame and their lists under one heading, and a reader could not tell
 * which list was whose. Only on a legislative proposal's track, only the
 * adoptions; by COM number, so two publications of one proposal stay one
 * block, in the portal's order. An adoption without a COM number is a
 * block of its own, named by its day. Two blocks that would read alike
 * (two such adoptions on one day, or both undated) are counted from the
 * second on, „Vorschlag vom 03.11.2026 (2)" (maintainer, 06.12.2026). One
 * proposal: no groups, the section reads as before.
 */
function proposalGroupsOf(track: Track, pubs: readonly EuPortalPublication[]): ProposalGroup[] {
  if (track !== 'gesetz') return []
  const groups: ProposalGroup[] = []
  pubs.forEach((p, n) => {
    if (p.stage !== 'ADOPTION_WORKFLOW') return
    const path = euProposalPathOfReference(p.reference)
    const key = path ?? `vorschlag-${p.id ?? n}`
    const known = groups.find((g) => g.key === key)
    if (known) known.pubs.push(p)
    else {
      const reference = comNumberOf(p)
      groups.push({ key, path, reference, heading: reference ?? (p.published ? DE.proposalOn(formatDateDe(p.published)) : DE.proposalUndated), pubs: [p] })
    }
  })
  if (groups.length < 2) return []
  const seen = new Map<string, number>()
  return groups.map((g) => {
    const n = (seen.get(g.heading) ?? 0) + 1
    seen.set(g.heading, n)
    return n > 1 ? { ...g, heading: DE.proposalCounted(g.heading, n) } : g
  })
}

/**
 * Where the short cards of a section with one block per proposal stand
 * (`EuSectionGroup.doorIds`): each door under the list of the proposal
 * whose window it counts to; two proposals closing the same day share the
 * door, and its card stands under the later one's list, where the reading
 * ends. A window of no proposal keeps its card under the section's own
 * lists (`own`).
 */
function placeGroupDoors(groups: readonly ProposalGroup[], windows: readonly { id: string; counted: readonly EuPortalPublication[] }[]): { own: string[]; perGroup: string[][] } {
  const own: string[] = []
  const perGroup = groups.map((): string[] => [])
  for (const w of windows) {
    const last = groups.findLastIndex((g) => w.counted.some((p) => g.pubs.includes(p)))
    if (last >= 0) perGroup[last]!.push(w.id)
    else own.push(w.id)
  }
  return { own, perGroup }
}

/**
 * The Commission's section with one block per proposal: its own frame keeps
 * only what belongs to no proposal (often nothing); each block its frame,
 * with the „Nummer" row only where its heading is not the number, and its
 * short cards (`placeGroupDoors`). It carries no gap note: groups exist
 * only where the station holds publications.
 */
function groupedSection(
  initiativeId: number,
  st: EuRailStation,
  groups: readonly ProposalGroup[],
  facts: EuSectionFact[],
  /** Null before the doors are known: the section stands in the rail's order, its cards not yet placed. */
  placed: { own: string[]; perGroup: string[][] } | null,
): EuRailSection {
  return {
    id: st.id,
    elementId: elementIdOf(st.id),
    heading: st.name,
    record: null,
    credits: [...DE.credits],
    facts,
    doorIds: placed?.own ?? [],
    groups: groups.map((g, n): EuSectionGroup => ({
      key: g.key,
      heading: g.heading,
      facts: [...commissionFacts(initiativeId, g.pubs, g.reference === null), ...(g.path ? pointerFacts([{ reference: g.reference!, path: g.path }]) : [])],
      doorIds: placed?.perGroup[n] ?? [],
    })),
  }
}

/** The way to each proposal's page, as facts. */
const pointerFacts = (proposals: readonly { reference: string; path: string }[]): EuSectionFact[] =>
  proposals.map((p, n) => fact(`verfahren-${n}`, DE.pointer.title, [{ href: p.path, label: DE.pointer.label(p.reference), internal: true }]))

/**
 * The page of one initiative as words. `today` (ISO, Vienna) decides
 * whether a window is still open — the portal's status alone may be a day
 * old in the cache.
 */
export function euInitiativeView(i: EuInitiative, today: string): EuInitiativeView {
  const track = euInitiativeTrackOf(i.actType)
  const consulted = i.publications.filter((p) => CONSULTATION_STAGES.has(p.stage) && withPeriod(p))
  const own = i.publications.filter((p) => COMMISSION_STAGES.has(p.stage) && happened(p))
  // Anything the monitor has no stage word for still stands, under the Commission's station.
  const other = i.publications.filter((p) => !CONSULTATION_STAGES.has(p.stage) && !COMMISSION_STAGES.has(p.stage) && withPeriod(p))

  const stations: EuRailStation[] = []
  const sections: EuRailSection[] = []

  // „Konsultation": always for a legislative proposal (the act page shows it there too); for any other kind only where the portal holds a period before the draft.
  const showConsultation = track === 'gesetz' || consulted.length > 0
  if (showConsultation) {
    const gap = consulted.length ? null : track === 'gesetz' ? EU_RAIL_DE.portal.noPeriod : DE.noConsultation
    const st = station('konsultation', EU_RAIL_DE.name.konsultation, consulted.map((p) => EU_RAIL_DE.portal.until(stageDe(p), formatDateDe(p.feedbackEnd!))), gap)
    stations.push(st)
    // The missing period stands where the periods would, before the initiative.
    sections.push(section(st, [...periodFacts(i.id, consulted), initiativeFact(i)], EU_RAIL_DE.fact.consultationPeriod, true))
  }

  const name = track === 'gesetz' ? DE.name.vorschlag : track === 'kommission' ? DE.name.kommission : DE.name.sonstiges
  const ownPubs = [...own, ...other]
  const ownGap = ownPubs.length ? null : track === 'gesetz' ? DE.noProposalYet : track === 'kommission' ? DE.noDraftYet : DE.noAdoptionYet
  const ownStation = station('vorschlag', name, ownPubs.map((p) => (p.feedbackEnd
    ? EU_RAIL_DE.portal.until(isProposalFeedback(p) ? EU_RAIL_DE.portal.proposalFeedback : stageDe(p), formatDateDe(p.feedbackEnd))
    : p.published ? `${stageDe(p)} ${formatDateDe(p.published)}` : stageDe(p))), ownGap, showConsultation && ownPubs.length === 0)
  stations.push(ownStation)
  const proposals = proposalsOf(i)
  const groups = ownStation.ahead ? [] : proposalGroupsOf(track, ownPubs)
  // A section is for a station that is reached, as on a draft's page; a station ahead stands in the rail, with its one
  // line. With groups its short cards stand under the proposals' lists, placed once the doors are known (below).
  // The section's own frame: with groups, only what belongs to no proposal (often nothing).
  const ownFacts = [
    ...commissionFacts(i.id, ownPubs.filter((p) => !groups.some((g) => g.pubs.includes(p)))),
    ...pointerFacts(proposals.filter((p) => !groups.some((g) => g.path === p.path))),
    ...(showConsultation ? [] : [initiativeFact(i)]),
  ]
  if (!ownStation.ahead) {
    sections.push(groups.length
      ? groupedSection(i.id, ownStation, groups, ownFacts, null)
      : section(ownStation, ownFacts, track === 'gesetz' ? EU_RAIL_DE.fact.proposal : track === 'kommission' ? DE.draftRow : DE.adoptionRow))
  }

  // After the Commission: only a legal act passes these, and the monitor does not follow it there yet.
  if (track !== 'sonstiges') {
    const after: { id: EuRailStationId; name: string }[] = [
      ...(track === 'gesetz' ? [{ id: 'beschluss' as const, name: EU_RAIL_DE.name['parlament-rat'] }] : []),
      { id: 'amtsblatt', name: EU_RAIL_DE.name.amtsblatt },
      { id: 'wirkung', name: isDirective(i.actType) ? EU_RAIL_DE.name.umsetzung : EU_RAIL_DE.name.geltung },
    ]
    after.forEach((a, n) => {
      // As on a draft's rail, only the first station not reached says anything, and none of them has a section.
      // Where the monitor follows a proposal of the initiative, the line points to its page; the link stands in the Commission's section.
      const railLine = proposals.length ? DE.pointer.rail(proposals.length) : DE.notFollowedRail
      stations.push(station(a.id, a.name, [], n === 0 && !ownStation.ahead ? railLine : null, true))
    })
  }

  // The station the initiative is on: the last one the portal shows something at.
  const reached = stations.filter((s) => !s.ahead)
  const current = [...reached].reverse().find((s) => s.facts.length > 0) ?? reached[reached.length - 1] ?? stations[0]!
  current.current = true

  const open = i.publications.filter((p) => isOpen(p, today))
  // One door per closing day (`DoorCard`, „One door card per open window", 20.11.2026): windows that close on the
  // same day share a door, as they share a countdown; a window that closes later gets its own card, not the soonest
  // one's countdown. Two windows open at once closed on the same day in every case of 15.11.2026, so one door is the
  // rule. Soonest first; a window without a day last.
  const days = [...new Set(open.map((p) => p.feedbackEnd))].sort((a, b) => (a === null ? 1 : b === null ? -1 : a.localeCompare(b)))
  // Each door's id and the windows it counts down to.
  const windows = days.map((end) => ({ end, id: `fenster-${end ?? 'ohne-tag'}`, counted: open.filter((p) => p.feedbackEnd === end) }))
  const doors: PageDoor[] = windows.map(({ end, id, counted }) => {
    // The door again, at the end of the section that holds its windows: „Konsultation" for a stage before the draft,
    // the Commission's own station otherwise. Windows of one door in two sections: the later section, where the reading
    // ends. Two doors in one section stand there both, stacked as at the top: each counts to its own day (04.12.2026,
    // maintainer; one door until then, both leading to the same page of the portal).
    const ids = new Set(counted.map((p): EuRailStationId => (CONSULTATION_STAGES.has(p.stage) && showConsultation ? 'konsultation' : 'vorschlag')))
    const target = [...sections].reverse().find((s) => ids.has(s.id))
    return euDoor({
      id,
      section: target?.elementId ?? null,
      end,
      heading: DE.status.openNoEnd,
      href: i.url,
      label: DE.action.label,
      quote: feedbackQuoteOf(counted.map((p) => ({ stage: p.stage, onProposal: track === 'gesetz' && isProposalFeedback(p) }))),
      // Shown only beside another door (`DoorCard`): alone, the state card above says which window runs. Feedback on
      // a proposal names the proposal by its COM number, where it has one: two proposals of one initiative open at
      // once read „Rückmeldungen zum Vorschlag" twice until 06.12.2026, and a reader could not tell the cards apart.
      station: [...new Set(counted.map((p) => (isProposalFeedback(p) ? proposalDoorName(p) : stageDe(p))))].join(' und '),
    })
  })
  // The section with one block per proposal once more, now with its short cards placed under the lists.
  const at = sections.findIndex((s) => s.groups)
  if (at >= 0) {
    const here = windows.filter((w) => doors.find((d) => d.id === w.id)!.section === sections[at]!.elementId)
    sections[at] = groupedSection(i.id, ownStation, groups, ownFacts, placeGroupDoors(groups, here))
  }
  return {
    title: i.titleDe ?? i.title ?? DE.untitled(i.id),
    titleNote: !i.titleDe && i.title ? DE.englishTitle : null,
    actType: actTypeDe(i.actType) ? DE.actType(actTypeDe(i.actType)!) : null,
    status: statusOf(i, today),
    doors,
    heading: DE.heading,
    stations,
    sections,
    url: i.url,
    citation: euInitiativeCiteDe(i.publications.find((p) => p.stage === 'INIT_PLANNED')?.reference, i.titleDe ?? i.title, i.url),
  }
}
