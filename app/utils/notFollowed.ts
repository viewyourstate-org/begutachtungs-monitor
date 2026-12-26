/**
 * The refusal of an item the monitor does not follow (14.11.2026) — an
 * Ausschussbericht, an Entschließungsantrag, an Einspruch of the Bundesrat
 * whose law is not known, a Volksbegehren before GP XXII — on the page of a
 * Vorlage or Antrag, on the page of an Anliegen and on the error page.
 * Treaties have a page since the same day (step 5); Petitionen,
 * Bürgerinitiativen and Volksbegehren since 15.11.2026 (`anliegenPath`),
 * so the text names them among what is followed.
 *
 * The item exists at Parliament; the monitor has no page for it. Until this
 * day the page said „Vorlage nicht gefunden" and the error page „Die
 * angeforderte Seite existiert nicht", which denied an item Parliament
 * shows. The words are here, not in the templates, so a second language can
 * replace them.
 *
 * Since 24.12.2026 also the refusal of a Landtag's motion or a Land's draft
 * whose source is not read (`sourceClosedOf`): there the monitor cannot tell
 * whether the item exists, and claims neither.
 *
 * Pure module: no Nuxt auto-imports.
 */
import type { LandCode, SourceClosedData } from '#shared/types'
import { ANLIEGEN_SECTION_DE } from '#shared/utils/anliegen'
import { gapDe } from '#shared/utils/gaps'
import { BUND_ANLIEGEN_PATH, BUND_PATH } from '#shared/utils/levelPaths'
import { GP_RE } from '#shared/utils/gp'
import { LAND_CODES, LAND_LAW_DRAFTS_CLOSED, LAND_NAME, landDraftsClosedDe } from '#shared/utils/laender'
import { LAND_ANTRAG_DE, landRegisterClosedDe, landtageDe } from '#shared/utils/landAntraege'
import { isSafeLinkHref } from '#shared/utils/safeExternalUrl'

export const NOT_FOLLOWED_DE = {
  title: 'Kein Gegenstand, den der Monitor verfolgt',
  text: `Diesen Gegenstand führt das Parlament, der Monitor folgt ihm aber nicht auf einer eigenen Seite. Er folgt Regierungsvorlagen, Ausschussanträgen, Gesetzesanträgen aus dem Bundesrat, den Anträgen von Abgeordneten auf ein Bundesgesetz und Staatsverträgen, dazu Petitionen, Bürgerinitiativen und Volksbegehren im Nationalrat und Petitionen an den Bundesrat als ${ANLIEGEN_SECTION_DE}.`,
  link: 'Auf parlament.gv.at ansehen',
  /** Where a refused item is an Anliegen of a period the monitor does not follow: the section it follows them in. */
  anliegenLink: { label: `Alle ${ANLIEGEN_SECTION_DE}`, href: BUND_ANLIEGEN_PATH },
} as const

/**
 * The text for a Volksbegehren before the first period followed
 * (`anliegenFrom`): why there is no page, and from when there is one.
 */
export function notFollowedVolksbegehrenDe(firstGp: string): string {
  return `Dieses Volksbegehren führt das Parlament. Der Monitor folgt Volksbegehren ab der ${firstGp}. Gesetzgebungsperiode; die Einträge des Parlaments zu älteren sind zu lückenhaft für eine eigene Seite.`
}

/** What the API's refusal carries (`NotFollowedData` on the server). */
export interface NotFollowed {
  parliamentUrl: string | null
  followedAt: string | null
  /** The first period from which an Anliegen of this kind is followed; only on such a refusal. */
  anliegenFrom?: string
}

/* The page a refusal may lead to: a page of the monitor that follows the item, and every item of Parliament's is the Bund's. */
const FOLLOWED_PREFIX = `${BUND_PATH}/`

/* A refusal's data out of an error: the API's body (`{ data: … }` inside a fetch error's `data`) or a page error's own `data`. */
function refusalDataOf(err: unknown): Record<string, unknown> | null {
  const outer = (err as { data?: unknown } | null | undefined)?.data
  const body = (outer as { data?: unknown } | null | undefined)?.data ?? outer
  return body && typeof body === 'object' ? body as Record<string, unknown> : null
}

/**
 * The refusal of an item the monitor does not follow, or null where the
 * error is no such refusal. Links are held to the client's check.
 */
export function notFollowedOf(err: unknown): NotFollowed | null {
  const d = refusalDataOf(err)
  if (!d) return null
  const parliamentUrl = typeof d.parliamentUrl === 'string' && isSafeLinkHref(d.parliamentUrl) ? d.parliamentUrl : null
  const target = typeof d.followedAt === 'string' ? d.followedAt : null
  const followedAt = target && target.startsWith(FOLLOWED_PREFIX) && isSafeLinkHref(target)
    ? target
    : null
  if (!parliamentUrl && !followedAt) return null
  const anliegenFrom = typeof d.anliegenFrom === 'string' && GP_RE.test(d.anliegenFrom) ? d.anliegenFrom : null
  return anliegenFrom ? { parliamentUrl, followedAt, anliegenFrom } : { parliamentUrl, followedAt }
}

/** The words where a page's source is not read: the list's own sentence, and where the items stand. */
export const SOURCE_CLOSED_DE: Readonly<Record<SourceClosedData['closed'], { title: (land: LandCode) => string; text: (land: LandCode) => string; link: string; recordLink?: string }>> = {
  antraege: {
    title: () => 'Anträge aus diesem Landtag zeigt der Monitor nicht',
    text: (land) => gapDe('outOfScope', `${LAND_ANTRAG_DE.many} ${landtageDe([land])}. ${landRegisterClosedDe(1)} Die Anträge stehen im Register des Landtags.`),
    link: 'Zum Register des Landtags',
  },
  entwuerfe: {
    title: (land) => `${LAND_LAW_DRAFTS_CLOSED.includes(land) ? 'Gesetzesentwürfe' : 'Entwürfe'} aus ${LAND_NAME[land]} zeigt der Monitor nicht`,
    text: (land) => gapDe('outOfScope', `${landDraftsClosedDe(land)}. ${LAND_LAW_DRAFTS_CLOSED.includes(land)
      ? 'Auf der Website des Landes steht ein Entwurf nur einige Wochen, danach in der Landtagsevidenz, dem Register des Landtags.'
      : 'Die Entwürfe stehen auf der Website des Landes.'}`),
    link: 'Zur Liste des Landes',
    recordLink: 'Zu dieser Nummer in der Landtagsevidenz',
  },
}

/** That refusal's data out of an error, or null where it is none (`SourceClosedData`). */
export function sourceClosedOf(err: unknown): SourceClosedData | null {
  const d = refusalDataOf(err)
  const land = LAND_CODES.find((l) => l === d?.land)
  const closed = d?.closed
  const sourceUrl = d?.sourceUrl
  if (!land || (closed !== 'antraege' && closed !== 'entwuerfe') || typeof sourceUrl !== 'string' || !isSafeLinkHref(sourceUrl)) return null
  const recordUrl = typeof d?.recordUrl === 'string' && isSafeLinkHref(d.recordUrl) ? d.recordUrl : null
  return { closed, land, sourceUrl, ...(recordUrl ? { recordUrl } : {}) }
}
