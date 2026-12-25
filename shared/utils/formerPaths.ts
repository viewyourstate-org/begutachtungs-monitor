/**
 * Where an address that has gone away leads today. The server answers 301
 * there (`server/middleware/addresses.ts`), and what keeps an old address as
 * data reads it by its successor: an entry of „Feedback zum Monitor" stores
 * the path it was written on (`isSitePage`, `pageNameDe`).
 *
 * ONE FUNCTION FOR EVERY MOVE, SO THAT NO ADDRESS NEEDS TWO STEPS. Until
 * 25.12.2026 each move was a redirect rule in `nuxt.config.ts`, and a later
 * one put another step behind it: `/weitere-entwuerfe/…` led to
 * `/entwuerfe/…`, which now leads on. A rule can only swap a prefix; the
 * new addresses turn the order around too (`pagePaths.ts`). A move is added
 * here, never undone (`docs/decisions/foundations.md`, „An address that goes
 * away keeps working, for good").
 *
 * EVERY CHANGING PART IS CHECKED, by the rule its page checks it by, and
 * written the way the page writes it: a period in capitals, a number without
 * leading zeros. So nothing a visitor made up reaches a `Location` header,
 * the target needs no second redirect to its own canonical form, and an
 * address that never named a page (`/entwuerfe/quatsch/1`) has no successor
 * and ends in the ordinary 404.
 *
 * Pure module.
 */
import { anliegenPath, anliegenRootOf } from './anliegen'
import { euActCelex, euActPath, euCitizensInitiativePath, euInitiativeId, euInitiativePath, euProposalPath } from './eu'
import { GP_RE, parseInr } from './gp'
import { landDraftPath, landLawPath } from './laender'
import { landAntragPath } from './landAntraege'
import {
  BUND_ANLIEGEN_PATH,
  BUND_DRAFTS_PATH,
  BUND_PATH,
  EU_ANLIEGEN_PATH,
  EU_COUNTRY_PATH,
  EU_PATH,
  EU_VORHABEN_PATH,
  LAENDER_PATH,
  WEGE_PATH,
  landListPath,
  landOfListSlug,
} from './levelPaths'
import { isGazetteNumber, isLandAntragId, isLandDraftNumber } from './pageNumbers'
import { anliegenPageKindOf, bundPageKindOf, bundPagePath, euPageKindOf, landPageKindOf, type BundPageKind } from './pagePaths'
import { draftPath, itemKindOfSegment, itemPath, risDraftPath } from './procedureRoot'
import { RIS_ID_RE } from './risConsultations'
import { VISION_CHANGES_PATH } from './visionAddress'
import { WORKSHOP_PATH } from './workshop'

/** The calendar file below a draft's page; it moves with the page. */
const FRIST_FILE = 'frist.ics'

const periodOf = (segment: string | undefined): string | null => {
  const gp = (segment ?? '').toUpperCase()
  return GP_RE.test(gp) ? gp : null
}
/** „0780" → „780": the EU's registers pad their numbers, the addresses do not. */
const unpadded = (segment: string | undefined): string => (segment ?? '').replace(/^0+(?=\d)/, '')
const isYear = (segment: string | undefined): segment is string => /^\d{4}$/.test(segment ?? '')

/** A draft's page, by what stood below `/entwuerfe`: a RIS id, a period and a number, or a Land and its number. */
function draftSuccessor(rest: readonly string[]): string | null {
  const [first, second] = rest
  if (rest.length === 1) return RIS_ID_RE.test(first!) ? risDraftPath(first!) : null
  if (rest.length !== 2) return null
  const land = landOfListSlug(first!.toLowerCase())
  if (land) return isLandDraftNumber(land, second!) ? landDraftPath(land, `${land}-${second}`) : null
  const gp = periodOf(first)
  const inr = parseInr(second!)
  return gp && inr !== null ? draftPath(gp, inr) : null
}

/**
 * What stood below `/entwuerfe` until 25.12.2026: the pages of the Bund's
 * drafts, Vorlagen and motions and of the Länder's drafts, motions and laws.
 */
