/**
 * The page of a Regierungsvorlage or Antrag that came to the Nationalrat
 * without a Begutachtung: its record, the
 * procedure read off it, and whether the evidence carries „ohne
 * Begutachtung".
 *
 * Deliberately uncached, like `getDraftDetail`: composition over leaf caches.
 */
import type { MotionRoute, NotFollowedData, ProcedureItemKind, ProcedureRoot, VorlageDetail } from '#shared/types'
import { draftCarriedBy, draftsCarriedBy, motionItemPagePath, soleCarriedDraft } from '#shared/utils/motionPath'
import { ANTRAG_PATHS } from '#shared/utils/antragPathTable'
import { budgetExemptReason } from '#shared/utils/budgetExempt'
import { draftPath, itemPath, lawItemKindOf, parliamentItemUrl, rootCitation, vorlagePath } from '#shared/utils/procedureRoot'
import { withinBudget } from '../http/budget'
import { getFederalLaws } from '../ris/skippedLawsService'
import { enactmentOfItem } from './draftDetail'
import { getCurrentGp, getDraftsForGp, getGegenstand } from './drafts'
import { findPrecedingDraft } from './precedingDraft'
import { ROUTES_BUDGET_MS, routePathsWithin, type RoutePaths } from './routePathsService'
import { draftMotionOf } from '../diff/draftMotion'
import { assembleVorlageDetail, draftOfPreconst, pageKindOf, relatedItemsOf, relatedWithPages, type VorlageContent } from './vorlageDetailAssembly'
import { EBR_DOKTYP, findBundesratObjection, lawOfEbr, type EbrContent } from './detailJson'
import { VOLKSBEGEHREN_FIRST_GP, anliegenPath } from '#shared/utils/anliegen'
import { volksbegehrenOfVorlage } from './anliegen'

export type VorlageRoot = ProcedureRoot & { ityp: 'I' | 'A' }

/**
 * How long the page waits for the evidence behind „ohne Begutachtung". The
 * period's list of such laws is prewarmed, so warm it costs a lookup; cold it
 * is a minute. Past the budget the page renders without the fact —
 * it is a claim, and an unanswered check claims nothing — and the fetch keeps
 * filling the cache for the next reader.
 */
const EVIDENCE_BUDGET_MS = 2_000

/**
 * The item's record — 404 where it is not a Vorlage, a law's Antrag, a
 * committee's motion or a motion of the Bundesrat (`pageKindOf`).
 *
 * THE REFUSAL SAYS WHAT IS TRUE (14.11.2026). The item exists at
 * Parliament — its record was just read —, the monitor merely does not
 * follow it: an Ausschussbericht, an Entschließungsantrag, a treaty, an
 * Einspruch of the Bundesrat. It
 * said „Keine Regierungsvorlage" and the page „Vorlage nicht gefunden",
 * which denied an item Parliament shows. A Gegenstand Parliament does not
 * have stays the upstream 404 („Gegenstand nicht gefunden").
 *
 * An Einspruch (type EBR) is followed — as an event on its law's page — so
 * its address leads there (`followedAt`), where the law is known. A
 * Volksbegehren (type VOLKBG) is an Anliegen an den Bund since
 * 15.11.2026 and its address leads to that page (`volksbegehrenOfVorlage`);
 * one before GP XXII is refused, with the period from which they are
 * followed (`anliegenFrom`).
 */
export async function requireVorlageItem(root: VorlageRoot): Promise<VorlageContent> {
  const detail = await getGegenstand(root.gp, root.ityp, root.inr)
  const content = (detail.content ?? {}) as VorlageContent
  if (!pageKindOf(root.ityp, content.doktyp)) {
    const volksbegehren = volksbegehrenOfVorlage(root.gp, root.ityp, root.inr, content.doktyp)
    const data: NotFollowedData = {
      parliamentUrl: parliamentItemUrl(root),
      followedAt: volksbegehren
        ? (volksbegehren.followed ? anliegenPath(volksbegehren.root) : null)
        : root.ityp === 'I' && (content.doktyp ?? '').trim() === EBR_DOKTYP
          ? await lawPathOfEbr(root, content as EbrContent)
          : null,
      ...(volksbegehren && !volksbegehren.followed ? { anliegenFrom: VOLKSBEGEHREN_FIRST_GP } : {}),
    }
    throw createError({ statusCode: 404, statusMessage: 'Kein Gegenstand, den der Monitor verfolgt', data })
  }
  return content
}

