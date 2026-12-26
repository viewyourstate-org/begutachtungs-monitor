/**
 * The sub-sections of „Im Parlament" (08.12.2026, maintainer): one per step
 * of the procedure the item went through, each with its facts, its debates,
 * the comparison of the text that step changed, and its articles
 * (`ParliamentStationSection`). The words and the pure view; the template
 * draws what this returns.
 *
 *   Stand                 the outcome, in a frame of its own (the section's)
 *   Erste Lesung          its debates and articles
 *   Im Ausschuss          Bericht, Abstimmung, the comparison Vorlage →
 *                         Ausschussfassung
 *   Im Nationalrat        Abänderungsanträge, Dritte Lesung (a treaty's
 *                         Genehmigung, a refused motion's Abstimmung), the comparison
 *                         Ausschussfassung → Plenarfassung (or the first text
 *                         → Plenarfassung where the committee published none)
 *   Im Bundesrat          Beschluss: the Einspruch or the decision with its vote
 *   Weitere Meldungen     the articles placed at no step
 *
 * A step that did not happen, or of which nothing is known, has no part:
 * no empty sub-section and no „ausstehend" (docs/decisions/ui.md, „A step
 * not reached gets no section"). A step that did not change the text says so
 * nowhere here; „unverändert beschlossen" stands in „Stand", where it stood.
 *
 * Until that day the section was one frame of rows („Im Ausschuss", „Im
 * Plenum", „Dritte Lesung", „Bundesrat"), the debates and articles under
 * the rows, and one comparison with a switch between the committee's and
 * the plenary's step under the frame: too long as one frame, and the
 * comparison stood apart from the step it belongs to.
 *
 * „Im Nationalrat", not „Im Plenum": the Bundesrat has a plenary too.
 *
 * Pure module: no Nuxt auto-imports, so vitest reads it directly.
 */
import type { EnactmentInfo, LawStationId } from '#shared/types'
import { type LawDiffScope, lawDiffSteps } from '#shared/utils/lawStations'
import { type ParliamentFacts, type RowPart, bundesratDecisionRowDe, bundesratRowDe, parliamentRailStep, plenaryAmendmentsRowDe, voteLineDe } from './spine'
import { todayIso } from '#shared/utils/format'
import { type VoteRow, committeeVoteRow, plenaryDecisionRow } from './committeeVote'
import { type ParliamentStepKey, type RowRecord, recordByPart } from './parliamentRecord'
import type { GapKind } from '#shared/utils/gaps'
import { SECTION_ID } from './detailPage'

export const PARLIAMENT_PARTS_DE = {
  /** The frame at the section's top: what Parliament did (`parliamentStandDe`). */
  stand: 'Stand',
  heading: {
    'erste-lesung': 'Erste Lesung',
    ausschuss: 'Im Ausschuss',
    nationalrat: 'Im Nationalrat',
    bundesrat: 'Im Bundesrat',
  } satisfies Record<ParliamentStepKey, string>,
  /** The committee's report, linked, with „Zitieren" and the hearing sentence. */
  report: 'Bericht',
  /** The committee's vote on the item (`committeeVoteRow`). Under „Im Ausschuss", so the title need not say whose. */
  committeeVote: 'Abstimmung',
  /** The adopted Abänderungsanträge (`plenaryAmendmentsRowDe`): „Im Plenum" until 08.12.2026. */
  amendments: 'Abänderungsanträge',
  thirdReading: 'Dritte Lesung',
  /** The Nationalrat's one vote where it holds no third reading: on a treaty by Parliament's word for it, on a committee's report about a motion (26.12.2026). */
  approval: 'Genehmigung',
  plenaryVote: 'Abstimmung',
  /** The Bundesrat's Einspruch or decision with its vote: „Bundesrat" until 08.12.2026. */
  bundesratDecision: 'Beschluss',
} as const

/** Each sub-section's id, so a step can be linked: `#parlament-ausschuss`. No `#` link at the h3 — that rule is the chapter heads' (ui.md). */
export const PARLIAMENT_PART_ID: Record<ParliamentStepKey, string> = {
  'erste-lesung': 'parlament-erste-lesung',
  ausschuss: 'parlament-ausschuss',
  nationalrat: 'parlament-nationalrat',
  bundesrat: 'parlament-bundesrat',
}

/** A fact of a step's frame; `parts` where the value carries links, `gap` where it is not known and why, both for the template. */
export interface PartFact {
  key: 'bericht' | 'abstimmung' | 'abaenderungsantraege' | 'dritte-lesung' | 'entscheidung' | 'beschluss'
  title: string
  text?: string
  parts?: RowPart[]
  gap?: { kind: GapKind; text: string }
}

export interface ParliamentPart {
  key: ParliamentStepKey
  id: string
  heading: string
  /** The step's frame; empty where it has no fact (a first reading). */
  facts: PartFact[]
  /** Its debates and articles; empty lists where it has none. */
  record: RowRecord
  /** The comparison of the text this step changed: its scope, one pair (`lawDiffSteps`). */
  comparison: LawDiffScope | null
  /** That comparison is Parliament's last, and a changed text followed the
   *  Bundesrat's Einspruch (`OBJECTION_STEPS_NOTE_DE`). */
  changedAfterObjection: boolean
}

export type ParliamentPartsInput = Pick<EnactmentInfo, 'committeeReport' | 'committeeVote' | 'plenaryAmendments' | 'vote' | 'plenaryDecision' | 'bundesratObjection' | 'bundesratDecisions' | 'debates' | 'articles'>

export interface ParliamentPartsView {
  parts: ParliamentPart[]
  /** „Weitere Meldungen": the articles placed at no step, null where none. */
  unplaced: RowRecord | null
}

