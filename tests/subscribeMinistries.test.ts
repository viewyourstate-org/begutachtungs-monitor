import { describe, expect, it } from 'vitest'
import { subscribeMinistries, subscribeWindowStart } from '../shared/utils/subscribeMinistries'

const me = (ministryCode: string, ministryName: string, arrivedAt: string | null, coMinistries: { code: string; name: string }[] = []) =>
  ({ ministryCode, ministryName, arrivedAt, coMinistries })
const ris = (ministryCode: string, ministryName: string, startedAt: string | null) => ({ ministryCode, ministryName, startedAt })

describe('subscribeWindowStart', () => {
  it('reaches back twelve months, the 29 February to the 28th', () => {
    expect(subscribeWindowStart('2026-12-11')).toBe('2025-12-11')
    expect(subscribeWindowStart('2028-02-29')).toBe('2027-02-28')
  })
})

describe('subscribeMinistries', () => {
  it('names the ministries of the last twelve months from both halves, lead and co-sender, by name', () => {
    const got = subscribeMinistries(
      [
        me('BMJ', 'Bundesministerium für Justiz', '2026-11-24', [{ code: 'BMI', name: 'Bundesministerium für Inneres' }]),
        // Before March 2025: a ministry of the government before, out of the window.
        me('BMK', 'Bundesministerium für Klimaschutz', '2025-01-10'),
        me('BMJ', 'Bundesministerium für Justiz', '2026-01-02'),
      ],
      [
        ris('BMF', 'Bundesministerium für Finanzen', '2026-12-03'),
        ris('BMLV', 'Bundesministerium für Landesverteidigung', null),
      ],
      '2026-12-11',
    )
    expect(got).toEqual([
      { code: 'BMF', name: 'Bundesministerium für Finanzen' },
      { code: 'BMI', name: 'Bundesministerium für Inneres' },
      { code: 'BMJ', name: 'Bundesministerium für Justiz' },
    ])
  })

  it('keeps the window\'s first day and falls back to the code for a missing name', () => {
    expect(subscribeMinistries([me('BKA', '', '2025-12-11')], [], '2026-12-11')).toEqual([{ code: 'BKA', name: 'BKA' }])
  })
})
