/**
 * What a Landesgesetz's page says about a Begutachtung — the first
 * station of its card, one fact and a short reason, pale where none took
 * place or none can be told (`begutachtungStation`). Pure: the bar and
 * vitest read the same words.
 *
 * The wording rules of the Bund's laws hold: „ohne Begutachtung", never
 * „übersprungen" or „umgangen"; a procedural fact, no blame; and the wins
 * as prominent as the rest — a Vorlage that reports its Begutachtung is an
 * ordinary, ink station.
 */
import { listDe } from '#shared/utils/draftList/listDe'
import { gapDe, gapLabelDe } from '#shared/utils/gaps'
import { LAND_CONSOLIDATION_DAYS, LAND_DRAFTS_MISSING, LAND_LAW_DRAFTS_CLOSED } from '#shared/utils/laender'
import { displayId } from '#shared/utils/unitName'
import type { BgblLawsResponse, LandCode, LandLaw, LandLawDetail, LandLawUnread } from '#shared/types'
import { fassungFacts, type FassungFact } from './geltendeFassung'
import { unitList } from './lesefassung'
import { UNZUGEORDNET_VIEW, viewAdmitsLandLaw } from './draftFilters'
import type { TermKey } from './terms'

/**
 * Why a draft may have existed and is no longer to be seen, where the
 * Land's register does not reach back far enough for this law
 * (`registerCovers` false) — in the Land's own terms where it states a
 * limit, else the register's reach.
 */
const SHORT_REGISTER: Partial<Record<LandCode, string>> = {
  noe: 'Niederösterreich veröffentlicht Entwürfe nur während der Frist',
  t: 'Tirol führt Gesetzesentwürfe nur einige Wochen auf seiner Liste',
  vbg: 'Vorarlberg führt nur laufende und kürzlich abgeschlossene Gesetzesvorhaben',
  w: 'Wien veröffentlicht Entwürfe höchstens ein Jahr lang',
}

const MAY_HAVE_EXISTED = 'ein Entwurf kann es gegeben haben und ist nicht mehr veröffentlicht'

/** The facts of the Begutachtung station, and whether it is pale. */
export function landLawBegutachtungFacts(law: Pick<LandLaw, 'land' | 'route' | 'begutachtung' | 'registerCovers' | 'registerUnreadable'>): { facts: string[]; pale: boolean } {
  const b = law.begutachtung
  const unknown = (reason: string) => ({ facts: ['nicht feststellbar', reason], pale: true })
  const beyondReach = () => ({ facts: ['nicht feststellbar', SHORT_REGISTER[law.land] ?? 'das Register des Landes reicht nicht so weit zurück', MAY_HAVE_EXISTED], pale: true })
  switch (b.kind) {
    case 'consulted':
      return b.by === 'heading'
        ? { facts: ['laut Erläuterungen der Regierungsvorlage durchgeführt'], pale: false }
        : { facts: ['durchgeführt', 'Entwurf im Register des Landes'], pale: false }
    case 'none':
      return {
        // One fact and its reason, in the Bund's grammar („ohne Begutachtung · kein Ministerialentwurf").
        facts: ['ohne Begutachtung', law.route?.kind === 'antrag'
          ? 'kein Entwurf im Register, Antrag und Ausschussbericht nennen keine'
          : 'kein Entwurf im Register, Regierungsvorlage und Ausschussbericht nennen keine'],
        pale: true,
      }
    case 'silent':
      switch (b.reason) {
        case 'unsupported':
        case 'register-reach':
          if (LAND_DRAFTS_MISSING.includes(law.land)) return unknown(gapLabelDe(LAND_LAW_DRAFTS_CLOSED.includes(law.land) ? 'Gesetzesentwürfe des Landes' : 'Entwürfe des Landes', 'outOfScope'))
          if (law.registerCovers === null) return unknown(gapLabelDe('Register des Landes', law.registerUnreadable ? 'unreadable' : 'unavailable'))
          return law.registerCovers ? unknown('kein Entwurf im Register des Landes zugeordnet') : beyondReach()
        case 'budget':
          return unknown('Landeshaushaltsgesetz')
        case 'similar-draft':
          return unknown('ein Entwurf mit ähnlichem Titel ist ihm nicht sicher zuzuordnen')
        case 'mentions':
          return unknown('die Unterlagen des Landtags erwähnen eine Begutachtung')
        case 'contradictory':
          return unknown('die Regierungsvorlage nennt ein Ergebnis und zugleich keine Begutachtung')
        case 'pending':
          return unknown('die Unterlagen des Landtags werden gerade gelesen')
        case 'unread':
          return unknown(gapLabelDe('Unterlagen des Landtags', 'unavailable'))
        case 'no-route':
          return unknown('das RIS nennt weder Regierungsvorlage noch Initiativantrag')
      }
  }
  return unknown('kein Beleg')
}

