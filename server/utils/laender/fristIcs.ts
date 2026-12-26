/**
 * The handler behind `/laender/<land>/entwuerfe/<number>/frist.ics`
 * (22.10.2026): a Land's draft as a single-event iCalendar file, „Frist in
 * den Kalender" on its page.
 *
 * Through the shared ICS builder (`buildIcsCalendar`), so the UID is the one
 * the Länder carry in `/kalender.ics` too and importing both never
 * duplicates the event.
 */
import type { H3Event } from 'h3'
import { landOfListSlug } from '#shared/utils/levelPaths'
import { isLandDraftNumber } from '#shared/utils/pageNumbers'
import { refuseUnreadDraft } from './landRoute'
import { readLandDraft } from './sources'
import { buildIcsCalendar } from '../feeds'
import { respondWithEtag } from '../http/respond'

export async function landFristIcs(event: H3Event) {
  // A page route, so an address that names no draft is a 404 and not a 400 (`http/params.ts`).
  const land = landOfListSlug((getRouterParam(event, 'land') ?? '').toLowerCase())
  const number = getRouterParam(event, 'id') ?? ''
  if (!land || !isLandDraftNumber(land, number)) throw createError({ statusCode: 404, statusMessage: 'Entwurf nicht gefunden' })
  refuseUnreadDraft(land, number)
  const detail = await readLandDraft(land, number)
  if (!detail) throw createError({ statusCode: 404, statusMessage: 'Entwurf nicht gefunden' })
  if (!detail.draft.deadline) throw createError({ statusCode: 404, statusMessage: 'Dieser Entwurf hat keine Frist' })
  const siteUrl = useRuntimeConfig(event).public.siteUrl
  return respondWithEtag(event, buildIcsCalendar(siteUrl, [], [], [detail.draft]), 'text/calendar; charset=utf-8')
}