function belowDrafts(rest: readonly string[]): string | null {
  if (rest.at(-1) === FRIST_FILE) {
    const page = draftSuccessor(rest.slice(0, -1))
    return page && `${page}/${FRIST_FILE}`
  }
  const draft = draftSuccessor(rest)
  if (draft) return draft
  const [first, word, third, fourth] = rest
  const kind = word?.toLowerCase()
  const land = landOfListSlug((first ?? '').toLowerCase())
  if (land) {
    if (rest.length === 3 && kind === 'antrag') return isLandAntragId(land, third!) ? landAntragPath(land, third!) : null
    if (rest.length === 4 && kind === 'lgbl') return isGazetteNumber(third!, fourth!) ? landLawPath(land, { year: Number(third), number: Number(fourth) }) : null
    return null
  }
  if (rest.length !== 3) return null
  const gp = periodOf(first)
  const itemKind = itemKindOfSegment(kind!)
  const inr = parseInr(third!)
  return gp && itemKind && inr !== null ? itemPath(gp, itemKind, inr) : null
}

/** What stood below `/eu-recht`, which is itself still a page („EU-Recht in Österreich"). */
function belowEuRecht(rest: readonly string[]): string | null {
  const [first, second, third] = rest
  const kind = first!.toLowerCase()
  // The EU's „Wege der Gesetzgebung" stood at `/eu-recht/wege` from 16.11.2026; since 10.12.2026 one page
  // holds the EU's, the Bund's and the Länder's ways in the header's order.
  if (rest.length === 1) return kind === 'wege' ? WEGE_PATH : null
  if (rest.length === 2) {
    const id = kind === 'initiative' ? euInitiativeId(unpadded(second)) : null
    return id === null ? null : euInitiativePath(id)
  }
  if (rest.length !== 3 || !isYear(second)) return null
  const number = unpadded(third)
  if (kind === 'vorschlag') return euProposalPath(Number(second), Number(number))
  if (kind === 'buergerinitiative') return euCitizensInitiativePath(Number(second), Number(number))
  const celex = euActCelex(kind, second, number)
  return celex && euActPath(celex)
}

/** The former addresses by their first part; `rest` is what stood below it. */
const FORMER: Readonly<Record<string, (rest: readonly string[]) => string | null>> = {
  // The header turned from kinds to levels on 10.12.2026 (EU · Bund · Länder), and two lists it named
  // moved with it. `/entwuerfe` held the Bund's and the Länder's drafts behind source chips; its successor
  // is the Bund's list, which sends an old link that still carries `?quellen=` on to the level it names.
  // The single pages below it followed on 25.12.2026.
  entwuerfe: (rest) => (rest.length ? belowDrafts(rest) : BUND_DRAFTS_PATH),
  // The drafts' list was `/begutachtungen` before it was `/entwuerfe`.
  begutachtungen: (rest) => (rest.length ? belowDrafts(rest) : BUND_DRAFTS_PATH),
  // The Begutachtungen without a Gegenstand had their own list for a few hours on 17.09.2026 and their own
  // detail path until 18.09.2026. They are still their own kind of object with their own page anatomy; that
  // difference belongs in the page, not in an address that calls two thirds of the corpus „weitere". The
  // bare address lands on the list's filter, everything beneath it on its page.
  'weitere-entwuerfe': (rest) => (rest.length ? belowDrafts(rest) : `${BUND_DRAFTS_PATH}?norm=verordnung`),
  // The Anliegen an das Parlament: the list moved on 10.12.2026, its items on 25.12.2026.
  anliegen: (rest) => {
    if (!rest.length) return BUND_ANLIEGEN_PATH
    const [gp, kind, nr] = rest
    const root = rest.length === 3 ? anliegenRootOf(gp!.toUpperCase(), kind!.toLowerCase(), nr!) : null
    return root && anliegenPath(root)
  },
  bundesrecht: ([year, number, ...more]) =>
    (year && number && !more.length && isGazetteNumber(year, number) ? bundPagePath('gesetz', year, number) : null),
  // The Commission's windows and the Citizens' Initiatives it listed moved to `/eu/vorhaben` and
  // `/eu/anliegen` on 10.12.2026; the page sends an old link with one of their fragments on, since a
  // fragment never reaches the server.
  'eu-recht': (rest) => (rest.length ? belowEuRecht(rest) : null),
  // „So funktioniert's" was dissolved on 14.11.2026: its method notes open under the sections they
  // describe, its definitions at the tags, and what was left of it is the overview of the paths. The
  // address stood in the header, the sitemap and the README. The old anchors (#vergleich, #lesefassung …)
  // have no target any more.
  'so-funktionierts': (rest) => (rest.length ? null : WEGE_PATH),
  // „Datenlage der Quellen" said per source what it publishes and what the monitor reads of it. Since
  // 23.12.2026 the vision holds the first half, for the Bund and the nine Länder (its third part), and
  // the second is no page. `?quelle=tirol` comes along and chooses the same Land's checklist there
  // (`VISION_SOURCE_PARAM`); `#tirol` is its anchor.
  datenlage: (rest) => (rest.length ? null : VISION_CHANGES_PATH),
  // The address behind one Demokratiewoche event (21.10.2026), which redirected into its video room. The
  // event is over; the listing that links it is not ours to change. It led to the start page until
  // 23.12.2026, when its successor came: the page of the next workshop.
  live: (rest) => (rest.length ? null : WORKSHOP_PATH),
}

