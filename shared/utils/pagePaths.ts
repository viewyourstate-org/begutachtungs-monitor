/**
 * The address of every page of one thing (a draft, a law, a petition, an
 * EU act), in one place (25.12.2026). One rule: the level, what it is in
 * the plural, its number.
 *
 *   /bund/entwuerfe/XXVIII/88   /laender/salzburg/gesetze/2026/57   /eu/richtlinien/2024/1069
 *
 * Until then the pages stood under the lists of an older header:
 * `/entwuerfe` held the Bund's drafts, its Vorlagen and motions, and the
 * Länder's drafts and laws; `/bundesrecht`, `/anliegen` and `/eu-recht` the
 * rest. The lists had moved below their levels on 10.12.2026 and the
 * single pages had not, so an address said neither whose lawmaking it is
 * nor where cutting its end off would lead. The old addresses answer 301
 * (`successorPath`, `formerPaths.ts`).
 *
 * No other file writes such an address out. A link is built by the helper
 * of its thing (`draftPath`, `itemPath`, `landDraftPath`, `landLawPath`,
 * `landAntragPath`, `anliegenPath`, `euActPath`, …), which asks this
 * module; `pnpm check:rules` (`page-address`) finds an old one.
 *
 * THE PATH WORD IS NOT THE KIND. A kind stays singular in the types and in
 * the API's addresses (`/api/verfahren/<gp>/vorlage/<nr>`); the maps here
 * give a page its plural.
 *
 * REJECTED: `/verfahren` for every page, since a petition and an EU act are
 * procedures too and the word would tell nothing apart; `/gesetze` for the
 * drafts, since most never become one and the word names the laws' pages.
 *
 * Pure module without an import that runs: every path helper reads it, so
 * it can read none of them.
 */
import type { AnliegenKind, ProcedureItemKind } from '../types'

/** The levels' own pages, and the first part of every address below them. */
export const LEVEL_BASE = { eu: '/eu', bund: '/bund', laender: '/laender' } as const

/** What the Bund has pages of: a draft, an item of the Nationalrat, a law, an Anliegen. */
export type BundPageKind = 'entwurf' | ProcedureItemKind | 'gesetz' | AnliegenKind

/** The kinds whose pages stand under a period and a number, as Vorlagen and motions do (`itemPath`). */
const ITEM_SEGMENT: Readonly<Record<ProcedureItemKind, string>> = {
  regierungsvorlage: 'vorlagen',
  initiativantrag: 'antraege',
  ausschussantrag: 'ausschussantraege',
  bundesratsantrag: 'bundesratsantraege',
  staatsvertrag: 'staatsvertraege',
}

const ANLIEGEN_SEGMENT: Readonly<Record<AnliegenKind, string>> = {
  petition: 'petitionen',
  buergerinitiative: 'buergerinitiativen',
  // Singular and plural alike.
  volksbegehren: 'volksbegehren',
  'petition-bundesrat': 'bundesratspetitionen',
}

const BUND_SEGMENT: Readonly<Record<BundPageKind, string>> = { entwurf: 'entwuerfe', ...ITEM_SEGMENT, gesetz: 'gesetze', ...ANLIEGEN_SEGMENT }

/** What a Land has pages of: a draft, a motion in the Landtag, a law. */
export type LandPageKind = 'entwurf' | 'antrag' | 'gesetz'

const LAND_SEGMENT: Readonly<Record<LandPageKind, string>> = { entwurf: 'entwuerfe', antrag: 'antraege', gesetz: 'gesetze' }

/** The EU's acts, by the kind their citation names (`euActCelex`). */
export type EuActPageKind = 'richtlinie' | 'verordnung' | 'beschluss' | 'rahmenbeschluss'

/** What the EU has pages of: an act, a proposal and an initiative of the Commission, a European Citizens' Initiative. */
export type EuPageKind = EuActPageKind | 'vorschlag' | 'initiative' | 'buergerinitiative'

const EU_ACT_SEGMENT: Readonly<Record<EuActPageKind, string>> = {
  richtlinie: 'richtlinien',
  verordnung: 'verordnungen',
  beschluss: 'beschluesse',
  rahmenbeschluss: 'rahmenbeschluesse',
}

const EU_SEGMENT: Readonly<Record<EuPageKind, string>> = {
  ...EU_ACT_SEGMENT,
  vorschlag: 'vorschlaege',
  initiative: 'initiativen',
  buergerinitiative: 'buergerinitiativen',
}

type Part = string | number

const join = (...parts: Part[]): string => parts.join('/')

/**
 * `bundPagePath('entwurf', 'XXVIII', 88)` → `/bund/entwuerfe/XXVIII/88`;
 * without a number the bare word, which leads on to a list
 * (`listOfShortenedPath`). The parts are put in as given: the callers pass
 * numbers and checked ids, never a reader's input.
 */
export function bundPagePath(kind: BundPageKind, ...parts: Part[]): string {
  return join(LEVEL_BASE.bund, BUND_SEGMENT[kind], ...parts)
}

/** `landPagePath('salzburg', 'gesetz', 2026, 57)` → `/laender/salzburg/gesetze/2026/57`; `slug` is the Land's (`LAND_SLUG`). */
export function landPagePath(slug: string, kind: LandPageKind, ...parts: Part[]): string {
  return join(LEVEL_BASE.laender, slug, LAND_SEGMENT[kind], ...parts)
}

/** `euPagePath('richtlinie', 2024, 1069)` → `/eu/richtlinien/2024/1069`. */
export function euPagePath(kind: EuPageKind, ...parts: Part[]): string {
  return join(LEVEL_BASE.eu, EU_SEGMENT[kind], ...parts)
}

/** The kind a path word names, or null; the word as addresses write it, in lower case. */
function kindOf<K extends string>(segments: Readonly<Record<K, string>>, word: string): K | null {
  return (Object.keys(segments) as K[]).find((kind) => segments[kind] === word) ?? null
}

/** `vorlagen` → `regierungsvorlage`; null for a word that names no page of the Bund. */
export function bundPageKindOf(word: string): BundPageKind | null {
  return kindOf(BUND_SEGMENT, word)
}

/** `gesetze` → `gesetz`; null for a word that names no page of a Land. */
export function landPageKindOf(word: string): LandPageKind | null {
  return kindOf(LAND_SEGMENT, word)
}

/** `richtlinien` → `richtlinie`; null for a word that names no page of the EU. */
export function euPageKindOf(word: string): EuPageKind | null {
  return kindOf(EU_SEGMENT, word)
}

/** `vorlagen` → `regierungsvorlage`; null for any other word, the Bund's other pages included. */
export function itemPageKindOf(word: string): ProcedureItemKind | null {
  return kindOf(ITEM_SEGMENT, word)
}

/** `petitionen` → `petition`; null for any other word, the Bund's other pages included. */
export function anliegenPageKindOf(word: string): AnliegenKind | null {
  return kindOf(ANLIEGEN_SEGMENT, word)
}

/** `richtlinien` → `richtlinie`; null for any other word, the EU's other pages included. */
export function euActPageKindOf(word: string): EuActPageKind | null {
  return kindOf(EU_ACT_SEGMENT, word)
}
