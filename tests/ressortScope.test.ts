import { describe, expect, it } from 'vitest'
import { RESSORT_RE, scopeToRessort } from '../server/utils/ressortScope'

const me = (ministryCode: string, ministryName: string, coMinistries: { code: string; name: string }[] = []) =>
  ({ ministryCode, ministryName, coMinistries })
const ris = (ministryCode: string, ministryName: string) => ({ ministryCode, ministryName })

describe('scopeToRessort', () => {
  it('takes the lead or a co-sender in Parliament\'s half and the code in RIS\'s, under the scoped ministry\'s own name', () => {
    const lead = me('BMJ', 'Bundesministerium für Justiz', [{ code: 'BMI', name: 'Bundesministerium für Inneres' }])
    const other = me('BMF', 'Bundesministerium für Finanzen')
    const verordnung = ris('BMI', 'Bundesministerium für Inneres')
    const got = scopeToRessort('BMI', [lead, other], [verordnung, ris('BMF', 'Bundesministerium für Finanzen')])
    expect(got).toEqual({ me: [lead], ris: [verordnung], name: 'Bundesministerium für Inneres' })
  })

  it('names a ministry from the RIS half when Parliament\'s has none, and nothing when neither has it', () => {
    expect(scopeToRessort('BMLV', [], [ris('BMLV', 'Bundesministerium für Landesverteidigung')]).name).toBe('Bundesministerium für Landesverteidigung')
    expect(scopeToRessort('BMX', [me('BMJ', 'Bundesministerium für Justiz')], [])).toEqual({ me: [], ris: [], name: null })
  })

  it('accepts a code as the sources write it and nothing else', () => {
    expect(RESSORT_RE.test('BMLUK')).toBe(true)
    expect(RESSORT_RE.test('BMKÖS')).toBe(true)
    expect(RESSORT_RE.test('BM-1')).toBe(false)
  })
})