/** The Bund's list with the filter that holds exactly this kind; without one where no filter does. */
const BUND_LIST_QUERY: Readonly<Partial<Record<BundPageKind, string>>> = {
  initiativantrag: 'wer=klubs',
  ausschussantrag: 'wer=ausschuesse',
  staatsvertrag: 'norm=staatsvertrag',
  gesetz: 'station=bgbl&norm=gesetz',
  petition: 'art=petition',
  buergerinitiative: 'art=buergerinitiative',
  volksbegehren: 'art=volksbegehren',
  'petition-bundesrat': 'art=petition-bundesrat',
}

/**
 * What is left of a present address when its end is cut off (25.12.2026):
 * `/bund/petitionen`, `/laender/salzburg/gesetze/2026`. No page stands
 * there, since the lists have addresses of their own, so it leads to the list
 * that holds the kind, with the list's own filter where one names exactly
 * it, and to the period where the address still carries one. The drafts are
 * the exception: `/bund/entwuerfe` is their list, and `/bund/entwuerfe/XXVIII`
 * is a 404, as `/entwuerfe/XXVIII` was.
 *
 * NOT A SUCCESSOR: the address has not gone away, it never was one, and a
 * list of its own may take it one day. So the server leads there with a 302,
 * which no browser keeps, and `isSitePage` does not take it for a page.
 */
export function listOfShortenedPath(path: string): string | null {
  const [level, second, third, fourth, ...more] = partsOf(path)?.map((part) => part.toLowerCase()) ?? []
  const base = `/${level}`
  if (!second || more.length) return null
  if (base === LAENDER_PATH) {
    const land = landOfListSlug(second)
    if (!land || !third) return null
    const kind = landPageKindOf(third)
    return kind && (!fourth || (kind === 'gesetz' && isYear(fourth))) ? landListPath(land) : null
  }
  if (fourth) return null
  if (base === EU_PATH) {
    const kind = euPageKindOf(second)
    if (!kind || (third && (kind === 'initiative' || !isYear(third)))) return null
    return kind === 'buergerinitiative' ? EU_ANLIEGEN_PATH : kind === 'vorschlag' || kind === 'initiative' ? EU_VORHABEN_PATH : EU_COUNTRY_PATH
  }
  if (base !== BUND_PATH) return null
  const kind = bundPageKindOf(second)
  if (!kind || kind === 'entwurf') return null
  // A Petition an den Bundesrat has no period, so what follows is its number; a law's year is no period either.
  const gp = third && kind !== 'petition-bundesrat' && kind !== 'gesetz' ? periodOf(third) : null
  if (third && !gp && !(kind === 'gesetz' && isYear(third))) return null
  const query = [BUND_LIST_QUERY[kind], gp ? `gp=${gp}` : null].filter(Boolean).join('&')
  return `${anliegenPageKindOf(second) ? BUND_ANLIEGEN_PATH : BUND_DRAFTS_PATH}${query ? `?${query}` : ''}`
}

/** A path's parts, decoded, one slash at the end ignored; null for what no address of the site looks like. */
function partsOf(path: string): string[] | null {
  if (!path.startsWith('/')) return null
  try {
    const parts = path.slice(1).replace(/\/$/, '').split('/').map(decodeURIComponent)
    return parts.every((part) => part.length > 0) ? parts : null
  } catch {
    return null
  }
}

/**
 * The present address of one that has gone away, or null: for every present
 * address, and for one that never was any. `path` without query and
 * fragment, percent-encoded or not; the result can carry a query of its own
 * (`/weitere-entwuerfe` → `/bund/entwuerfe?norm=verordnung`), to which the
 * caller adds the request's (`withRequestQuery`).
 */
export function successorPath(path: string): string | null {
  const parts = partsOf(path)
  if (!parts) return null
  const [first, ...rest] = parts
  const word = first!.toLowerCase()
  return Object.hasOwn(FORMER, word) ? FORMER[word]!(rest) : null
}
