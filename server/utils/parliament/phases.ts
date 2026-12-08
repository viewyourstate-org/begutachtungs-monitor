/**
 * The phases of an item's Verlauf (`content.phase[]` of the detail JSON) as
 * the debates (`debates.ts`) and the Parlamentskorrespondenz's placing
 * (`correspondence.ts`) both read them: the raw shapes, and which step of
 * Parliament's procedure a phase stands for (08.12.2026). One home, so
 * neither reader depends on the other.
 *
 * PURE MODULE — only relative imports.
 */
import type { ParliamentStep } from '../../../shared/types'
import type { RawPhase, RawStage } from './detailJson'

/** A protocol reference beside a speech or a stage (`fsth[]`). */
export interface RawProtocolRef {
  gp_code?: string | null
  sitzung_id?: number | string | null
  fund_von?: number | string | null
  fund_bis?: number | string | null
  url?: string | null
  title?: string | null
}

/** The speakers' table of a stage (`reden`). */
export interface RawSpeechTable {
  rendertype?: string | null
  data?: {
    header?: unknown[] | null
    rows?: unknown[][] | null
  } | null
}

/** A stage of the Verlauf (`RawStage`) with what the debates read: its speakers' table and its protocol pages. */
export interface RawVerlaufStage extends RawStage {
  reden?: RawSpeechTable | null
  fsth?: RawProtocolRef[] | null
}

/** A phase of the Verlauf (`RawPhase`) with such stages. */
export interface RawVerlaufPhase extends RawPhase {
  stages?: RawVerlaufStage[] | null
}

/**
 * The Verlauf's phases by their name → the step. „Einbringung NR" opens an
 * Antrag's record where a Vorlage's says „Einlangen NR". Counted on
 * 08.12.2026 over the caches: these eight names, nothing else.
 */
export const PHASE_STEP: Readonly<Record<string, ParliamentStep>> = {
  'Einlangen NR': 'einlangen-nr',
  'Einbringung NR': 'einlangen-nr',
  'Erste Lesung NR': 'erste-lesung-nr',
  'Ausschussberatungen NR': 'ausschuss-nr',
  'Plenarberatungen NR': 'plenum-nr',
  'Einlangen BR': 'einlangen-br',
  'Ausschussberatungen BR': 'ausschuss-br',
  'Plenarberatungen BR': 'plenum-br',
}

/** The step a phase stands for, or null for a phase of another name. */
export function stepOfPhase(name: string | null | undefined): ParliamentStep | null {
  return PHASE_STEP[(name ?? '').trim()] ?? null
}
