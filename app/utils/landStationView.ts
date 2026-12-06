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
   * `law`: the page of a law. The Landtag passed it, so „Im Landtag" stands
   * even where RIS names no step of it, and no reached station is inferred
   * from the stage alone. Default `draft`.
   */
  page?: 'draft' | 'law'
  /** Where the record comes from: `ris` for a law's record built from RIS's fields, which is no Landtag's record and is not folded under the chapter. Default `landtag`. */
  recordFrom?: 'landtag' | 'ris'
}

/** A Kundmachung the page can name: one with its number. */
export type NamedKundmachung = LandStage & { detail: string }

export interface LandStationView {
  /**
   * „Die Regierungsvorlage": its step in the record, or null where the
   * rail marks the Vorlage reached (the record reached a later station) and
   * the record names none — then the chapter says so (the gap sentence
   * under „Die Regierungsvorlage" in `LandStationSections`).
   */
  rv: { step: LandProcedureStep | null } | null
  /** „Im Landtag". */
  landtag: boolean
  /**
   * The Landtag has decided: its Beschluss is in the record, or the rail
   * marks the Landtag reached (a Kundmachung proves a Beschluss), or the
   * page is a law's. „Im Landtag" then says „Beschlossen" and the vote, or
   * why the vote is missing — also where the record lists no step of it.
   */
  landtagDecided: boolean
  /** The steps folded under „Alle Schritte im Landtag": the Landtag's whole record, empty where it is RIS's fields. */
  record: LandProcedureStep[]
  /**
   * „Im Landesgesetzblatt": the Kundmachung with its number, or, where the
   * rail marks it reached and the record gives no number (an Oberösterreich
   * step whose number was not read), its day alone — then the section says
   * why it names none.
   */
  lgbl: { kundmachung: NamedKundmachung | null; date: string | null } | null
  /** The input's page and record source, which the sections read from here, never from a second prop. */
  page: 'draft' | 'law'
  recordFrom: 'landtag' | 'ris'
}

export function landStationView(input: LandStationInput): LandStationView {
  const steps = input.procedure ?? []
  const s = input.stage && input.stage !== 'unknown' ? input.stage : null
  const page = input.page ?? 'draft'
  const recordFrom = input.recordFrom ?? 'landtag'
  const rvStep = steps.find((st) => st.station === 'rv') ?? null
  /* Whether the rail (`landStations`) shows the stations after the
     Begutachtung: wherever the Land's record or join gives one; a find of
     the title search alone shows only the Landesgesetzblatt, unless RIS
     links it to the Vorlage the record lists. Each station the rail then
     marks reached has its section here. */
  const railShowsStations = s !== null && (s.via !== 'suche' || (s.certainBy !== undefined && rvStep !== null))
  const reachedWithoutStep = page === 'draft' && !rvStep && railShowsStations
  const landtagDecided = page === 'law' || (railShowsStations && (s.station === 'parlament' || s.station === 'bgbl'))
  return {
    rv: rvStep ? { step: rvStep } : reachedWithoutStep ? { step: null } : null,
    // What the Landtag did past the Vorlage's arrival and the Kundmachung, or that it decided.
    landtag: landtagDecided || steps.some((st) => st.station !== 'rv' && st.station !== 'bgbl'),
    landtagDecided,
    record: recordFrom === 'ris' ? [] : [...steps],
    lgbl: s?.station === 'bgbl'
      ? s.detail
        ? { kundmachung: { ...s, detail: s.detail }, date: s.date }
        : railShowsStations ? { kundmachung: null, date: s.date } : null
      : null,
    page,
    recordFrom,
  }
}

/** The rail's links into the chapters the view renders, and only those. */
export function landStationAnchors(v: LandStationView): Partial<Record<StationId, string>> {
  return {
    ...(v.rv ? { rv: `#${SECTION_ID.rv}` } : {}),
    ...(v.landtag ? { parlament: `#${SECTION_ID.landtag}` } : {}),
    ...(v.lgbl ? { bgbl: `#${SECTION_ID.lgbl}` } : {}),
  }
}