/**
 * The page of the law an Einspruch objects to, or null. The law from the
 * EBR's own „Bezug zu" (`lawOfEbr`); where the law's Verlauf names an
 * Einspruch, it must be this one — two witnesses that disagree send nowhere.
 * A Vorlage whose record names its Ministerialentwurf has its story on the
 * draft's page, so the address goes there in one step. A law whose record
 * does not answer still gets its own page, which redirects further itself.
 */
async function lawPathOfEbr(root: VorlageRoot, content: EbrContent): Promise<string | null> {
  const law = lawOfEbr(content.reference)
  if (!law) return null
  let lawContent: VorlageContent | null
  try {
    lawContent = ((await getGegenstand(law.gp, law.ityp, law.inr)).content ?? null) as VorlageContent | null
  } catch {
    return vorlagePath(law.gp, law.ityp, law.inr)
  }
  // A law the monitor does not follow itself (a treaty) has no page to lead
  // to. A committee's motion (1247 d.B. XXII behind 1284 d.B.) and a motion
  // of the Bundesrat have one since 14.11.2026.
  const lawKind = pageKindOf(law.ityp, lawContent?.doktyp)
  if (!lawKind) return null
  const back = findBundesratObjection(lawContent?.phase)?.ebr
  if (back && (back.gp !== root.gp || back.inr !== root.inr)) return null
  const draft = lawKind === 'regierungsvorlage' ? draftOfPreconst(lawContent?.preconst) : null
  if (draft) return draftPath(draft.gp, draft.inr)
  return lawKind === 'initiativantrag' ? motionItemPagePath(law.gp, law.inr) : itemPath(law.gp, lawKind, law.inr)
}

/**
 * Whether „ohne Begutachtung" may be said — true only on evidence.
 *
 * A promulgated law — from a Vorlage, an Antrag, a committee's motion or a
 * motion of the Bundesrat: it is a row of the period's list of laws without
 * a Begutachtung, which ran every check there is. A Vorlage not yet
 * promulgated: the second round's check (`openVorlagen.ts`) — no draft
 * in its record, not a budget law, and no draft of the period plausibly
 * behind it by title. Any other kind not yet promulgated: no check exists,
 * so no fact. Every failure, every late answer: false.
 */
async function evidenceOfNoBegutachtung(
  root: VorlageRoot,
  kind: ProcedureItemKind,
  content: VorlageContent,
  promulgated: boolean,
): Promise<boolean> {
  const lawKind = lawItemKindOf(kind)
  if (!lawKind) return false
  if (promulgated) {
    const laws = await withinBudget(getFederalLaws(root.gp), EVIDENCE_BUDGET_MS)
    if (!laws?.available) return false
    return laws.withoutDraft.some((l) => l.item.kind === lawKind && l.item.gp === root.gp && l.item.inr === root.inr)
  }
  // A committee's motion not yet promulgated: its check (`skippedLaws`,
  // decision 2 of 14.11.2026) runs on laws only, so no fact — the page says
  // „nicht feststellbar". The Vorlagen' title check below would otherwise
  // run on it as if it were a Regierungsvorlage. An Antrag: no check at all.
  if (kind !== 'regierungsvorlage') return false
  const title = (content.title ?? '').trim()
  if (budgetExemptReason(root.gp, [{ ityp: 'I', inr: root.inr }], [title]) !== null) return false
  const drafts = await withinBudget(getDraftsForGp(root.gp), EVIDENCE_BUDGET_MS)
  if (!drafts) return false
  return findPrecedingDraft({ title, date: content.einlangen ?? null }, drafts.items) === null
}

