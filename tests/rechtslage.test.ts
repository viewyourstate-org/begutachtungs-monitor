import { describe, expect, it } from 'vitest'
import { LAND_CODES } from '../shared/utils/laender'
import {
  LAND_DUTY_ORDER,
  RECHTSLAGE_ANCHOR,
  RECHTSLAGE_CIRCULARS,
  RECHTSLAGE_LAENDER,
  laenderByDuty,
} from '../shared/utils/rechtslage'
import { CHECK_DE } from '../shared/utils/bedingungen'

describe('Rechtslage', () => {
  it('holds every Land once, in the alphabet\'s order of the site, with an anchor of its own', () => {
    expect(RECHTSLAGE_LAENDER.map((l) => l.land)).toEqual([...LAND_CODES])
    const ids = [...RECHTSLAGE_LAENDER.map((l) => l.id), ...Object.values(RECHTSLAGE_ANCHOR), 'grenzen']
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('states the Länder as read on 29.11.2026: required in B, K, N, St, T, V; by decision in O; not in the constitution in S, W', () => {
    const duty = (land: string) => RECHTSLAGE_LAENDER.find((l) => l.land === land)!.duty
    for (const land of ['bgld', 'ktn', 'noe', 'stmk', 't', 'vbg']) expect(duty(land), land).toBe('required')
    expect(duty('ooe')).toBe('byDecision')
    for (const land of ['sbg', 'w']) expect(duty(land), land).toBe('notInConstitution')
  })

  it('names the text behind every Land, at the RIS', () => {
    for (const l of RECHTSLAGE_LAENDER) {
      expect(l.basis.length, l.land).toBeGreaterThan(0)
      for (const text of l.basis) expect(text.href, l.land).toMatch(/^https:\/\/www\.ris\.bka\.gv\.at\//)
    }
  })

  it('a Land without rows says why in a note', () => {
    for (const l of RECHTSLAGE_LAENDER.filter((x) => Object.keys(x.rows).length === 0)) expect(l.note, l.land).toBeTruthy()
  })

  it('groups the overview in the duty order and drops no Land', () => {
    const groups = laenderByDuty()
    expect(groups.map((g) => g.duty)).toEqual(LAND_DUTY_ORDER.filter((d) => groups.some((g) => g.duty === d)))
    expect(groups.flatMap((g) => g.laender).length).toBe(LAND_CODES.length)
  })

  it('the Vorlage check\'s „Keiner" links the list of texts read', () => {
    expect(CHECK_DE.vorlage.yardstick).toMatchObject({ source: 'Rechtslage', to: `/rechtslage#${RECHTSLAGE_ANCHOR.vorlage}` })
    expect(RECHTSLAGE_CIRCULARS.length).toBe(6)
  })
})
