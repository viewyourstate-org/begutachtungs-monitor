/**
 * The feedback workshop: its date, and what the site says about it when
 * (23.12.2026). One record for the banner on every page (`WorkshopBanner`),
 * the page `/workshop` and its calendar file (`/workshop.ics`), so nobody
 * has to touch the site between the deploy and the evening itself.
 *
 * FOR THE NEXT WORKSHOP change `WORKSHOP` and nothing else. The page's
 * address stays: `/workshop` always names the next one, or says that none is
 * planned. `/live`, the address of the workshop of 21.10.2026, answers 301
 * for good and is never reused (`nuxt.config.ts`).
 *
 * THE ROOM IS A LINK ON THE PAGE, NOT A REDIRECT. A redirect would connect
 * a reader's device to the video service because they opened a page of this
 * site, which `/datenschutz` says does not happen. It shows on the day only,
 * so nobody waits in an empty room weeks before.
 *
 * Pure module; every function takes the clock, so a test can set it.
 */
import { todayIso } from './format'

export interface Workshop {
  /** Start and end with Vienna's offset written out: „+01:00" in winter, „+02:00" in summer. */
  start: string
  end: string
  /** The first day (Vienna) the banner shows, asking to save the date. */
  announcedFrom: string
  /** The first day the banner asks to register. */
  registerFrom: string
  /** The video room; null while none is chosen. It has to be set before the day: without it the page still promises the link. */
  roomUrl: string | null
}

export const WORKSHOP: Workshop | null = {
  start: '2027-02-22T19:00:00+01:00',
  end: '2027-02-22T20:30:00+01:00',
  announcedFrom: '2027-01-07',
  registerFrom: '2027-02-08',
  roomUrl: null,
}

export const WORKSHOP_PATH = '/workshop'
export const WORKSHOP_ICS_PATH = '/workshop.ics'

/** Where the announcement stands: the banner's three wordings, or none. */
export type WorkshopStage = 'save' | 'register' | 'today'

/** The workshop still ahead or running, or null: none planned, or it is over. */
export function upcomingWorkshop(now: Date = new Date(), workshop: Workshop | null = WORKSHOP): Workshop | null {
  return workshop && now.getTime() < Date.parse(workshop.end) ? workshop : null
}

/** What the banner asks on this day; null before the first day and after the end. */
export function workshopStage(now: Date = new Date(), workshop: Workshop | null = WORKSHOP): WorkshopStage | null {
  const next = upcomingWorkshop(now, workshop)
  if (!next) return null
  const today = todayIso(now)
  if (today === dayOf(next.start)) return 'today'
  if (today >= next.registerFrom) return 'register'
  return today >= next.announcedFrom ? 'save' : null
}

/** The room's address on the day itself; null on every other day and while none is set. */
export function workshopRoom(now: Date = new Date(), workshop: Workshop | null = WORKSHOP): string | null {
  return workshopStage(now, workshop) === 'today' ? (workshop?.roomUrl ?? null) : null
}

/* `start` carries Vienna's offset, so its first characters are Vienna's day and time. */
const dayOf = (iso: string): string => iso.slice(0, 10)
const timeOf = (iso: string): string => iso.slice(11, 16)

/* Month and weekday written out: one date in a sentence, not a column of deadlines (`formatDateWeekdayDe`). */
const DAY_FORMAT = new Intl.DateTimeFormat('de-AT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Vienna' })

/** „Montag, 22. Februar", the day's number and its month held together. */
export const workshopDayDe = (workshop: Workshop): string => DAY_FORMAT.format(new Date(workshop.start)).replace('. ', '.\u00a0')

/** „19:00 Uhr", held together on a narrow screen. */
export const workshopTimeDe = (workshop: Workshop): string => `${timeOf(workshop.start)}\u00a0Uhr`

/** „19:00–20:30 Uhr": word joiners around the dash, or a phone breaks the line inside the span. */
export const workshopSpanDe = (workshop: Workshop): string => `${timeOf(workshop.start)}\u2060–\u2060${timeOf(workshop.end)}\u00a0Uhr`

export const WORKSHOP_NAME_DE = 'Feedback-Workshop'

/** The banner's sentence and its link, by stage. */
export function workshopBannerDe(stage: WorkshopStage, workshop: Workshop): { text: string; link: string } {
  if (stage === 'today') return { text: `Heute um ${workshopTimeDe(workshop)}: Online-${WORKSHOP_NAME_DE}`, link: 'Teilnehmen' }
  const when = `Online-${WORKSHOP_NAME_DE} am ${workshopDayDe(workshop)}, ${workshopTimeDe(workshop)}`
  return stage === 'register' ? { text: when, link: 'Jetzt anmelden' } : { text: `Save the date: ${when}`, link: 'Mehr dazu' }
}