const EMPTY: RowRecord = { debates: [], articles: [] }

/**
 * The sub-sections that render, in the procedure's order.
 *
 * `showDiff`: Parliament published a changed text on this page and the page
 * compares (`lastParliamentStation`, a treaty's not). `parliamentTexts`
 * decide which steps have a comparison, `origin` where the first starts.
 */
export function parliamentParts(
  e: ParliamentPartsInput,
  options: { parliamentTexts: readonly LawStationId[]; showDiff: boolean; origin?: 'me' | 'rv' | 'antrag' },
): ParliamentPartsView {
  const record = recordByPart(e.debates, e.articles)
  const compares = (scope: LawDiffScope) => options.showDiff && lawDiffSteps(scope, options.parliamentTexts, options.origin).length > 0
  const ausschussDiff = compares('ausschuss')
  const nationalratDiff = compares('nationalrat')
  const objectionChanged = e.bundesratObjection?.outcome === 'new-decision'

  const committeeVote = committeeVoteRow(e.committeeVote)
  const amendments = plenaryAmendmentsRowDe(e.plenaryAmendments)
  const vote = voteLineDe(e.vote)
  const plenaryDecision: VoteRow | null = plenaryDecisionRow(e.plenaryDecision)
  // The Einspruch where one stands (its own item linked), else the decision and its vote.
  const objection = e.bundesratObjection ? bundesratRowDe(e.bundesratObjection) : null
  const decision = bundesratDecisionRowDe(e)

  const facts: Record<ParliamentStepKey, PartFact[]> = {
    'erste-lesung': [],
    ausschuss: [
      ...(e.committeeReport ? [{ key: 'bericht' as const, title: PARLIAMENT_PARTS_DE.report }] : []),
      ...(committeeVote ? [{ key: 'abstimmung' as const, title: PARLIAMENT_PARTS_DE.committeeVote, ...committeeVote }] : []),
    ],
    nationalrat: [
      // In procedural order: the motions adopted, then the vote on the whole.
      // A row is missing where the Verlauf names nothing — never „keine".
      ...(amendments ? [{ key: 'abaenderungsantraege' as const, title: PARLIAMENT_PARTS_DE.amendments, text: amendments.text, parts: amendments.parts }] : []),
      ...(vote ? [{ key: 'dritte-lesung' as const, title: PARLIAMENT_PARTS_DE.thirdReading, text: `${vote}.` }] : []),
      ...(plenaryDecision
        ? [{ key: 'entscheidung' as const, title: e.plenaryDecision?.kind === 'genehmigung' ? PARLIAMENT_PARTS_DE.approval : PARLIAMENT_PARTS_DE.plenaryVote, ...plenaryDecision }]
        : []),
    ],
    bundesrat: objection
      ? [{
          key: 'beschluss',
          title: PARLIAMENT_PARTS_DE.bundesratDecision,
          text: objection.text,
          parts: objection.ebr
            ? [{ text: `${objection.lead} (` }, { text: objection.ebr.citation, href: objection.ebr.url }, { text: `)${objection.tail}` }]
            : undefined,
        }]
      : decision ? [{ key: 'beschluss', title: PARLIAMENT_PARTS_DE.bundesratDecision, text: decision }] : [],
  }
  const comparison: Record<ParliamentStepKey, LawDiffScope | null> = {
    'erste-lesung': null,
    ausschuss: ausschussDiff ? 'ausschuss' : null,
    nationalrat: nationalratDiff ? 'nationalrat' : null,
    bundesrat: null,
  }
  // The note goes over the last of Parliament's comparisons, the one a reader could take for the law.
  const last: ParliamentStepKey | null = nationalratDiff ? 'nationalrat' : ausschussDiff ? 'ausschuss' : null

  const order: ParliamentStepKey[] = ['erste-lesung', 'ausschuss', 'nationalrat', 'bundesrat']
  const parts = order
    .map((key): ParliamentPart => ({
      key,
      id: PARLIAMENT_PART_ID[key],
      heading: PARLIAMENT_PARTS_DE.heading[key],
      facts: facts[key],
      record: record[key] ?? EMPTY,
      comparison: comparison[key],
      changedAfterObjection: objectionChanged && key === last,
    }))
    // Something to say, or no sub-section.
    .filter((p) => p.facts.length > 0 || p.record.debates.length > 0 || p.record.articles.length > 0 || p.comparison !== null)
  return { parts, unplaced: record.meldungen ?? null }
}

/**
 * Where the rail's Parlament row leads (08.12.2026, maintainer): its one
 * link opens the sub-section of the latest step its lines list
 * (`parliamentRailStep`) — `#parlament-ausschuss` where the last line is
 * „im Ausschuss: Bericht am …" —, and the section `#parlament` where the
 * procedure ended otherwise or the step's sub-section does not render (`parliamentParts` drops a step with nothing to say). The
 * rail's facts never link (docs/decisions/ui.md); the row's anchor does.
 * `options` are the section's own (`ParliamentStationSection`), so the
 * anchor sees the sub-sections the page draws.
 */
export function parliamentStepAnchor(
  d: ParliamentFacts,
  options: { parliamentTexts: readonly LawStationId[]; showDiff: boolean; origin?: 'me' | 'rv' | 'antrag' },
  today: string = todayIso(),
): string {
  const step = d.enactment ? parliamentRailStep(d, today)?.step : null
  const rendered = step && d.enactment ? parliamentParts(d.enactment, options).parts.some((p) => p.key === step) : false
  return step && rendered ? `#${PARLIAMENT_PART_ID[step]}` : `#${SECTION_ID.parlament}`
}
