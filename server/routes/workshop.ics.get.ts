/**
 * GET /workshop.ics — the next feedback workshop as one calendar event
 * (23.12.2026, `shared/utils/workshop.ts`); 404 while none is planned. Not
 * part of `/kalender.ics`: that subscription holds the Begutachtungsfristen,
 * one source each.
 */
import { upcomingWorkshop } from '#shared/utils/workshop'

export default defineEventHandler((event) => {
  const workshop = upcomingWorkshop()
  if (!workshop) throw createError({ statusCode: 404, statusMessage: 'Kein Workshop geplant' })
  return respondWithEtag(event, buildWorkshopIcs(useRuntimeConfig(event).public.siteUrl, workshop), 'text/calendar; charset=utf-8')
})
