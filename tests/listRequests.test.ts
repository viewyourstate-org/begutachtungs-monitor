/**
 * `listRequestsOf` on its own (22.12.2026): which of the nine sources a
 * list of drafts asks for a filter state, and with which query. The page's
 * use of it is held by the oracle (`tests/draftListOracle.test.ts`), which
 * records every request the list makes.
 */
import { describe, expect, it } from 'vitest'
import { draftFiltersFromQuery, kindsOnlyImplied } from '../shared/utils/draftList/filters'
import { appliedSpanOf, landUnavailableOf, listRequestsOf, listSpanOf } from '../shared/utils/draftList/requests'
import { TOPIC_DE } from '../shared/utils/draftList/topics'
import { LAND_CODES } from '../shared/utils/laender'
import { coherentSpan, customSpanOf, periodViewFor } from '../shared/utils/periodCalendar'
import type { LandCode } from '../shared/types'

const BUND = { bund: true, laender: [] as LandCode[] }
const SBG = { bund: false, laender: ['sbg'] as LandCode[] }
const ALL_LAENDER = { bund: false, laender: ['bgld', 'noe', 'sbg', 'vbg'] as LandCode[] }

const filtersOf = (query: Record<string, string | string[]> = {}) => draftFiltersFromQuery(query)
const wantedOf = (r: ReturnType<typeof listRequestsOf>) =>
  Object.fromEntries((['drafts', 'ris', 'laender', 'vorlagen', 'bundLaws', 'landLaws', 'landAntraege', 'antraege', 'treaties'] as const).map((k) => [k, r[k].wanted]))

