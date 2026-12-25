/**
 * The next workshop as an iCalendar file with one event
 * (`server/routes/workshop.ics.get.ts`). The place is this site's page, not
 * the video room: the page carries the room's link, and stays right if the
 * room changes after the file was saved.
 */
import { SITE_NAME } from '#shared/utils/siteName'
import { WORKSHOP_NAME_DE, WORKSHOP_PATH, type Workshop } from '#shared/utils/workshop'
import { FEED_UID_DOMAIN, escapeIcsText, foldIcsLine } from './feeds'

/** „2027-02-22T19:00:00+01:00" → „20270222T180000Z": UTC, so the file needs no time zone of its own. */
const icsUtc = (iso: string): string => new Date(iso).toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/[-:]/g, '')

export function buildWorkshopIcs(siteUrl: string, workshop: Workshop): string {
  const page = `${siteUrl}${WORKSHOP_PATH}`
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${SITE_NAME}//Workshop//DE`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    // One UID per day of a workshop, and no clock in the file: the same event gives the same bytes.
    `UID:workshop-${workshop.start.slice(0, 10)}@${FEED_UID_DOMAIN}`,
    `DTSTAMP:${icsUtc(workshop.start)}`,
    `DTSTART:${icsUtc(workshop.start)}`,
    `DTEND:${icsUtc(workshop.end)}`,
    `SUMMARY:${escapeIcsText(`${WORKSHOP_NAME_DE} zum Gesetzgebungsmonitor`)}`,
    `LOCATION:${escapeIcsText(page)}`,
    `DESCRIPTION:${escapeIcsText(`Online, ohne Anmeldung. Der Link zum Videoraum steht auf ${page}`)}`,
    `URL:${page}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return `${lines.flatMap(foldIcsLine).join('\r\n')}\r\n`
}
