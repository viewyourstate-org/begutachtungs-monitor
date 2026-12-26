/**
 * Which texts a Land's draft has, and so which comparisons its page shows
 * (23.10.2026) — decided here, once, from the draft's record, so that the
 * page renders what exists and the comparison service reads what is named,
 * with no Land's shape assumed in either.
 *
 *   geltend → entwurf    the Land's Textgegenüberstellung (`landTguService`)
 *   entwurf → rv         what changed after the Begutachtung
 *   rv → ausschuss       what the committee changed — where its report
 *                        carries the text (Oberösterreich)
 *   rv → plenum          what the Landtag changed — where the report does
 *                        not, and the Landtag publishes the text it passed
 *                        and the monitor reads it (`LAND_PLENUM_TEXT`: Tirol
 *                        12.12.2026 until 15.12.2026, when the Landtag did
 *                        not let programs read its Landtagsevidenz;
 *                        Steiermark since 17.12.2026, the Landtagsbeschluss's
 *                        „Gesetzestext" in Word): its own text, before the editing for
 *                        publication. In place of rv → lgbl, never beside
 *                        it; no plenum → lgbl, which would show the editing
 *                        alone
 *   rv → lgbl            what the Landtag changed — where neither text is
 *                        read (Salzburg): the Kundmachung is the Landtag's
 *                        text, with the editing for publication in it
 *   entwurf → lgbl       the whole way
 *
 * A Kundmachung is a text only where it is certain: named by the Land, or
 * decided by text (`kundmachung.ts`, `LandStage.certainBy`).
 */
import type { LandCode, LandDraftDetail, LandProcedureStep, LandTextStation } from '#shared/types'
import { LAND_COMMITTEE_TEXT, LAND_LGBL_NOT_COMPARED, LAND_NAME, LAND_PLENUM_TEXT } from '#shared/utils/laender'
import { safeExternalUrl } from '#shared/utils/safeExternalUrl'
import { lgblXmlUrl } from '../lgblIndex'
import { draftSource, pdfSource, plenumSource, readLgbl, type PagesReader, type TextSource } from './read'

/** A draft as its Land records it, before its comparisons are known. */
export type LandDraftRecord = Omit<LandDraftDetail, 'comparisons'>

/** Who publishes a Land's Landtag documents, for the credit line. */
/* Kärnten and Vorarlberg publish their Vorlagen and the Landtag's Beschlüsse on the Land's own pages (`kaernten.ts`, `vbgVorhaben.ts`). */
const LANDTAG: Record<LandCode, string> = { bgld: 'Burgenländischer Landtag', ktn: 'Land Kärnten', noe: 'NÖ Landtag', ooe: 'Oö. Landtag', sbg: 'Salzburger Landtag', stmk: 'Landtag Steiermark', t: 'Tiroler Landtag', vbg: 'Land Vorarlberg', w: 'Wiener Landtag' }

/**
 * „Regierungsvorlage, Beilage 980/2024" from Oberösterreich's step; Salzburg's
 * step is already named so; Tirol's „Regierungsvorlage, GZ 135/2026,
 * eingebracht" and Kärnten's „…, beschlossen in der 78. Regierungssitzung am
 * 08.09.2026" name the document without what happened to it.
 */
function vorlageLabel(label: string): string {
  const ooe = /Beilage\s+\d+\/\d{4}/.exec(label)?.[0]
  if (ooe) return `Regierungsvorlage, ${ooe}`
  return label.replace(/,\s*(?:eingebracht|beschlossen in der .+)$/, '')
}

/** A text whose step files Anlagen apart: carried, so the comparison says it compares without them and links each (`annexesUnread`). */
function withAnnexes(source: TextSource, step: LandProcedureStep): TextSource {
  const annexes = (step.annexes ?? []).flatMap((a) => {
    const url = safeExternalUrl(a.url)
    return url ? [{ ...a, url }] : []
  })
  return annexes.length ? { ...source, annexes } : source
}

/** A text whose step files its Erläuterungen apart (`LandProcedureStep.explanations`): named, by the text's own publisher. */
function withExplanations(source: TextSource, step: LandProcedureStep, publisher: string): TextSource {
  const url = step.explanations ? safeExternalUrl(step.explanations.url) : null
  return url ? { ...source, explanations: { label: step.explanations!.label, url, publisher } } : source
}