describe('listRequestsOf — the Bund', () => {
  it('asks every Bund source in the default view, and nothing of the Länder', () => {
    const r = listRequestsOf(filtersOf(), BUND)
    expect(wantedOf(r)).toEqual({
      drafts: true, ris: true, laender: false, vorlagen: true, bundLaws: true,
      landLaws: false, landAntraege: false, antraege: true, treaties: true,
    })
    expect(r.drafts.query).toEqual(r.basis.apiQuery)
    expect(r.ris.query).toEqual(r.basis.apiQuery)
    expect(r.bundLaws.query).toEqual({ gp: r.basis.span.gp || undefined })
    expect(r.antraege.query).toEqual(r.bundLaws.query)
    expect(r.treaties.query).toEqual(r.bundLaws.query)
  })

  it('narrows the RIS half by the instrument kind and drops the Ministerialentwürfe under „Verordnungen"', () => {
    const r = listRequestsOf(filtersOf({ norm: 'verordnung' }), BUND)
    expect(r.drafts.wanted).toBe(false)
    expect(r.ris.query).toMatchObject({ art: 'verordnung' })
    expect(r.antraege.wanted).toBe(false)
    expect(r.treaties.wanted).toBe(false)
    expect(r.vorlagen.wanted).toBe(false)
    /* The laws are asked under every view while the Bund is a source: they decide whether „Ohne Entwurf" can be offered. */
    expect(r.bundLaws.wanted).toBe(true)
  })

  it('asks for the Ministerialentwürfe and the RIS records under „Gesetze", the RIS half with `art`', () => {
    const r = listRequestsOf(filtersOf({ norm: 'gesetz' }), BUND)
    expect(r.drafts.wanted).toBe(true)
    expect(r.drafts.query).not.toHaveProperty('art')
    expect(r.ris.query).toMatchObject({ art: 'gesetz' })
  })

  it('asks for the drafts without the Ministerium beside a kind other than „Ministerien", the RIS half with it', () => {
    const r = listRequestsOf(filtersOf({ wer: ['ministerien', 'klubs'], ministry: 'BMF' }), BUND)
    expect(r.drafts.query.ministry).toBeUndefined()
    expect(r.ris.query.ministry).toBe('BMF')
    const alone = listRequestsOf(filtersOf({ wer: 'ministerien', ministry: 'BMF' }), BUND)
    expect(alone.drafts.query.ministry).toBe('BMF')
  })

  it('drops the Ministerium under „Ohne Entwurf" only once the answers say it applies', () => {
    const f = { ...filtersOf({ begutachtung: 'ohne' }), ministry: 'BMF' }
    expect(listRequestsOf(f, BUND).ris.query.ministry).toBe('BMF')
    expect(listRequestsOf(f, BUND, { withoutDraftApplies: true }).ris.query.ministry).toBeUndefined()
    expect(listRequestsOf(f, BUND, { withoutDraftApplies: true }).basis.apiQuery.ministry).toBeUndefined()
  })

  it('drops the kind „Ministerien" the Ministerium only implied with it, as the page settles (22.12.2026)', () => {
    const withImplied = (query: Record<string, string | string[]>) => ({ ...filtersOf(query), impliedKinds: kindsOnlyImplied(query) })
    const implied = withImplied({ begutachtung: 'ohne', ministry: 'BMF' })
    expect(listRequestsOf(implied, BUND).basis.chosenView.weg).toEqual(['ministerien'])
    expect(listRequestsOf(implied, BUND, { withoutDraftApplies: true }).basis.chosenView.weg).toEqual([])
    // The page's state once its watch dropped both asks the same.
    const page = { ...implied, ministry: '', weg: [], impliedKinds: [] }
    expect(listRequestsOf(page, BUND)).toEqual(listRequestsOf(implied, BUND, { withoutDraftApplies: true }))
    // Without the address's word on which kinds are implied, nothing beyond the Ministerium moves.
    expect(listRequestsOf(filtersOf({ begutachtung: 'ohne', ministry: 'BMF' }), BUND, { withoutDraftApplies: true }).basis.chosenView.weg).toEqual(['ministerien'])
    // A kind the address names stays.
    const named = withImplied({ begutachtung: 'ohne', wer: 'ministerien', ministry: 'BMF' })
    expect(listRequestsOf(named, BUND, { withoutDraftApplies: true }).basis.chosenView.weg).toEqual(['ministerien'])
  })

  it('asks for the treaties under „Staatsverträge", and both draft halves without `art`', () => {
    const r = listRequestsOf(filtersOf({ norm: 'staatsvertrag' }), BUND)
    expect(r.treaties.wanted).toBe(true)
    /* As the page did before the move: „Staatsverträge" is no instrument kind
     * (`draftKindArt`), so the halves go as under „Alle Arten", though no
     * Ministerialentwurf is a row there (`draftRowsOf`). */
    expect(r.drafts.wanted).toBe(true)
    expect(r.antraege.wanted).toBe(false)
    expect(r.ris.query).not.toHaveProperty('art')
  })

  it('asks for the Anträge under „Ohne Entwurf", not under „Mit Entwurf"', () => {
    expect(listRequestsOf(filtersOf({ begutachtung: 'ohne' }), BUND).antraege.wanted).toBe(true)
    expect(listRequestsOf(filtersOf({ begutachtung: 'mit' }), BUND).antraege.wanted).toBe(false)
  })

  it('fetches a span of the reader\'s own for the Bund period it lies in', () => {
    const r = listRequestsOf(filtersOf({ von: '2026-11-01', bis: '2026-11-15' }), BUND)
    expect(r.basis.customSpan?.gp).toBe('XXVIII')
    expect(r.bundLaws.query).toEqual({ gp: 'XXVIII' })
    expect(r.drafts.query.gp).toBe('XXVIII')
  })

  it('passes status and station to both draft halves, and asks the same under „Setzt EU-Recht um"', () => {
    const r = listRequestsOf(filtersOf({ status: 'open', station: 'begutachtung' }), BUND)
    expect(r.drafts.query).toMatchObject({ status: 'open', station: 'begutachtung' })
    expect(r.ris.query).toMatchObject({ status: 'open', station: 'begutachtung' })
    const eu = listRequestsOf(filtersOf({ status: 'open', station: 'begutachtung', eu: 'umsetzung' }), BUND)
    expect([eu.drafts.query, eu.ris.query]).toEqual([r.drafts.query, r.ris.query])
  })
})

