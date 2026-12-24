/**
 * The feedback workshop: its date, and what the site says about it when
 * (23.12.2026). One record for the banner on every page (`WorkshopBanner`),
 * the page `/workshop` and its calendar file (`/workshop.ics`), so nobody
 * has to touch the site between the deploy and the evening itself.
 *
 * FOR THE NEXT WORKSHOP change `WORKSHOP` and nothing else. The page's
 * address stays: `/workshop` always names the next one, or says that none is
 * planned. `/live`, the address of the workshop of 21.10.2026, leads here
 * for good (`nuxt.config.ts`). Another provider of the room is named on
 * `/datenschutz#workshops` too.
 *
 * NO REGISTRATION (maintainer, 23.12.2026): people just come. How many is
 * no figure the evening depends on, and a mail would be a step for them and
 * personal data for us.
 *
 * THE ROOM IS A LINK ON THE PAGE, NOT A REDIRECT. A redirect would connect
 * a reader's device to the video service because they opened a page of this
 * site, which `/datenschutz` says does not happen. It shows from the first
 * day, so it has to be a reserved room whose moderation hangs on a link of
 * its own: in an ordinary Jitsi room the first to enter moderates.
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
  /** The link for those who take part, never the one that moderates; and who runs the room, whose terms apply there. */
  room: { url: string; provider: string; privacyUrl: string }
}

export const WORKSHOP: Workshop | null = {
  start: '2027-02-22T19:00:00+01:00',
  end: '2027-02-22T20:30:00+01:00',
  announcedFrom: '2027-01-07',
  // Reserved until 23.03.2027. Taking part means speaking and showing a screen, so it is the speakers' link, not the viewers'.
  room: {
    url: 'https://meet.ffmuc.net/reserve/s/WEHzu68l_mAIC25yVT0iMg',
    provider: 'Freifunk München',
    privacyUrl: 'https://ffmuc.net/privacy/',
  },
}

export const WORKSHOP_PATH = '/workshop'
export const WORKSHOP_ICS_PATH = '/workshop.ics'

/** Where the announcement stands: the banner's two wordings, or none. */
export type WorkshopStage = 'save' | 'today'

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
  return today >= next.announcedFrom ? 'save' : null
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

/**
 * The banner's sentence and its link, by stage; `leadEn` stands before the
 * sentence and is marked as English. „zum Monitor", because the line also
 * stands on the page of a draft, where „Feedback" alone would read as
 * feedback on that draft.
 */
export function workshopBannerDe(stage: WorkshopStage, workshop: Workshop): { leadEn: string | null; text: string; link: string } {
  const what = `Online-${WORKSHOP_NAME_DE} zum Monitor`
  if (stage === 'today') return { leadEn: null, text: `Heute um ${workshopTimeDe(workshop)}: ${what}`, link: 'Teilnehmen' }
  return { leadEn: 'Save the date:', text: `${what} am ${workshopDayDe(workshop)}, ${workshopTimeDe(workshop)}`, link: 'Mehr dazu' }
}
