/**
 * The Begutachtung station of a Landesgesetz (`app/utils/landLaw.ts`): „ohne Begutachtung" only for `none`, never the words the product
 * does not use, pale wherever nothing or nothing certain is known, ink only
 * where a Begutachtung took place.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LandLaw, LandLawBegutachtung } from '../shared/types'
import { LAND_CODES } from '../shared/utils/laender'
import { landLawBegutachtungFacts, landLawPartsUncomparedNote, landLawPartsUnreadDe, landLawTerm, landLawUnitName } from '../app/utils/landLaw'
import { TERMS } from '../app/utils/terms'
import { landLawStations } from '../app/utils/spine'

const FORBIDDEN = /übersprungen|umgangen|ohne Öffentlichkeit|keine Möglichkeit|Paragraf/i
const ALL: LandLawBegutachtung[] = [
  { kind: 'consulted', by: 'draft' }, { kind: 'consulted', by: 'heading' }, { kind: 'none' },
  ...(['unsupported', 'register-reach', 'budget', 'similar-draft', 'mentions', 'contradictory', 'unread', 'no-route', 'pending'] as const).map((reason) => ({ kind: 'silent' as const, reason })),
]
const route = (kind: 'vorlage' | 'antrag'): LandLaw['route'] => ({ kind, number: '1', url: 'https://example.invalid/1.pdf' })

describe('landLawBegutachtungFacts', () => {
  it('says of a register that did not read whose gap it is, and never that it lists no draft (26.12.2026)', () => {
    const law = { land: 'vbg', route: null, begutachtung: { kind: 'silent', reason: 'unsupported' }, registerCovers: null } as const
    expect(landLawBegutachtungFacts(law).facts).toEqual(['nicht feststellbar', 'Register des Landes: gerade nicht abrufbar'])
    expect(landLawBegutachtungFacts({ ...law, registerUnreadable: true }).facts).toEqual(['nicht feststellbar', 'Register des Landes: nicht lesbar'])
  })

  it('leads from the Begutachtung of a draft\'s second law to the draft', () => {
    const law = { land: 'vbg', route: null, begutachtung: { kind: 'consulted', by: 'draft' }, registerCovers: true, decidedAt: null, nr: 'LGBl. Nr. 73/2025', date: '2025-12-04' } as Parameters<typeof landLawStations>[0]
    expect(landLawStations(law, [], [], { title: 'Sammelnovelle', path: '/laender/vorarlberg/entwuerfe/1' })[0]).toMatchObject({ id: 'begutachtung', state: 'done', followUp: { before: 'zum Entwurf ', links: [{ href: '/laender/vorarlberg/entwuerfe/1', label: '„Sammelnovelle“' }], after: '' } })
    expect(landLawStations(law)[0]).not.toHaveProperty('followUp')
  })

  it('says „ohne Begutachtung" for none and for nothing else, pale unless one took place', () => {
    for (const land of LAND_CODES) for (const b of ALL) for (const r of [route('vorlage'), route('antrag'), null]) for (const covers of [true, false, null]) {
      const { facts, pale } = landLawBegutachtungFacts({ land, route: r, begutachtung: b, registerCovers: covers })
      const s = facts.join(' · ')
      expect(s).not.toMatch(FORBIDDEN)
      expect(s.includes('ohne Begutachtung')).toBe(b.kind === 'none')
      expect(pale).toBe(b.kind !== 'consulted')
    }
  })

  it('says a draft may have existed where the register does not reach back', () => {
    expect(landLawBegutachtungFacts({ land: 'w', route: null, begutachtung: { kind: 'silent', reason: 'unsupported' }, registerCovers: false }).facts)
      .toEqual(['nicht feststellbar', 'Wien veröffentlicht Entwürfe höchstens ein Jahr lang', 'ein Entwurf kann es gegeben haben und ist nicht mehr veröffentlicht'])
    expect(landLawBegutachtungFacts({ land: 'bgld', route: null, begutachtung: { kind: 'silent', reason: 'unsupported' }, registerCovers: true }).facts)
      .toEqual(['nicht feststellbar', 'kein Entwurf im Register des Landes zugeordnet'])
  })

  it('makes the heading a win: an ordinary station', () => {
    expect(landLawBegutachtungFacts({ land: 'sbg', route: route('vorlage'), begutachtung: { kind: 'consulted', by: 'heading' }, registerCovers: true }))
      .toEqual({ facts: ['laut Erläuterungen der Regierungsvorlage durchgeführt'], pale: false })
  })

  it('opens the bar, and the Initiativantrag station no longer says „ohne Begutachtung"', () => {
    const stations = landLawStations({ land: 'sbg', route: route('antrag'), begutachtung: { kind: 'none' }, registerCovers: true, decidedAt: '2025-07-02', nr: 'LGBl. Nr. 68/2025', date: '2025-07-21' })
    expect(stations.map((s) => s.id)).toEqual(['begutachtung', 'rv', 'parlament', 'bgbl'])
    expect(stations[0]).toMatchObject({ state: 'never', trail: 'not-walked' })
    const unknown = landLawStations({ land: 'w', route: null, begutachtung: { kind: 'silent', reason: 'unsupported' }, registerCovers: false, decidedAt: null, nr: 'LGBl. Nr. 44/2026', date: '2026-11-09' })
    expect(unknown[0]!.trail).toBe('unknown')
    const walked = landLawStations({ land: 'sbg', route: route('vorlage'), begutachtung: { kind: 'consulted', by: 'heading' }, registerCovers: true, decidedAt: null, nr: 'LGBl. Nr. 31/2026', date: '2026-04-14' })
    expect(walked[0]).toMatchObject({ state: 'done' })
    expect(walked[0]!.trail).toBeUndefined()
    expect(stations[1]!.facts).not.toContain('ohne Begutachtung')
  })
})

describe('landLawTerm (12.12.2026)', () => {
  it('explains the word the list files the law under, and only that', async () => {
    const { UNZUGEORDNET_VIEW, viewAdmitsLandLaw } = await import('../app/utils/draftFilters')
    for (const b of ALL) for (const r of [route('vorlage'), route('antrag'), null]) for (const covers of [true, false, null]) {
      const law = { begutachtung: b, registerCovers: covers, route: r }
      const term = landLawTerm(law)
      expect(term === 'ohne-begutachtung-land').toBe(b.kind === 'none')
      expect(term === 'ohne-zugeordneten-entwurf').toBe(b.kind !== 'none' && viewAdmitsLandLaw(UNZUGEORDNET_VIEW, law))
      if (term) expect(TERMS[term].label).toMatch(/„.+“/)
    }
  })

  it('leaves a law before the register\'s reach without a note: the list calls it „Landesgesetz", its station says why', () => {
    expect(landLawTerm({ begutachtung: { kind: 'silent', reason: 'unsupported' }, registerCovers: false, route: null })).toBeNull()
    expect(landLawTerm({ begutachtung: { kind: 'silent', reason: 'unsupported' }, registerCovers: true, route: null })).toBe('ohne-zugeordneten-entwurf')
    expect(landLawTerm({ begutachtung: { kind: 'silent', reason: 'similar-draft' }, registerCovers: true, route: null })).toBe('ohne-zugeordneten-entwurf')
  })
})

describe('the count line for Land laws (second round)', () => {
  it('counts covered and uncovered laws apart, never added', async () => {
    const { draftCountLineDe } = await import('../app/utils/draftFilters')
    const silent = { kind: 'silent', reason: 'unsupported' } as const
    expect(draftCountLineDe({
      me: null, vorlagen: [], ris: null, laterStationsOnly: false,
      landLaws: [
        { begutachtung: { kind: 'none' }, registerCovers: true },
        { begutachtung: silent, registerCovers: true },
        { begutachtung: silent, registerCovers: false },
        { begutachtung: silent, registerCovers: false },
      ],
    }).shown).toBe('1 Gesetz ohne Begutachtung · 1 Landesgesetz ohne zugeordneten Entwurf · 2 Landesgesetze')
  })
})

describe('landFassungFacts', () => {
  it('says „noch nicht eingearbeitet" only while that is likely', async () => {
    const { landFassungFacts } = await import('../app/utils/landLaw')
    const empty = { bgbl: 'LGBl. Nr. 1/2026', laws: [], repealed: [] }
    expect(landFassungFacts(empty, '2026-11-01', '2026-11-10')[0]!.text).toMatch(/noch nicht eingearbeitet/)
    expect(landFassungFacts(empty, '2020-01-01', '2026-11-10')[0]!.text).toBe('Nicht veröffentlicht: Eine konsolidierte Fassung, die dieses Landesgesetzblatt nennt, verzeichnet das RIS nicht.')
  })
})

describe('the text of a law as kundgemacht (26.12.2026)', () => {
  it('names a unit by its number and heading, and an Artikel\'s plain text by nothing of its own', () => {
    const name = (id: string | null, heading: string | null) => landLawUnitName({ id, heading, text: 'Text.' })
    expect([name('§3', 'Begriffe'), name('Z4', null), name(null, 'Präambel'), name(null, null)]).toEqual(['§ 3 – Begriffe', 'Z 4', 'Präambel', null])
  })

  it('sets an Artikel and a named unit as headings below the fold\'s h3, in the outline\'s order', () => {
    const page = readFileSync('app/components/land/LandLawPage.vue', 'utf8')
    expect(page).toContain('<h4 v-if="g.article"')
    expect(page).toContain(`<component :is="g.article ? 'h5' : 'h4'" v-if="landLawUnitName(u)"`)
  })

  it('names the parts not read as law cites them, on the law\'s page and over a comparison', () => {
    expect(landLawPartsUnreadDe([{ article: null, id: '§28' }])).toBe('§ 28. Den Text dazu konnte der Monitor aus dem Landesgesetzblatt nicht auslesen.')
    const parts = [{ article: 'Artikel I', id: '§12' }, { article: 'Artikel I', id: '§14' }, { article: 'Artikel III', id: null }]
    expect(landLawPartsUnreadDe(parts)).toMatch(/^Artikel I §§ 12 und 14 sowie Artikel III\. /)
    expect(landLawPartsUncomparedNote(parts)).toMatch(/^Nicht lesbar: Artikel I §§ 12 und 14 sowie Artikel III im Landesgesetzblatt\. /)
    expect(landLawPartsUncomparedNote([])).toBeNull()
    expect(landLawPartsUncomparedNote(undefined)).toBeNull()
  })
})