describe('listRequestsOf — the Länder', () => {
  it('asks the Länder half, their laws and their motions for one Land, with the Land\'s own span', () => {
    const r = listRequestsOf(filtersOf(), SBG)
    expect(wantedOf(r)).toEqual({
      drafts: false, ris: false, laender: true, vorlagen: false, bundLaws: false,
      landLaws: true, landAntraege: true, antraege: false, treaties: false,
    })
    expect(r.laender.query).toEqual({ ...r.basis.laenderSpan, status: r.basis.apiQuery.status })
    expect(r.landLaws.query).toEqual(r.basis.laenderSpan)
    expect(r.landAntraege.query).toEqual({ ...r.basis.laenderSpan, land: 'sbg' })
  })

  it('names every chosen Land in the motions\' query', () => {
    expect(listRequestsOf(filtersOf(), ALL_LAENDER).landAntraege.query.land).toBe('bgld,noe,sbg,vbg')
  })

  it('does not ask the Länder half at a station no chosen Land is followed to', () => {
    const r = listRequestsOf(filtersOf({ station: 'parlament' }), SBG)
    expect(r.laender.wanted).toBe(false)
    expect(r.basis.applyingLaender).toEqual([])
    expect(r.landLaws.wanted).toBe(false)
    /* The motions follow the chosen Länder, not the applying ones. */
    expect(r.landAntraege.wanted).toBe(true)
  })

  it('keeps the Länder that apply at a station, and drops the rest', () => {
    const r = listRequestsOf(filtersOf({ station: 'bgbl' }), ALL_LAENDER)
    expect(r.basis.applyingLaender).toEqual(['bgld', 'sbg', 'vbg'])
    expect(r.basis.facetSources).toMatchObject({ landsApply: true, ohneLandsApply: true })
  })

  /* 24.12.2026: Niederösterreich's RIS records name no route and its register is not read (`closedSources.ts`), so nothing of it can stand under „Klubs". */
  it('lets „Eingebracht von" apply where RIS names the route or the Landtag\'s motions are read, not elsewhere', () => {
    const applies = (land: LandCode) => listRequestsOf(filtersOf(), { bund: false, laender: [land] }).basis.facetSources.routeLandsApply
    expect(LAND_CODES.filter(applies)).toEqual(['bgld', 'ooe', 'sbg', 'stmk', 'vbg', 'w'])
  })

  it('asks for no motion under „Mit Entwurf" or a norm that is no law', () => {
    expect(listRequestsOf(filtersOf({ begutachtung: 'mit' }), SBG).landAntraege.wanted).toBe(false)
    expect(listRequestsOf(filtersOf({ norm: 'verordnung' }), SBG).landAntraege.wanted).toBe(false)
  })

  it('asks for the Länder\'s laws under „Ohne Entwurf" where Salzburg decides, not without it', () => {
    expect(listRequestsOf(filtersOf({ begutachtung: 'mit' }), SBG).landLaws.wanted).toBe(true)
    expect(listRequestsOf(filtersOf({ begutachtung: 'mit' }), { bund: false, laender: ['noe'] }).landLaws.wanted).toBe(false)
  })
})

describe('landUnavailableOf', () => {
  const base = { bund: false, ministry: '', thema: [] as string[], stations: [] as const }
  it('names the station a Land is not followed to', () => {
    expect(landUnavailableOf('noe', { ...base, stations: ['bgbl'] })).toMatch(/^Nicht im Monitor/)
    expect(landUnavailableOf('ktn', { ...base, stations: ['parlament'] })).toBeNull()
  })
  it('keeps a Land out beside a Ministerium or a topic only while the Bund is a source', () => {
    expect(landUnavailableOf('sbg', { ...base, bund: true, ministry: 'BMF' })).toBe('Länder-Entwürfe haben kein Ministerium')
    expect(landUnavailableOf('sbg', { ...base, bund: true, thema: ['Soziales'] })).toBe(TOPIC_DE.laenderReason)
    expect(landUnavailableOf('sbg', { ...base, ministry: 'BMF', thema: ['Soziales'] })).toBeNull()
  })
})

describe('the span', () => {
  it('takes the period of a span of the reader\'s own over a chosen one', () => {
    const view = periodViewFor(true, [])
    const custom = customSpanOf('2026-11-01', '')
    expect(appliedSpanOf({ gp: 'XXVII', landtag: '' }, custom, view)).toEqual({ gp: custom!.gp, landtag: '' })
    expect(appliedSpanOf({ gp: 'XXVII', landtag: '' }, null, view)).toEqual(coherentSpan({ gp: 'XXVII', landtag: '' }, view))
  })
  it('asks the Länder endpoints for a GP on a list of all Länder', () => {
    const s = listSpanOf({ gp: 'XXVII', landtag: '', von: '', bis: '' }, ALL_LAENDER)
    expect(s.laenderSpan).toEqual({ gp: 'XXVII' })
  })
})
