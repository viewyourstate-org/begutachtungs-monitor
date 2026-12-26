/**
 * What the list of a Land does not hold, and whose gap it is, in one place
 * (25.10.2026): the lists' line „Nicht vollständig in der Liste" names the
 * Länder that stand here (`listCoverageParts`), and the list of one Land
 * says the sentence itself; never more than was measured
 * (docs/research/laender-luecken.md holds the numbers).
 *
 * The sentences stood in the Länder's rows on `/datenlage` until that page
 * went (23.12.2026), and the lists linked there. A gap is said where it is
 * met, so they stand in the list since, each opening with the lead word of
 * whose gap it is (`gaps.ts`) and naming in its reason what it speaks of,
 * since a list merges it with its other gaps (`mergeGaps.ts`).
 *
 * Pure module (auto-imported; vitest imports it relatively).
 */
import type { LandCode } from '../types'
import { gapDe } from './gaps'

/**
 * The steps of a Land the lists' notices are judged by
 * (`shared/utils/datenlage.ts`), besides the ones no list needs.
 */
export const COVERAGE_ROWS = ['verordnungen', 'archive', 'frist', 'way', 'kundmachung', 'tgu', 'texts', 'statements'] as const

export type CoverageRow = (typeof COVERAGE_ROWS)[number]

/**
 * Per Land what its list lacks. A Land that is not here gives the list
 * everything it needs: Burgenland shows every draft since 2007 (it names no
 * start of the Begutachtung, so a draft stands at the end of its Frist),
 * Salzburg every draft since 2004 (closed ones by their start alone).
 */
const LAND_LIST_GAP_DE: Readonly<Partial<Record<LandCode, string | readonly string[]>>> = {
  noe: gapDe('notPublished', 'abgeschlossene Entwürfe. Niederösterreich zeigt einen Entwurf nur, solange seine Begutachtung läuft.'),
  stmk: gapDe('outOfScope', 'Gesetzesentwürfe der Steiermark vor Juni 2015 und Verordnungsentwürfe. Der Monitor liest diese Entwürfe noch nicht.'),
  // Two gaps with two owners. The Land's: on 26.12.2026 its list held every law from LGBl. Nr. 29/2025 on.
  vbg: [
    gapDe('notPublished', 'Gesetzesentwürfe aus Vorarlberg, deren Vorhaben länger abgeschlossen ist. Das Land Vorarlberg führt nur laufende und kürzlich abgeschlossene Gesetzesvorhaben; wie lange, sagt es nicht.'),
    gapDe('outOfScope', 'Verordnungsentwürfe aus Vorarlberg. Das Veröffentlichungsportal, auf dem Vorarlberg einige Verordnungsentwürfe vier Wochen lang zeigen muss, liest der Monitor nicht.'),
  ],
  ktn: gapDe('notPublished', 'das Datum der Gesetzesentwürfe, deren Begutachtung in Kärnten seit 2022 zu Ende ging. Ein solcher Entwurf ohne Regierungsvorlage steht in keinem Zeitraum.'),
  // 26.12.2026: 14 of the archive's 148 Verordnungsentwürfe, 13 of 2017 and one of 2018. No day
  // is guessed from the archive's year: it is the year the Land filed the draft under, and a
  // Frist of November 2024 stands under 2025.
  ooe: gapDe('notPublished', 'Beginn und Frist einiger Verordnungsentwürfe aus Oberösterreich aus den Jahren 2017 und 2018. Ein solcher Entwurf steht in keinem Zeitraum.'),
  t: gapDe('outOfScope', 'ältere Gesetzesentwürfe aus Tirol. Ein Tiroler Gesetzesentwurf steht einige Wochen auf der Website des Landes Tirol, danach nur in der Landtagsevidenz. Tirols Landtag lässt seine Landtagsevidenz nicht von Programmen lesen.'),
  w: gapDe('notPublished', 'ältere Entwürfe. Wien nimmt einen Entwurf mit dem Beschluss vom Netz, spätestens nach einem Jahr.'),
}

/** The Länder whose sentence above is about drafts no period can hold: there the live count speaks of those. */
export const LANDS_GAP_IS_DATES: readonly LandCode[] = ['ktn', 'ooe']

/** What a Land's list lacks, a sentence per owner of the gap; empty where it lacks nothing. */
export const landListGapsDe = (land: LandCode): readonly string[] => [LAND_LIST_GAP_DE[land] ?? []].flat()
