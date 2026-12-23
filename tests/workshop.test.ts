import { describe, expect, it } from 'vitest'
import { buildWorkshopIcs } from '../server/utils/workshopIcs'
import { WORKSHOP, upcomingWorkshop, workshopBannerDe, workshopRoom, workshopSpanDe, workshopStage, type Workshop } from '../shared/utils/workshop'

/** A fixed workshop, so the tests outlive the one on the site. */
const W: Workshop = {
  start: '2027-02-22T19:00:00+01:00',
  end: '2027-02-22T20:30:00+01:00',
  announcedFrom: '2027-01-07',
  registerFrom: '2027-02-08',
  roomUrl: 'https://video.example/raum',
}
const at = (iso: string) => new Date(iso)

describe('workshopStage', () => {
  it.each([
    ['2027-01-06T23:59:00+01:00', null],
    ['2027-01-07T00:00:00+01:00', 'save'],
    ['2027-02-07T23:59:00+01:00', 'save'],
    ['2027-02-08T00:00:00+01:00', 'register'],
    ['2027-02-21T23:59:00+01:00', 'register'],
    ['2027-02-22T00:00:00+01:00', 'today'],
    ['2027-02-22T20:29:00+01:00', 'today'],
    ['2027-02-22T20:30:00+01:00', null],
    ['2027-03-01T12:00:00+01:00', null],
  ])('at %s the banner is %s', (iso, stage) => {
    expect(workshopStage(at(iso), W)).toBe(stage)
  })

  it('says nothing where no workshop is planned', () => {
    expect(workshopStage(at('2027-02-10T12:00:00+01:00'), null)).toBeNull()
    expect(upcomingWorkshop(at('2027-02-10T12:00:00+01:00'), null)).toBeNull()
  })
})

describe('workshopRoom', () => {
  it('names the room on the day only', () => {
    expect(workshopRoom(at('2027-02-21T19:00:00+01:00'), W)).toBeNull()
    expect(workshopRoom(at('2027-02-22T09:00:00+01:00'), W)).toBe('https://video.example/raum')
    expect(workshopRoom(at('2027-02-22T21:00:00+01:00'), W)).toBeNull()
  })

  it('names none on the day while none is set', () => {
    expect(workshopRoom(at('2027-02-22T09:00:00+01:00'), { ...W, roomUrl: null })).toBeNull()
  })
})

describe('the words', () => {
  it('gives each stage its sentence and its link', () => {
    expect(workshopBannerDe('save', W)).toEqual({ text: 'Save the date: Online-Feedback-Workshop am Montag, 22.\u00a0Februar, 19:00\u00a0Uhr', link: 'Mehr dazu' })
    expect(workshopBannerDe('register', W)).toEqual({ text: 'Online-Feedback-Workshop am Montag, 22.\u00a0Februar, 19:00\u00a0Uhr', link: 'Jetzt anmelden' })
    expect(workshopBannerDe('today', W)).toEqual({ text: 'Heute um 19:00\u00a0Uhr: Online-Feedback-Workshop', link: 'Teilnehmen' })
    expect(workshopSpanDe(W)).toBe('19:00\u2060–\u206020:30\u00a0Uhr')
  })
})

describe('the workshop on the site', () => {
  it('has its days in order, and starts and ends at the hour its offset says in Vienna', () => {
    if (!WORKSHOP) return
    const { start, end, announcedFrom, registerFrom } = WORKSHOP
    const day = start.slice(0, 10)
    expect(announcedFrom < registerFrom && registerFrom < day).toBe(true)
    expect(Date.parse(start)).toBeLessThan(Date.parse(end))
    expect(end.slice(0, 10)).toBe(day)
    const vienna = new Intl.DateTimeFormat('de-AT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Vienna' })
    for (const iso of [start, end]) expect(vienna.format(new Date(iso))).toBe(iso.slice(11, 16))
  })
})

describe('buildWorkshopIcs', () => {
  const ics = buildWorkshopIcs('https://monitor.example', W)

  it('gives the hours in UTC and the page as the place', () => {
    expect(ics).toContain('DTSTART:20270222T180000Z\r\n')
    expect(ics).toContain('DTEND:20270222T193000Z\r\n')
    expect(ics).toContain('UID:workshop-2027-02-22@begutachtungs-monitor.at\r\n')
    expect(ics).toContain('LOCATION:https://monitor.example/workshop\r\n')
  })

  it('never names the room', () => {
    expect(ics).not.toContain('video.example')
  })
})