/** The texts of a draft's stations. `pagesOf`: how their PDFs are read — the comparison hands in the cached read (`pdfPagesService.ts`). */
export function textSources(land: LandCode, detail: LandDraftRecord, pagesOf?: PagesReader): Partial<Record<LandTextStation, TextSource>> {
  const out: Partial<Record<LandTextStation, TextSource>> = {}
  const entwurf = draftSource(detail.draft.documents, `Land ${LAND_NAME[land]}`, pagesOf)
  if (entwurf) out.entwurf = entwurf

  const rv = detail.procedure?.find((s) => s.station === 'rv')
  const rvUrl = rv?.url ? safeExternalUrl(rv.url) : null
  if (rv && rvUrl) out.rv = withExplanations(withAnnexes(pdfSource(vorlageLabel(rv.label), rvUrl, LANDTAG[land], pagesOf), rv), rv, LANDTAG[land])

  // An Initiativantrag's text, where the procedure names one as a step of its own (a law's page).
  const antrag = detail.procedure?.find((s) => s.kind === 'antrag')
  const antragUrl = antrag?.url ? safeExternalUrl(antrag.url) : null
  if (antrag && antragUrl) out.antrag = pdfSource(antrag.label, antragUrl, LANDTAG[land], pagesOf)

  const report = detail.landtag?.report
  const reportUrl = report?.url ? safeExternalUrl(report.url) : null
  if (report && reportUrl && LAND_COMMITTEE_TEXT[land] === 'inReport') out.ausschuss = pdfSource(report.label, reportUrl, LANDTAG[land], pagesOf)

  // The text the Landtag passed, where the plenary's step links it: Tirol's
  // „Gesetz nach Beschlussfassung im Landtag am …" (`parseTirolRecord`) until
  // 15.12.2026; Tirol's Landtag documents are never read since (the Landtag
  // does not let programs read its Landtagsevidenz). Steiermark's
  // Landtagsbeschluss with its „Gesetzestext" since 17.12.2026 (`stmkChainOf`).
  const plenary = LAND_PLENUM_TEXT[land] ? detail.procedure?.find((s) => s.station === 'parlament') : undefined
  const plenaryUrl = plenary?.url ? safeExternalUrl(plenary.url) : null
  if (plenary && plenaryUrl) out.plenum = withAnnexes(plenumSource(plenaryUrl, LANDTAG[land], pagesOf, plenary.label), plenary)

  // Named by the Land, but not in RIS (Burgenland's before 2015, `LandEnacted.from`; Vorarlberg's of the last days, `LandStage.from`): its text is not read.
  const stage = detail.enacted?.from === 'land' ? null : detail.draft.stage
  if (stage && stage !== 'unknown' && stage.station === 'bgbl' && stage.from !== 'land' && stage.detail && (stage.via !== 'suche' || stage.certainBy)) {
    const nr = stage.detail
    out.lgbl = { document: { label: nr, url: stage.url ?? null, publisher: 'RIS' }, read: async () => readLgbl(await lgblXmlUrl(land, nr)) }
  }
  return out
}

/** The comparisons a draft's page shows, in the page's order. `tgu`: whether the Land's Textgegenüberstellung is there to read. */
export function comparisonsOf(land: LandCode, detail: LandDraftRecord, tgu: boolean): [LandTextStation, LandTextStation][] {
  const t = textSources(land, detail)
  if (LAND_LGBL_NOT_COMPARED.includes(land)) delete t.lgbl
  const pairs: [LandTextStation, LandTextStation][] = []
  if (tgu) pairs.push(['geltend', 'entwurf'])
  if (t.entwurf && t.rv) pairs.push(['entwurf', 'rv'])
  if (t.rv && t.ausschuss) pairs.push(['rv', 'ausschuss'])
  if (t.rv && t.plenum && !t.ausschuss) pairs.push(['rv', 'plenum'])
  if (t.rv && t.lgbl && !t.ausschuss && !t.plenum) pairs.push(['rv', 'lgbl'])
  if (t.antrag && t.lgbl && !t.rv) pairs.push(['antrag', 'lgbl'])
  if (t.entwurf && t.lgbl) pairs.push(['entwurf', 'lgbl'])
  return pairs
}
