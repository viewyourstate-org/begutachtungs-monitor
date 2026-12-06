import type { LandProcedureStep, LandStage } from '#shared/types'
import type { StationId } from './spine'
import { SECTION_ID } from './detailPage'

/**
 * Which chapters after the Begutachtung a Land's page renders, and where the
 * rail's rows link (06.12.2026). One function for the page of a Land's draft
 * (`LandDraftPage`) and the page of a Land's law without a draft
 * (`LandLawPage`), and the chapters (`LandStationSections`) and the rail's
 * links (`landStationAnchors`) both read its answer, so a row never links
 * into a chapter that is not there or into another station's chapter.
 *
 * Until that day the law page drew its own „Im Landtag" and „Im
 * Landesgesetzblatt" and had no „Die Regierungsvorlage": the Vorlage stood
 * as a row „Eingebracht" under „Im Landtag", its row on the rail linked
 * there, and the Landtag's folded record listed it as a step. The draft page
 * computed its links by hand from „the same conditions" as its chapters.
 *
 * An Initiativantrag is no chapter of its own: it is a step of the Landtag,
 * as a motion on the Bund's page stands under „Im Parlament"
 * (`ITEM_KIND_DE.initiativantrag.section`); its row on a law's rail stays
 * plain text.
 */
export interface LandStationInput {
  /** The record of what came after the Begutachtung, station steps tagged; null where the Land keeps none. */
  procedure: readonly LandProcedureStep[] | null
  /** The furthest station reached (`LandConsultation.stage`); a law's page passes its Kundmachung. */
  stage: LandStage | 'unknown' | null | undefined
  /**
   * The page of a law: the Landtag passed it, so „Im Landtag" stands even
   * where RIS names no step of it, and no reached station is inferred from
   * the stage alone.
   */
  law?: boolean
  /** Where the record comes from: `ris` for a law's record built from RIS's fields, which is no Landtag's record and is not folded under the chapter. */
  recordFrom?: 'landtag' | 'ris'
}

export interface LandStationView {
  /**
   * „Die Regierungsvorlage": its step in the record, or null where the
   * rail marks the Vorlage reached (the record reached a later station) and
   * the record names none — then the chapter says so (`missingVorlage`).
   */
  rv: { step: LandProcedureStep | null } | null
  /** „Im Landtag". */
  landtag: boolean
  /** The steps folded under „Alle Schritte im Landtag": the Landtag's whole record, empty where it is RIS's fields. */
  record: LandProcedureStep[]
  /** „Im Landesgesetzblatt": the Kundmachung, with its number. */
  kundmachung: LandStage | null
}

export function landStationView(input: LandStationInput): LandStationView {
  const steps = input.procedure ?? []
  const s = input.stage && input.stage !== 'unknown' ? input.stage : null
  const rvStep = steps.find((st) => st.station === 'rv') ?? null
  /* The rail (`landStations`) marks the Vorlage reached whenever a station
     the Land's record or join gives is reached; a find of the title search
     alone shows no Vorlage row. */
  const reachedWithoutStep = !input.law && !rvStep && s !== null && s.via !== 'suche'
  return {
    rv: rvStep ? { step: rvStep } : reachedWithoutStep ? { step: null } : null,
    // What the Landtag did past the Vorlage's arrival and the Kundmachung; on a law's page, always.
    landtag: input.law === true || steps.some((st) => st.station !== 'rv' && st.station !== 'bgbl'),
    record: input.recordFrom === 'ris' ? [] : [...steps],
    kundmachung: s && s.station === 'bgbl' && s.detail ? s : null,
  }
}

/** The rail's links into the chapters the view renders, and only those. */
export function landStationAnchors(v: LandStationView): Partial<Record<StationId, string>> {
  return {
    ...(v.rv ? { rv: `#${SECTION_ID.rv}` } : {}),
    ...(v.landtag ? { parlament: `#${SECTION_ID.landtag}` } : {}),
    ...(v.kundmachung ? { bgbl: `#${SECTION_ID.lgbl}` } : {}),
  }
}
