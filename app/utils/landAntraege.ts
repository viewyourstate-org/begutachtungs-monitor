/**
 * The Landtag motions on the Länder lists (19.12.2026,
 * `docs/decisions/lists.md`, „A Landtag's Initiativantrag is a row of the
 * Länder lists"): under which views a motion's row stands, which views
 * want the motions at all, and the sentences that say what the list holds
 * of them. The words and the join are in `shared/utils/landAntraege.ts`.
 *
 * Pure module: no Nuxt auto-imports, so vitest imports it relatively.
 */
import type { DraftStation, DraftStatus, LandAntrag, LandAntragJoin, LandCode, LandLaw } from '#shared/types'
import { gapDe } from '#shared/utils/gaps'
import { draftStationLabel } from '#shared/utils/draftStations'
import { formatDateDe } from '#shared/utils/format'
import { LAND_ANTRAG_DE, landAntragStateDe, landAntragStationOf } from '#shared/utils/landAntraege'
import { begutachtungStation, type Station } from './spine'
import { type ArtView, FACETS_DE, isLawNorm } from './draftFilters'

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

/**
 * The states in which a motion can still become a law: the rail draws the
 * Landesgesetzblatt ahead of it only then. Not where the Landtag rejected
 * it or it was withdrawn (its Landtag line says so), not where it was
 * dealt with together with another item („miterledigt", which may have
 * become law through that item), and not where the register's state is one
 * the reader does not know: the row would claim what the evidence does not
 * carry (branch review, 20.12.2026).
 */
const LAW_AHEAD: ReadonlySet<LandAntrag['state']> = new Set(['open', 'committee', 'decided'])

/**
 * A motion page's rail (`LandAntragPage`, 20.12.2026): the whole path, as on
 * the Bund's motion (`vorlageStations`). The Begutachtung pale: the monitor
 * does not know whether the motion was consulted, through a draft of the
 * Land before it (one it knows would have moved the page to the draft's)
 * or by the Landtag itself (maintainer, 20.12.2026). The Regierungsvorlage pale
 * with its reason: the law came in as a motion. The Landtag with the
 * motion's day, then the register's state on a line of its own, current
 * while the motion can still become law. The Landesgesetzblatt reached with
 * its number (else its day) once promulgated, ahead while the motion can
 * still get there (`LAW_AHEAD`), „ausstehend" as on the Bund's rail, else
 * not drawn.
 */
export function landAntragStations(a: LandAntrag, join: LandAntragJoin | null): Station[] {
  const promulgated = a.state === 'promulgated'
  const { label, detail } = landAntragStateDe(a, join)
  /* The state with its day where line 2 dates it („Ausschussbericht vom
     12.11.2026"); the register's word where the state is unknown, and
     nothing where the register gives none (line 1 already dates the motion). */
  const now = promulgated
    ? null
    : a.state === 'unknown'
      ? (a.stateLabel ? detail : null)
      : detail && /^(?:am|vom) /.test(detail) ? `${label} ${detail}` : label
  const arrival = [LAND_ANTRAG_DE.one, a.date ? formatDateDe(a.date) : null].filter((f): f is string => !!f)
  const lawAhead = LAW_AHEAD.has(a.state)
  const stations: Station[] = [
    begutachtungStation(['nicht feststellbar', 'ob der Antrag begutachtet wurde, ist hier nicht belegt'], 'unknown'),
    { id: 'rv', name: draftStationLabel('rv'), state: 'never', facts: ['keine', LAND_ANTRAG_DE.page], comparison: null, trail: 'not-walked' },
    { id: 'parlament', name: draftStationLabel('parlament', 'land'), state: lawAhead || a.state === 'unknown' ? 'current' : 'done', facts: [], factLines: [arrival, ...(now ? [[now]] : [])], comparison: null },
  ]
  /* `detail` of a promulgated motion is its citation, or the day where no number is known (`landAntragStateDe`). */
  if (promulgated) stations.push({ id: 'bgbl', name: draftStationLabel('bgbl', 'land'), state: 'done', facts: detail ? [detail] : [], comparison: null })
  else if (lawAhead) stations.push({ id: 'bgbl', name: draftStationLabel('bgbl', 'land'), state: 'open', facts: ['ausstehend'], comparison: null })
  return stations
}
