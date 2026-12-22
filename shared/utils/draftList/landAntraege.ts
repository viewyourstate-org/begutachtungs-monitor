/**
 * The Landtag motions on the Länder lists (19.12.2026,
 * `docs/decisions/lists.md`, „A Landtag's Initiativantrag is a row of the
 * Länder lists"): under which views a motion's row stands, which views
 * want the motions at all, and the sentences that say what the list holds
 * of them. The words and the join are in `shared/utils/landAntraege.ts`;
 * a motion's stations, which need the page's spine, in
 * `app/utils/landAntraege.ts`.
 */
import type { DraftStation, DraftStatus, LandAntrag, LandCode, LandLaw } from '../../types'
import { gapDe } from '../gaps'
import { LAND_ANTRAG_DE, landAntragStationOf } from '../landAntraege'
import { isLawNorm } from './facets'
import { type ArtView, FACETS_DE } from './filters'

/** A motion page's row „Landesgesetzblatt" while RIS's index did not answer (`LandAntragDetail.joinsUnread`). */
export const LAND_ANTRAG_JOINS_UNREAD_DE = gapDe('unavailable', 'ob und zu welchem Landesgesetz der Antrag wurde.')

/**
 * A motion page's row „Klubs" where the register names deputies and no Klub
 * (Niederösterreich and Oberösterreich always, others at times): the row says
 * why it holds no Klub (maintainer, 19.12.2026; silent until then).
 */
export const LAND_ANTRAG_NO_KLUB_DE = gapDe('outOfScope', 'Das Register nennt Abgeordnete, keinen Klub; Abgeordnete nennt der Monitor nicht.')

/**
 * Whether a view wants the motions' answer: where a motion's row can stand
 * (`landAntragStandsIn`), and under „Ohne Entwurf" and „Ohne zugeordneten
 * Entwurf", where the law rows that came as a motion carry its facts and
 * stand under „Klubs" by it (`landLawFacetsOf`). Not under „Mit Entwurf":
 * a motion is no draft's row there, and its law, if one, is no row either.
 * Not where only „Landesregierung" is ticked.
 */
export function landAntraegeWanted(v: ArtView): boolean {
  return isLawNorm(v.norm) && v.begutachtung !== 'mit' && (!v.weg.length || v.weg.includes('klubs'))
}

/**
 * Whether a motion is a row of its own in the view (19.12.2026): a law
 * norm, „Entwurf: mit und ohne", „Eingebracht von" all or with „Klubs"
 * ticked, never „Landesregierung" alone. Not under „Stellungnahme
 * möglich": no Landtag takes Stellungnahmen on a motion as the Nationalrat
 * does under § 23b GOG-NR (the Methode). Not under „Setzt EU-Recht um":
 * it carries no EU fact. At the station „Landtag" until promulgated, then
 * „Landesgesetzblatt" (`landAntragStationOf`). Under „Ohne Entwurf" and
 * „Ohne zugeordneten Entwurf" a motion that is no law stands nowhere:
 * whether a Land's draft stood behind it is not read
 * (`landAntragOhneGapDe`); one that became a law stands there as its law's
 * row.
 */
export function landAntragStandsIn(v: ArtView, a: Pick<LandAntrag, 'state'>, o: { status: DraftStatus; stations: readonly DraftStation[]; eu: boolean }): boolean {
  if (!isLawNorm(v.norm) || v.begutachtung !== '') return false
  if (v.weg.length && !v.weg.includes('klubs')) return false
  if (o.eu || o.status === 'open') return false
  return !o.stations.length || o.stations.includes(landAntragStationOf(a.state))
}

/**
 * A Land's law as the facets read it: by the route RIS names, and where
 * RIS names none and a motion stands for the law, as a motion's — the
 * register says who brought it in, so it stands under „Klubs" and is not
 * counted among the laws whose route is unknown (`routeUnknownCounts`).
 */
export function landLawFacetsOf<L extends Pick<LandLaw, 'route'>>(law: L, antrag: LandAntrag | null | undefined): L {
  if (law.route || !antrag) return law
  return { ...law, route: { kind: 'antrag', number: antrag.number, url: null } }
}

/** Whether the view can hold a motion or a law row carrying one: the gap sentences stand only there. */
export function landAntraegeShownIn(v: ArtView, o: { status: DraftStatus; stations: readonly DraftStation[]; eu: boolean }): boolean {
  if (!landAntraegeWanted(v) || o.eu || o.status === 'open') return false
  return !o.stations.length || o.stations.includes('parlament') || o.stations.includes('bgbl')
}

/**
 * Under „Ohne Entwurf" and „Ohne zugeordneten Entwurf" (19.12.2026): the
 * motions that are no law stand under neither, since whether a Land's
 * draft stood behind one is not read. One „Nicht im Monitor" sentence,
 * where a chosen Land's motions are read; null elsewhere.
 */
export function landAntragOhneGapDe(v: ArtView, read: readonly LandCode[]): string | null {
  if (!read.length || !isLawNorm(v.norm) || (v.begutachtung !== 'ohne' && v.begutachtung !== 'unzugeordnet')) return null
  if (v.weg.length && !v.weg.includes('klubs')) return null
  const value = FACETS_DE.begutachtung.options[v.begutachtung]
  return gapDe('outOfScope', `ob hinter einem ${LAND_ANTRAG_DE.one} im Landtag ein Entwurf des Landes stand; unter „${value}“ stehen deshalb nur die ${LAND_ANTRAG_DE.many}, die Gesetz wurden.`)
}