export async function getVorlageDetail(root: VorlageRoot): Promise<VorlageDetail> {
  const [content, currentGp] = await Promise.all([requireVorlageItem(root), getCurrentGp()])
  // Not null: `requireVorlageItem` refused every item without a kind.
  const itemKind = pageKindOf(root.ityp, content.doktyp)!
  const enactment = await enactmentOfItem(
    root,
    { label: rootCitation(root), url: parliamentItemUrl(root), date: content.einlangen ? content.einlangen.slice(0, 10) : null },
    [],
    currentGp,
  )
  // A Vorlage that names its draft redirects there; the check would be moot.
  const named = itemKind === 'regierungsvorlage' && (content.preconst ?? []).some((p) => p?.ityp === 'ME')
  // The motion routes of the page's period, beside the other reads.
  const motionRoute: MotionRoute | null = itemKind === 'initiativantrag' || itemKind === 'ausschussantrag' ? itemKind : null
  const routesP = motionRoute ? routePathsWithin(root.gp, ROUTES_BUDGET_MS) : Promise.resolve(null)
  const [evidence, relatedItems, routes, soleDraft] = await Promise.all([
    named ? false : evidenceOfNoBegutachtung(root, itemKind, content, Boolean(enactment.bgblNumber)),
    // Only a committee's motion links what it relates to (its parent); the
    // other kinds name nothing on the page yet, so no record is read. A
    // parent of another period is read off that period's measured table.
    itemKind === 'ausschussantrag'
      ? routesP.then((own) => relatedWithPages(content, getGegenstand, (gp, inr) =>
          draftCarriedBy(gp === root.gp && own ? own.paths : (ANTRAG_PATHS[gp] ?? {}), gp, 'initiativantrag', inr)))
      : Promise.resolve(relatedItemsOf(content.reference)),
    routesP,
    // An Antrag that is one draft leads to its page; asked once the routes are there, beside the rest.
    routesP.then((r) => (r && motionRoute ? soleDraftPageOf(root, motionRoute, r) : null)),
  ])
  /* The drafts whose text this motion carries (04.12.2026; several since
   * 05.12.2026): the motion routes, read on the server, so the page says
   * what each draft's page says. */
  const carriedDrafts = routes && motionRoute ? draftsCarriedBy(routes.paths, root.gp, motionRoute, root.inr) : []
  // A parent this page names as consulted outranks the list: the station
  // says so, and „ohne Begutachtung" beside it would contradict it — the
  // list's own rule (`related-consulted`), read off the parent's record here.
  const withoutBegutachtung = evidence && !relatedItems.some((r) => r.consultedDraft)
  /* The budget procedure by the classification's own rule (10.12.2026), so
   * the page says what the list's row says: the item's number in the
   * curated table, or its title. */
  const ityp = itemKind === 'initiativantrag' ? 'A' as const : 'I' as const
  const budgetProcedure = lawItemKindOf(itemKind) !== null &&
    budgetExemptReason(root.gp, [{ ityp, inr: root.inr }], [(content.title ?? '').trim()]) !== null
  return assembleVorlageDetail({ root, itemKind, content, enactment, currentGp, withoutBegutachtung, budgetProcedure, relatedItems, carriedDrafts, soleDraft })
}

/**
 * The draft an Initiativantrag leads to (22.12.2026, docs/decisions/routes.md
 * „One law's path, one page"), or null. The motion's half is
 * `soleCarriedDraft` over the period's routes; the draft's half is the
 * draft's page's own condition — the Frist over, no Regierungsvorlage in its
 * stage record, this motion carrying it whole —, asked through the
 * comparison's reading of it (`draftMotionOf`), so the page this leads to
 * is one that follows the motion. Whatever cannot be read leads nowhere:
 * the motion's page stays, as it was until then.
 *
 * `measured` where the committed table names the same single draft, so the
 * redirect may be a 301; `live` where only the running period's live match
 * does (`draftPathMatch`).
 */
async function soleDraftPageOf(
  root: VorlageRoot,
  route: MotionRoute,
  routes: RoutePaths,
): Promise<{ gp: string; inr: number; match: 'measured' | 'live' } | null> {
  const sole = soleCarriedDraft(routes.paths, root.gp, route, root.inr)
  if (!sole) return null
  try {
    const followed = await draftMotionOf(sole.gp, sole.inr, routes)
    if (!followed || followed.kind !== route || followed.inr !== root.inr) return null
  } catch {
    return null
  }
  const measured = soleCarriedDraft(ANTRAG_PATHS[root.gp] ?? {}, root.gp, route, root.inr)?.inr === sole.inr
  return { gp: sole.gp, inr: sole.inr, match: measured ? 'measured' : 'live' }
}
