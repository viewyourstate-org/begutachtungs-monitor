/**
 * The answers of `/api/bundesgesetze`, `/api/antraege` and
 * `/api/staatsvertraege` to a query as the request carries it (22.12.2026):
 * each the period `?gp=aktuell|vorperiode|<code>` names, held to the
 * plausible ones (400, 404), and the service's answer for it. For the
 * handlers and the filtered feed (`answers.ts`) alike.
 */
import type { AntraegeResponse, FederalLawsOfPeriod, StaatsvertraegeResponse } from '#shared/types'
import { gpFromParam, gpWordOf, requirePlausibleGp } from '../http/params'
import { getAntraege } from '../parliament/antraegeService'
import { getCurrentGp } from '../parliament/drafts'
import { getStaatsvertraege } from '../parliament/staatsvertraegeService'
import { getFederalLaws } from '../ris/skippedLawsService'

/** The period a `?gp=aktuell|vorperiode|<code>` query names, held to the plausible ones (404). */
async function periodOf(query: Record<string, unknown>): Promise<string> {
  const currentGp = await getCurrentGp()
  return requirePlausibleGp(gpFromParam(gpWordOf(query), currentGp), currentGp)
}

/** `/api/bundesgesetze?gp=`: the period's federal laws no draft's row holds. */
export async function bundLawsAnswer(query: Record<string, unknown>): Promise<FederalLawsOfPeriod> {
  return getFederalLaws(await periodOf(query))
}

/** `/api/antraege?gp=`: the period's Initiativanträge. */
export async function antraegeAnswer(query: Record<string, unknown>): Promise<AntraegeResponse> {
  return getAntraege(await periodOf(query))
}

/** `/api/staatsvertraege?gp=`: the period's treaties. */
export async function treatiesAnswer(query: Record<string, unknown>): Promise<StaatsvertraegeResponse> {
  return getStaatsvertraege(await periodOf(query))
}