/**
 * The note under the law's card (`TermNote`): the word the list files the law
 * under, explained on its page (`docs/decisions/ui.md`, „A list's notes state,
 * they do not explain"). „ohne Begutachtung" where the evidence says so;
 * „ohne zugeordneten Entwurf" for every other law the list's option of that
 * name holds (`viewAdmitsLandLaw`, the one decision for both); none for a
 * law before the register's reach, which the list calls a plain
 * „Landesgesetz" and whose station says why (12.12.2026).
 */
export function landLawTerm(law: Pick<LandLaw, 'begutachtung' | 'registerCovers' | 'route'>): TermKey | null {
  if (law.begutachtung.kind === 'none') return 'ohne-begutachtung-land'
  return viewAdmitsLandLaw(UNZUGEORDNET_VIEW, law) ? 'ohne-zugeordneten-entwurf' : null
}

/**
 * The Bund's three cases (`fassungFacts`) for a Landesgesetz — with one
 * difference: a law RIS has not consolidated after two months may never
 * be (a Landesverfassungsgesetz, a law RIS keeps outside LrKons), and
 * „folgt mit einigen Tagen Verzug" would then promise what does not come.
 * Then the fact says only what the search found: nothing.
 */
export function landFassungFacts(fassung: BgblLawsResponse | null | undefined, kundgemacht: string | null, today: string = new Date().toISOString().slice(0, 10)): FassungFact[] {
  const facts = fassungFacts(fassung, 'Gesetze')
  const old = kundgemacht !== null && Date.parse(today) - Date.parse(kundgemacht) > LAND_CONSOLIDATION_DAYS * 86_400_000
  return facts.map((f) => (f.key === 'fassung' && f.text && old
    ? { ...f, text: gapDe('notPublished', 'Eine konsolidierte Fassung, die dieses Landesgesetzblatt nennt, verzeichnet das RIS nicht.') }
    : f))
}

/** „§ 3 – Begriffsbestimmungen", „Z 4", „Präambel"; null for an Artikel's plain text, which the Artikel's own line names. */
export function landLawUnitName({ id, heading }: NonNullable<LandLawDetail['text']>[number]['units'][number]): string | null {
  return [id && displayId(id), heading].filter(Boolean).join(' – ') || null
}

/** „Artikel I §§ 12 und 14 sowie Artikel III", as law cites them. */
function unreadParts(unread: readonly LandLawUnread[]): string {
  const byArticle = new Map<string | null, string[]>()
  for (const { article, id } of unread) byArticle.set(article, [...(byArticle.get(article) ?? []), ...(id ? [id.replace(/^§/, '')] : [])])
  return listDe([...byArticle].map(([article, ids]) => [article, unitList(ids)].filter(Boolean).join(' ')), 'sowie')
}

/**
 * The two gaps of a law's text (26.12.2026), after „Nicht lesbar:"; the link
 * to the RIS stands behind them. Until that day a law none of whose §§ was
 * read showed no text and no word about it (Burgenland LGBl. Nr. 79/2025).
 */
export const LAND_LAW_TEXT_UNREAD_DE = 'der Text dieses Gesetzes. Der Monitor konnte ihn aus dem Landesgesetzblatt nicht auslesen.'

export function landLawPartsUnreadDe(unread: readonly LandLawUnread[]): string {
  return `${unreadParts(unread)}. Den Text dazu konnte der Monitor aus dem Landesgesetzblatt nicht auslesen.`
}

/** The same over a comparison with the Landesgesetzblatt, where a missing § reads as removed or as a change of the § before it; null where all of it was read. */
export function landLawPartsUncomparedNote(unread: readonly LandLawUnread[] | undefined): string | null {
  if (!unread?.length) return null
  return gapDe('unreadable', `${unreadParts(unread)} im Landesgesetzblatt. Den Text dazu konnte der Monitor nicht auslesen; was der Vergleich an dieser Stelle zeigt, kann deshalb falsch sein.`)
}
