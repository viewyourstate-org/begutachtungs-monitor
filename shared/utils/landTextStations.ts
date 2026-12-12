/**
 * How a Land's comparison names its texts (`LandLawDiffSection`): the Bund's
 * station each text stands for, its label, „im Entwurf" for a law only the
 * earlier text has, and each pair's anchor. Pure, so vitest reads the values
 * themselves (until 12.12.2026 a test read them out of the component's
 * source with regexes).
 */
import type { LandTextStation, LawStationId } from '../types'
import { LAW_STATION_LABEL } from './lawStations'

/** The Bund's station for the same text, whose pair question the section asks (`landStationPairQuestion`). */
export const LAND_STATION_AS_LAW: Record<Exclude<LandTextStation, 'geltend' | 'vorher' | 'nachher'>, LawStationId> = {
  entwurf: 'me',
  rv: 'rv',
  antrag: 'antrag',
  ausschuss: 'ausschuss',
  plenum: 'plenum',
  lgbl: 'bgbl',
}

/** Each text's name on the page. The text the Landtag passed is the Bund's „Plenarfassung" (`LAW_STATION_LABEL.plenum`): one word for one thing. */
export const LAND_TEXT_LABEL: Record<LandTextStation, string> = {
  geltend: 'Geltende Fassung',
  entwurf: 'Entwurf',
  rv: 'Regierungsvorlage',
  antrag: 'Initiativantrag',
  ausschuss: 'Ausschussfassung',
  plenum: LAW_STATION_LABEL.plenum,
  lgbl: 'Kundmachung',
  vorher: 'Fassung davor',
  nachher: 'Fassung danach',
}

/** „im Entwurf" — where the earlier text has a law the later one does not. */
export const LAND_TEXT_IN: Record<LandTextStation, string> = {
  geltend: 'in der geltenden Fassung',
  entwurf: 'im Entwurf',
  rv: 'in der Regierungsvorlage',
  antrag: 'im Initiativantrag',
  ausschuss: 'in der Ausschussfassung',
  plenum: 'in der Plenarfassung',
  lgbl: 'in der Kundmachung',
  vorher: 'in der Fassung davor',
  nachher: 'in der Fassung danach',
}

/**
 * Each comparison's anchor, which the bar and inbound links use. Two
 * comparisons end at the Kundmachung on a Salzburg page — the Landtag's step
 * and the whole way — and both were `textvergleich-lgbl` until 23.10.2026,
 * so the bar's link could not tell them apart. The whole way keeps it. What
 * the Landtag changed has one anchor whichever text it is read from.
 */
export const LAND_COMPARISON_ANCHOR: Readonly<Record<string, string>> = {
  'geltend>entwurf': 'gegenueberstellung',
  'entwurf>rv': 'textvergleich-rv',
  'rv>ausschuss': 'textvergleich-ausschuss',
  'rv>plenum': 'textvergleich-landtag',
  'rv>lgbl': 'textvergleich-landtag',
  'antrag>lgbl': 'textvergleich-landtag',
  'entwurf>lgbl': 'textvergleich-lgbl',
  'vorher>nachher': 'textvergleich-gesetz',
}

export function landComparisonAnchor(from: LandTextStation, to: LandTextStation): string {
  return LAND_COMPARISON_ANCHOR[`${from}>${to}`] ?? `textvergleich-${from}-${to}`
}
