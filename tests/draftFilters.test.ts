import { describe, expect, it } from 'vitest'
import { GP_STARTS, intToRoman, romanToInt } from '../shared/utils/gp'
import { LAND_CODES } from '../shared/utils/laender'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { type LandPeriodCalendars, periodViewFor } from '../shared/utils/periodCalendar'
import {
  type ArtView,
  openVorlageStationOf,
  type DraftFilterValues,
  ALL_ARTS,
  ANTRAG_ROUTE_UNAVAILABLE,
  COMMITTEE_ROUTE_UNAVAILABLE,
  FACETS_DE,
  UNZUGEORDNET_VIEW,
  activeFilterChips,
  antragRowsOf,
  appliedViewOf,
  begutachtungGapReason,
  begutachtungGapShort,
  coherentFilters,
  coherentView,
  countLabelHasGap,
  draftApiQuery,
  draftCountLineDe,
  draftFiltersFromQuery,
  kindsWithoutBundValues,
  kindsOnlyImplied,
  draftKindArt,
  draftUrlQuery,
  facetControlsFor,
  facetOptionReasonsFor,
  facetReasonsFor,
  facetUnavailableNote,
  federalLawsOf,
  fullTextAdmitsView,
  halfState,
  laenderFailedTerm,
  landCoverageNote,
  landsIncompleteFor,
  lateHalves,
  lawsReachNoteDe,
  listCountsStatements,
  listLevelOf,
  listSortKeys,
  ohneSilentNoteDe,
  ohneUnreadCounts,
  ohneUnreadNoteDe,
  registerReachNote,
  rowNounDe,
  rowTotal,
  type FacetSources,
  routeButtonLabelDe,
  routeUnknownCounts,
  routeUnknownNoteDe,
  coherentStanding,
  facetsStanding,
  rowKindsStanding,
  routesOfMinisterialentwurf,
  sameDraftFilters,
  spanOptionsFor,
  stationTabsFor,
  treatyRowsOf,
  unionGps,
  unionMinistries,
  viewAdmitsBundLaw,
  viewAdmitsDraft,
  viewAdmitsLandLaw,
  viewAdmitsMinisterialentwurf,
  viewAdmitsOpenVorlage,
  viewAdmitsSearchHit,
  viewOfOldAddress,
  withoutDraftGapDe,
  withoutDraftRequests,
  withoutDraftRowsOf,
} from '../app/utils/draftFilters'
import type { BegutSearchEntry, LandCode, LandLaw, RisConsultationKind } from '../shared/types'
import { ANTRAG_PATHS } from '../shared/utils/antragPathTable'
import { coverageParts, listCoverageParts, oneLandGapsDe } from '../shared/utils/draftList/coverage'
import { antragPathFor, carriesDraft } from '../shared/utils/motionPath'

const empty: DraftFilterValues = {
  status: 'all',
  stations: [],
  norm: '',
  weg: [],
  gp: '',
  landtag: '',
  von: '',
  bis: '',
  ministry: '',
  q: '',
  sort: 'frist',
  reversed: false,
  eu: '',
  begutachtung: '',
  thema: [],
  eingebracht: '',
  nachher: '',
}

describe('draftFiltersFromQuery', () => {
  it('reads every filter a link can carry', () => {
    expect(
      draftFiltersFromQuery({
        status: 'open',
        station: 'rv',
        wer: ['ausschuesse', 'klubs', 'klubs'],
        gp: 'XXVIII',
        ministry: 'BMF',
        q: 'klima',
        sort: 'stellungnahmen',
        reverse: '1',
        eu: 'umsetzung',
        begutachtung: 'ohne',
        thema: [' Klima, Umwelt und Energie ', 'Bildung', 'Bildung'],
        eingebracht: 'ÖVP,GRÜNE',
        nachher: 'neu',
      }),
    ).toEqual({
      status: 'open',
      stations: ['rv'],
      norm: '',
      // `ministry=` writes its kind in (18.12.2026, `withImpliedKinds`).
      weg: ['ministerien', 'klubs', 'ausschuesse'],
      gp: 'XXVIII',
      landtag: '',
      von: '',
      bis: '',
      // Beside a Klub set: each narrows its own kind (18.12.2026).
      ministry: 'BMF',
      q: 'klima',
      sort: 'stellungnahmen',
      reversed: true,
      eu: 'umsetzung',
      begutachtung: 'ohne',
      thema: ['Bildung', 'Klima, Umwelt und Energie'],
      // Under „Ohne Entwurf" too since 18.12.2026: the laws that came as an Antrag are their Anträge' rows.
      eingebracht: 'GRÜNE,ÖVP',
      // Under „Ohne Entwurf" with „Klubs" ticked the Antrag rows stand, and so does „Gesetzestext seit der Einbringung".
      nachher: 'neu',
    })
    expect(draftFiltersFromQuery({ wer: 'klubs', eingebracht: 'ÖVP,GRÜNE' }).eingebracht).toBe('GRÜNE,ÖVP')
  })

  it('ticks „Klubs" for a Klub set only where the set can apply (22.12.2026)', () => {
    // „Ohne zugeordneten Entwurf" drops the set, and the kind goes with it: not „Klubs" without a word.
    const unz = draftFiltersFromQuery({ begutachtung: 'unzugeordnet', eingebracht: 'NEOS,ÖVP,SPÖ' })
    expect([unz.weg, unz.eingebracht]).toEqual([[], ''])
    expect(kindsOnlyImplied({ begutachtung: 'unzugeordnet', eingebracht: 'NEOS,ÖVP,SPÖ' })).toEqual([])
    // A kind the address names stays.
    expect(draftFiltersFromQuery({ begutachtung: 'unzugeordnet', wer: 'klubs', eingebracht: 'NEOS,ÖVP,SPÖ' }).weg).toEqual(['klubs'])
    // The Ministerium beside it still ticks its kind.
    expect(draftFiltersFromQuery({ begutachtung: 'unzugeordnet', ministry: 'BMF', eingebracht: 'FPÖ' }).weg).toEqual(['ministerien'])
    // Wherever the set applies it ticks „Klubs", as before.
    expect(draftFiltersFromQuery({ begutachtung: 'ohne', eingebracht: 'FPÖ' }).weg).toEqual(['klubs'])
    expect(draftFiltersFromQuery({ begutachtung: 'mit', eingebracht: 'FPÖ' }).weg).toEqual(['klubs'])
  })

  it('drops with the Bund values the kind each only implied, on a list without the Bund (22.12.2026)', () => {
    const kept = (query: Record<string, unknown>) => kindsWithoutBundValues(draftFiltersFromQuery(query).weg, query)
    // `/laender/alle?ministry=BMF` is the whole list, not „Landesregierung" alone.
    expect(kept({ ministry: 'BMF' })).toEqual([])
    expect(kept({ eingebracht: 'FPÖ' })).toEqual([])
    expect(kept({ ministry: 'BMF', eingebracht: 'FPÖ' })).toEqual([])
    // A kind the address names stays, by `wer=` or by an old `art=`.
    expect(kept({ wer: 'ministerien', ministry: 'BMF' })).toEqual(['ministerien'])
    expect(kept({ wer: ['ministerien', 'klubs'], ministry: 'BMF', eingebracht: 'FPÖ' })).toEqual(['ministerien', 'klubs'])
    expect(kept({ wer: 'klubs', ministry: 'BMF' })).toEqual(['klubs'])
    expect(kept({ art: 'vorlage', begutachtung: 'ohne', ministry: 'BMF' })).toEqual(['ministerien'])
    // Nothing implied, nothing dropped.
    expect(kept({ wer: 'ausschuesse' })).toEqual(['ausschuesse'])
    expect(kept({})).toEqual([])
  })

  it('reads „Gesetzestext seit der Einbringung" only where Antrag rows can stand (18.12.2026)', () => {
    for (const nachher of ['neu', 'geaendert', 'unveraendert'] as const) {
      expect(draftFiltersFromQuery({ nachher }).nachher, nachher).toBe(nachher)
    }
    // Anything else reads as none.
    expect(draftFiltersFromQuery({ nachher: 'neuer' })).toEqual(empty)
    expect(draftFiltersFromQuery({ nachher: ['geaendert', 'neu'] }).nachher).toBe('geaendert')
    // It ticks no kind: it is no value of one.
    expect(draftFiltersFromQuery({ nachher: 'neu' }).weg).toEqual([])
    // Where no Antrag row can stand it drops: „Mit Entwurf", a norm that is no law, a route without „Klubs" or „Ausschüsse", a Ministerium.
    expect(draftFiltersFromQuery({ nachher: 'neu', begutachtung: 'mit' }).nachher).toBe('')
    expect(draftFiltersFromQuery({ nachher: 'neu', begutachtung: 'unzugeordnet' }).nachher).toBe('')
    expect(draftFiltersFromQuery({ nachher: 'neu', norm: 'verordnung' }).nachher).toBe('')
    expect(draftFiltersFromQuery({ nachher: 'neu', wer: 'ministerien' }).nachher).toBe('')
    // A committee's motion carries the line too (22.12.2026).
    expect(draftFiltersFromQuery({ nachher: 'neu', wer: 'ausschuesse' }).nachher).toBe('neu')
    expect(draftFiltersFromQuery({ nachher: 'neu', ministry: 'BMF' }).nachher).toBe('')
    expect(draftFiltersFromQuery({ nachher: 'neu', norm: 'gesetz', wer: ['klubs', 'ausschuesse'] }).nachher).toBe('neu')
    expect(draftFiltersFromQuery({ nachher: 'unveraendert', begutachtung: 'ohne', wer: 'klubs' }).nachher).toBe('unveraendert')
  })

  it('falls back rather than erroring on a hand-typed link', () => {
    expect(
      draftFiltersFromQuery({ status: 'halb', art: 'unbestimmt', sort: 'neu', station: 'mond', eu: 'flankierend-vo', begutachtung: 'vielleicht' }),
    ).toEqual(empty)
    expect(draftFiltersFromQuery({ norm: 'unbestimmt', wer: ['mond', 'vorlage'], begutachtung: 'vielleicht' })).toEqual(empty)
  })

  it('reads an old „Ministerialentwürfe" link as the law drafts', () => {
    // The Art names kinds since 23.10.2026; a superset of what the link showed.
    // Since 18.12.2026 „Gesetzesentwürfe" is two facets: the law norm, with a draft.
    for (const art of ['ministerialentwurf', 'gesetz']) {
      const f = draftFiltersFromQuery({ art })
      expect([f.norm, f.begutachtung, f.weg]).toEqual(['gesetz', 'mit', []])
    }
  })

  it('reads an empty query as no filter at all', () => {
    expect(draftFiltersFromQuery({})).toEqual(empty)
  })

  it('reads one station: the first the address names that the procedure knows (16.11.2026)', () => {
    expect(draftFiltersFromQuery({ station: ' MOND ,Begutachtung' }).stations).toEqual(['begutachtung'])
    // An old link naming several opens on its first.
    expect(draftFiltersFromQuery({ station: 'rv,parlament' }).stations).toEqual(['rv'])
    expect(draftFiltersFromQuery({ station: 'mond' }).stations).toEqual([])
  })

  it('takes the first value of a repeated parameter', () => {
    expect(draftFiltersFromQuery({ gp: ['XXVII', 'XXVIII'] }).gp).toBe('XXVII')
  })

  describe('the period', () => {
    // Relative to the calendar, so the day a row is added changes nothing here.
    const newest = Math.max(...Object.keys(GP_STARTS).map((g) => romanToInt(g) ?? 0))

    it('reads a lowercased code the way the server does', () => {
      expect(draftFiltersFromQuery({ gp: 'xxvii' }).gp).toBe('XXVII')
      expect(draftFiltersFromQuery({ gp: ' XIV ' }).gp).toBe('XIV')
    })

    it('drops a code the endpoints would refuse, so the list opens instead of an error', () => {
      // 400 there: no Roman numeral, or not a canonical one.
      expect(draftFiltersFromQuery({ gp: 'XYZ' }).gp).toBe('')
      expect(draftFiltersFromQuery({ gp: 'IIII' }).gp).toBe('')
      expect(draftFiltersFromQuery({ gp: '28' }).gp).toBe('')
      // 404 there: further out than the running period's successor.
      expect(draftFiltersFromQuery({ gp: intToRoman(newest + 2) }).gp).toBe('')
      expect(draftFiltersFromQuery({ gp: 'LXX' }).gp).toBe('')
    })

    it('keeps the successor of the newest period, which the server answers too', () => {
      // `isPlausibleGp`'s one period of headroom, on the day a period convenes.
      expect(draftFiltersFromQuery({ gp: intToRoman(newest + 1) }).gp).toBe(intToRoman(newest + 1))
    })
  })

  it('reads each of the two orders, and nothing else', () => {
    // The select is the only writer of this value, so what has to hold is
    // the other direction: a link carrying an order we dropped must open the
    // list everybody means, not a page that sorts by a key nothing matches.
    // „Zuletzt dazugekommen" and the title order went on 02.10.2026; their
    // old links open the default.
    expect(draftFiltersFromQuery({ sort: 'neu' }).sort).toBe('frist')
    expect(draftFiltersFromQuery({ sort: 'titel' }).sort).toBe('frist')
    expect(draftFiltersFromQuery({ sort: 'stellungnahmen' }).sort).toBe('stellungnahmen')
    expect(draftFiltersFromQuery({ sort: 'einlangen' }).sort).toBe('frist')
  })
})

describe('the round trip', () => {
  const cases: DraftFilterValues[] = [
    empty,
    { ...empty, status: 'open' },
    { ...empty, stations: ['rv'] },
    { ...empty, norm: 'gesetz', begutachtung: 'mit', gp: 'XXVIII', ministry: 'BMJ', weg: ['ministerien'] },
    { ...empty, q: 'klimaschutz', sort: 'stellungnahmen' },
    { status: 'closed', stations: ['bgbl'], norm: 'verordnung', weg: [], gp: 'XXVII', landtag: '', von: '', bis: '', ministry: 'BMF', q: 'x', sort: 'stellungnahmen', reversed: true, eu: '', begutachtung: '', thema: [], eingebracht: '', nachher: '' },
    { ...empty, reversed: true },
    { ...empty, eu: 'umsetzung' },
    { ...empty, status: 'open', norm: 'verordnung', eu: 'umsetzung' },
    { ...empty, weg: ['klubs'] },
    { ...empty, weg: ['ministerien', 'ausschuesse'], begutachtung: 'ohne' },
    { ...empty, status: 'open', weg: ['klubs', 'ausschuesse'], eingebracht: 'NEOS,ÖVP,SPÖ' },
    { ...empty, begutachtung: 'unzugeordnet' },
    { ...empty, norm: 'gesetz' },
    { ...empty, begutachtung: 'ohne' },
    { ...empty, begutachtung: 'ohne', stations: ['bgbl'], gp: 'XXVII', q: 'orf' },
    { ...empty, von: '2026-11-09', bis: '2026-11-15' },
    { ...empty, von: '2026-11-09', status: 'open', norm: 'gesetz', begutachtung: 'mit' },
    { ...empty, status: 'open', thema: ['Klima, Umwelt und Energie'], ministry: 'BMLUK', weg: ['ministerien'] },
    { ...empty, weg: ['ministerien', 'klubs'], ministry: 'BMF', eingebracht: 'FPÖ' },
    { ...empty, thema: ['ohne'] },
    { ...empty, thema: ['Bildung', 'Klima, Umwelt und Energie', 'ohne'] },
    { ...empty, nachher: 'neu' },
    { ...empty, status: 'open', weg: ['klubs', 'ausschuesse'], eingebracht: 'NEOS,ÖVP,SPÖ', nachher: 'geaendert' },
    { ...empty, begutachtung: 'ohne', stations: ['bgbl'], nachher: 'unveraendert' },
  ]

  it('reopens the list the link was written from', () => {
    for (const values of cases) {
      expect(draftFiltersFromQuery(draftUrlQuery(values))).toEqual(values)
    }
  })

  it('leaves every default out of the URL', () => {
    expect(draftUrlQuery(empty)).toEqual({})
    // „Setzt EU-Recht um" off is the default: no `eu` in the link.
    expect(draftUrlQuery({ ...empty, eu: 'umsetzung' })).toEqual({ eu: 'umsetzung' })
    // „Ohne Begutachtung" likewise: off is absent, on is `begutachtung=ohne`.
    expect(draftUrlQuery({ ...empty, begutachtung: 'ohne' })).toEqual({ begutachtung: 'ohne' })
    expect(draftUrlQuery({ ...empty, sort: 'frist', status: 'all' })).toEqual({})
    // Turned round is the one direction that is not the default.
    expect(draftUrlQuery({ ...empty, reversed: true })).toEqual({ reverse: '1' })
    // „Gesetzestext seit der Einbringung": „alle" is absent, a value is `nachher=`, and one that cannot stand is not written.
    expect(draftUrlQuery({ ...empty, nachher: 'neu' })).toEqual({ nachher: 'neu' })
    expect(draftUrlQuery({ ...empty, begutachtung: 'mit', nachher: 'neu' })).toEqual({ begutachtung: 'mit' })
  })
})

describe('sameDraftFilters', () => {
  const open: DraftFilterValues = { ...empty, status: 'open', stations: ['begutachtung'] }

  it('recognises the state the page itself wrote into the URL', () => {
    // `useDraftFilters` reads its own `router.replace` back through the route.
    for (const values of [empty, open, { ...open, gp: 'XXVII', q: 'klima', sort: 'stellungnahmen' as const }]) {
      expect(sameDraftFilters(draftFiltersFromQuery(draftUrlQuery(values)), values)).toBe(true)
    }
  })

  it('tells a navigation to another list apart, one filter is enough', () => {
    // The header's „Entwürfe" from a list the homepage opened filtered.
    expect(sameDraftFilters(empty, open)).toBe(false)
    expect(sameDraftFilters(open, { ...open, ministry: 'BMF' })).toBe(false)
    expect(sameDraftFilters(open, { ...open, sort: 'stellungnahmen' })).toBe(false)
    expect(sameDraftFilters({ ...open, q: 'klima' }, open)).toBe(false)
    expect(sameDraftFilters({ ...open, eu: 'umsetzung' }, open)).toBe(false)
    expect(sameDraftFilters({ ...open, begutachtung: 'ohne' }, open)).toBe(false)
    expect(sameDraftFilters({ ...open, nachher: 'neu' }, open)).toBe(false)
    expect(sameDraftFilters({ ...open, nachher: 'neu' }, { ...open, nachher: 'geaendert' })).toBe(false)
    // A value that cannot stand writes no address, so it is the same list.
    expect(sameDraftFilters({ ...open, begutachtung: 'mit', nachher: 'neu' }, { ...open, begutachtung: 'mit' })).toBe(true)
  })

  it('compares what a URL carries, not how a link spelled it', () => {
    expect(sameDraftFilters(draftFiltersFromQuery({ gp: 'xxvii', status: 'halb' }), { ...empty, gp: 'XXVII' })).toBe(true)
  })
})

describe('draftApiQuery', () => {
  it('asks for nothing it does not filter by', () => {
    expect(draftApiQuery(empty)).toEqual({
      status: 'all',
      station: undefined,
      gp: undefined,
      ministry: undefined,
    })
  })

  it('joins the stations and passes the rest through', () => {
    expect(
      draftApiQuery({ status: 'open', stations: ['rv', 'bgbl'], gp: 'XXVIII', ministry: 'BMF' }),
    ).toEqual({ status: 'open', station: 'rv,bgbl', gp: 'XXVIII', ministry: 'BMF' })
  })

  /* The page searches the halves itself since 12.11.2026 (`searchBundHalves`):
   * a term is no request, so the halves are not re-fetched per term. */
  it('never carries the search term', () => {
    const searching: DraftFilterValues = { ...empty, q: 'klima' }
    expect(draftApiQuery(searching)).not.toHaveProperty('q')
  })

  /* Since 23.12.2026: the page counts the drafts nobody can place under
   * „Setzt EU-Recht um", so it needs the rows the endpoint would drop. */
  it('never carries „Setzt EU-Recht um"', () => {
    const implementing: DraftFilterValues = { ...empty, eu: 'umsetzung' }
    expect(draftApiQuery(implementing)).not.toHaveProperty('eu')
  })
})

describe('stationTabsFor', () => {
  it('offers „Alle" and every station, all available', () => {
    const tabs = stationTabsFor('', 'bund')
    expect(tabs.map((t) => t.value)).toEqual(['', 'begutachtung', 'rv', 'parlament', 'bgbl'])
    expect(tabs.some((t) => t.disabled)).toBe(false)
  })

  it('keeps the two stations a Verordnungsentwurf cannot reach in place, unavailable', () => {
    // The strip does not change shape with the Art filter.
    const tabs = stationTabsFor('verordnung', 'bund')
    expect(tabs.filter((t) => t.disabled).map((t) => t.value)).toEqual(['rv', 'parlament'])
    expect(tabs.find((t) => t.value === 'rv')?.reason).toBe('Verordnungsentwürfe kommen nicht ins Parlament')
    expect(tabs.find((t) => t.value === 'bgbl')?.disabled).toBe(false)
  })

  it('names the parliament tab in the list\'s level: „Parlament" for the Bund, „Landtag" for the Länder (10.12.2026)', () => {
    const label = (level: 'bund' | 'land') => stationTabsFor('', level).find((t) => t.value === 'parlament')?.label
    expect(label('bund')).toBe('Parlament')
    expect(label('land')).toBe('Landtag')
    expect(stationTabsFor('verordnung', 'bund').find((t) => t.value === 'rv')?.reason).toBe('Verordnungsentwürfe kommen nicht ins Parlament')
    expect(stationTabsFor('verordnung', 'land').find((t) => t.value === 'parlament')?.reason).toBe('Verordnungsentwürfe kommen nicht in den Landtag')
    // The first two keep their words on every level.
    expect(stationTabsFor('', 'land').map((t) => t.label)).toEqual(['Alle', 'Begutachtung', 'Regierungsvorlage', 'Landtag', 'Landesgesetzblatt'])
  })

  it('names the last tab by the list\'s Gazette (10.12.2026)', () => {
    const label = (level: 'bund' | 'land') => stationTabsFor('', level).find((t) => t.value === 'bgbl')?.label
    expect(label('bund')).toBe('Bundesgesetzblatt')
    expect(label('land')).toBe('Landesgesetzblatt')
  })
})

describe('listLevelOf', () => {
  it('is the Bund\'s for the Bund\'s list, the Länder\'s for every other', () => {
    expect(listLevelOf(true)).toBe('bund')
    expect(listLevelOf(false)).toBe('land')
  })
})

describe('listSortKeys', () => {
  it('offers no order by Stellungnahmen and no column of them on a list of Länder only (10.12.2026)', () => {
    // No Land counts them in public: every row said „nicht gezählt".
    expect(listSortKeys('land')).toEqual(['frist'])
    expect(listCountsStatements('land')).toBe(false)
  })

  it('keeps both orders and the column on the Bund\'s list', () => {
    expect(listSortKeys('bund')).toEqual(['frist', 'stellungnahmen'])
    expect(listCountsStatements('bund')).toBe(true)
  })
})
describe('unionGps / unionMinistries', () => {
  it('orders periods by their number, not their spelling', () => {
    // As strings XXVIII would sort before XXX.
    expect(unionGps(['XXVIII', 'XXVII'], ['XXX', 'XXVIII'], undefined)).toEqual(['XXX', 'XXVIII', 'XXVII'])
  })

  it('merges Ressorts by code, a name winning over an empty one', () => {
    expect(
      unionMinistries(
        [{ code: 'BMF', name: '' }, { code: 'BMJ', name: 'Justiz' }],
        [{ code: 'BMF', name: 'Finanzen' }, { code: 'BMJ', name: 'anders' }],
      ),
    ).toEqual([
      { code: 'BMF', name: 'Finanzen' },
      { code: 'BMJ', name: 'Justiz' },
    ])
  })
})

describe('activeFilterChips', () => {
  it('has no chip for a filter that excludes nothing', () => {
    expect(activeFilterChips(empty)).toEqual([])
    // „Stellungnahme möglich" is the chip of the tool row, not of this list.
    expect(activeFilterChips({ ...empty, status: 'open' })).toEqual([])
  })

  it('states each value of the closed panel, and an old „Nicht möglich" link', () => {
    expect(
      activeFilterChips({ status: 'closed', norm: 'verordnung', gp: 'XXVII', ministry: 'BMF' }),
    ).toEqual([
      { key: 'status', label: 'Nicht möglich' },
      { key: 'gp', label: 'GP XXVII' },
      { key: 'norm', label: 'Verordnungen' },
      { key: 'ministry', label: 'BMF' },
    ])
    // Each facet a chip of its own (18.12.2026); the routes in one, with their lead.
    expect(activeFilterChips({ ...empty, begutachtung: 'ohne', weg: ['ministerien', 'klubs'] })).toEqual([
      { key: 'begutachtung', label: 'Ohne Entwurf' },
      { key: 'weg', label: 'Eingebracht von: Ministerien und Klubs' },
    ])
  })

  it('states „Gesetzestext seit der Einbringung" after „Eingebracht von", in the panel\'s order (18.12.2026)', () => {
    expect(activeFilterChips({ ...empty, weg: ['klubs'], eingebracht: 'GRÜNE,ÖVP', nachher: 'neu' })).toEqual([
      { key: 'eingebracht', label: 'Klubs: GRÜNE und ÖVP' },
      { key: 'nachher', label: 'Gesetzestext seit der Einbringung: mit neuen Bestimmungen' },
    ])
    expect(activeFilterChips({ ...empty, nachher: 'geaendert' })).toEqual([{ key: 'nachher', label: 'Gesetzestext seit der Einbringung: nur geändert' }])
    expect(activeFilterChips({ ...empty, nachher: 'unveraendert' })).toEqual([{ key: 'nachher', label: 'Gesetzestext seit der Einbringung: unverändert' }])
  })

  it('states no topic: its own button, always in view, says what is chosen (03.12.2026)', () => {
    const f: DraftFilterValues = { ...empty, ministry: 'BMB', thema: ['Bildung'] }
    expect(activeFilterChips(f)).toEqual([{ key: 'ministry', label: 'BMB' }])
  })

  it('states „Setzt EU-Recht um" first, where it stands in the panel on a phone', () => {
    expect(activeFilterChips({ ...empty, norm: 'gesetz', begutachtung: 'mit', eu: 'umsetzung' })).toEqual([
      { key: 'eu', label: 'Setzt EU-Recht um' },
      { key: 'norm', label: 'Gesetze' },
      { key: 'begutachtung', label: 'Mit Entwurf' },
    ])
  })
})

describe('countLabelHasGap', () => {
  it('finds a failed half, and nothing in a plain breakdown or beside a half on its way (no term of the shown line)', () => {
    const counts = { me: 3, vorlagen: [], laterStationsOnly: false } as const
    expect(countLabelHasGap(draftCountLineDe({ ...counts, ris: { gesetz: 1, verordnung: 2 } }).shown)).toBe(false)
    expect(countLabelHasGap(draftCountLineDe({ ...counts, ris: 'pending' }).shown)).toBe(false)
    expect(countLabelHasGap(draftCountLineDe({ ...counts, ris: 'failed' }).shown)).toBe(true)
    expect(countLabelHasGap(draftCountLineDe({ ...counts, ris: null, laender: { pending: ['t'] } }).shown)).toBe(false)
    expect(countLabelHasGap(draftCountLineDe({ ...counts, ris: null, vorlagen: 'failed' }).shown)).toBe(true)
    expect(countLabelHasGap(draftCountLineDe({ ...counts, ris: null, vorlagenUnread: 1 }).shown)).toBe(true)
    expect(countLabelHasGap(draftCountLineDe({ ...counts, ris: null, vorlagenUnread: 0 }).shown)).toBe(false)
  })

  /* Vorlagen whose record did not answer (05.12.2026): said, never counted. */
  it('says how many Vorlagen are not readable just now, after the counts', () => {
    const counts = { me: 3, vorlagen: [], ris: null, laterStationsOnly: false } as const
    expect(draftCountLineDe({ ...counts, vorlagenUnread: 2 }).shown).toMatch(/^3 Gesetzesentwürfe · 2 Vorlagen sind gerade nicht abrufbar$/)
    expect(draftCountLineDe({ ...counts, vorlagenUnread: 1 }).shown).toMatch(/^3 Gesetzesentwürfe · 1 Vorlage ist gerade nicht abrufbar$/)
    // A failed fetch says the whole is missing; the count of the unread then has nothing to add.
    expect(draftCountLineDe({ ...counts, vorlagen: 'failed', vorlagenUnread: 2 }).shown).not.toMatch(/2 Vorlagen/)
  })
})

/**
 * The count line — by kind, summed over the sources, never one pooled total.
 * A headline „336 Entwürfe" would put the
 * Stellungnahmen figures of a third of the rows over all of them.
 */
describe('draftCountLineDe', () => {
  // GP XXVIII on 23.10.2026: 148 Ministerialentwürfe, the RIS half 4 + 206.
  const ris = { gesetz: 4, verordnung: 206 }
  const both = { me: 148, vorlagen: [], ris, laterStationsOnly: false }

  it('counts by kind, the Ministerialentwürfe among the law drafts', () => {
    const label = draftCountLineDe(both).shown
    expect(label).toBe('152 Gesetzesentwürfe · 206 Verordnungsentwürfe')
    expect(label).not.toContain('358')
    expect(label).not.toContain('weitere')
  })

  it('sums the Länder into the same kinds', () => {
    expect(draftCountLineDe({ ...both, laender: { gesetz: 100, verordnung: 182 } }).shown).toBe(
      '252 Gesetzesentwürfe · 388 Verordnungsentwürfe',
    )
    expect(draftCountLineDe({ me: null, vorlagen: [], ris: null, laterStationsOnly: false, laender: { gesetz: 36 } }).shown).toBe(
      '36 Gesetzesentwürfe',
    )
  })

  it('names only the kinds that are in the list', () => {
    expect(draftCountLineDe({ ...both, ris: null }).shown).toBe('148 Gesetzesentwürfe')
    expect(draftCountLineDe({ ...both, me: null, ris: { verordnung: 206 }, view: { ...ALL_ARTS, norm: 'verordnung' } }).shown).toBe('206 Verordnungsentwürfe')
  })

  it('names a record of kind „unbestimmt" only where there is one', () => {
    expect(draftCountLineDe({ ...both, ris: { ...ris, unbestimmt: 1 } }).shown).toBe(
      '152 Gesetzesentwürfe · 206 Verordnungsentwürfe · 1 anderer Entwurf',
    )
  })

  it('uses the singular per kind', () => {
    expect(draftCountLineDe({ me: 0, vorlagen: [], ris: { gesetz: 1, verordnung: 1 }, laterStationsOnly: false }).shown).toBe(
      '1 Gesetzesentwurf · 1 Verordnungsentwurf',
    )
  })

  it('says an empty list once, by the Art it stands under', () => {
    expect(draftCountLineDe({ ...both, me: 0, ris: {} }).shown).toBe('0 Entwürfe')
    expect(draftCountLineDe({ ...both, me: 0, ris: {}, view: { norm: 'gesetz', begutachtung: 'mit', weg: [] } }).shown).toBe('0 Gesetzesentwürfe')
    expect(draftCountLineDe({ ...both, me: null, ris: {}, view: { ...ALL_ARTS, norm: 'verordnung' } }).shown).toBe('0 Verordnungsentwürfe')
    expect(draftCountLineDe({ ...both, me: null, ris: null, laender: {} }).shown).toBe('0 Entwürfe')
  })

  it('says nothing where nothing is asked for', () => {
    expect(draftCountLineDe({ ...both, me: null, ris: null }).shown).toBe('')
  })

  it('says the RIS half failed rather than counting it as zero, by what it would have brought', () => {
    expect(draftCountLineDe({ ...both, ris: 'failed' }).shown).toBe(
      '148 Gesetzesentwürfe · die Verordnungs- und einzelne Gesetzesentwürfe des Bundes sind gerade nicht abrufbar',
    )
    expect(draftCountLineDe({ ...both, ris: 'failed', view: { norm: 'gesetz', begutachtung: 'mit', weg: [] } }).shown).toBe(
      '148 Gesetzesentwürfe · einzelne Gesetzesentwürfe des Bundes sind gerade nicht abrufbar',
    )
    expect(draftCountLineDe({ ...both, me: null, ris: 'failed', view: { ...ALL_ARTS, norm: 'verordnung' }, laender: { verordnung: 12 } }).shown).toBe(
      '12 Verordnungsentwürfe · die Verordnungsentwürfe des Bundes sind gerade nicht abrufbar',
    )
  })

  /* 12.11.2026: the list shows the rows that came while a half is on its
   * way. The count must say so rather than count the missing half as 0 —
   * and it must read differently from a failure. */
  it('says a half on its way in the failure register, never as a count', () => {
    expect(draftCountLineDe({ ...both, ris: 'pending' })).toEqual({ shown: '148 Gesetzesentwürfe', pending: 'Die Verordnungs- und einzelne Gesetzesentwürfe des Bundes werden noch geladen.' })
    expect(draftCountLineDe({ ...both, ris: 'pending', view: { ...ALL_ARTS, norm: 'verordnung' }, me: null })).toEqual({ shown: '', pending: 'Die Verordnungsentwürfe des Bundes werden noch geladen.' })
    expect(draftCountLineDe({ ...both, laender: { pending: ['sbg'] } })).toEqual({ shown: '152 Gesetzesentwürfe · 206 Verordnungsentwürfe', pending: 'Die Entwürfe des Landes Salzburg werden noch geladen.' })
    expect(draftCountLineDe({ ...both, laender: { pending: ['w'] } }).pending).toContain('Die Entwürfe Wiens werden noch geladen')
    expect(draftCountLineDe({ ...both, laender: { pending: ['sbg', 'w'] } }).pending).toContain('Die Entwürfe der Länder werden noch geladen')
  })

  it('tells „noch geladen" from „nicht abrufbar"', () => {
    const pending = draftCountLineDe({ ...both, ris: 'pending' }).shown
    const failed = draftCountLineDe({ ...both, ris: 'failed' }).shown
    expect(pending).not.toBe(failed)
    expect(pending).not.toContain('nicht abrufbar')
    expect(failed).not.toContain('geladen')
  })

  it('states no zero while a half is on its way', () => {
    /* The Bund's rows filtered to none, the Länder still loading: „0
     * Entwürfe" would be falsified a moment later. */
    expect(draftCountLineDe({ ...both, me: 0, ris: {}, laender: { pending: ['sbg'] } })).toEqual({ shown: '', pending: 'Die Entwürfe des Landes Salzburg werden noch geladen.' })
    expect(draftCountLineDe({ ...both, me: 0, ris: 'pending' }).shown).not.toMatch(/^0 /)
    // Without anything pending, the zero stands as before.
    expect(draftCountLineDe({ ...both, me: 0, ris: {}, laender: {} }).shown).toBe('0 Entwürfe')
  })

  /* 14.11.2026: under „Ohne Entwurf" the line said „0 Entwürfe" while the
   * Bund's laws were still on their way — an empty list counted as „asked,
   * none found". */
  it('says the laws on their way as such, never as a zero or a partial total', () => {
    const ohne = { me: null, vorlagen: [], ris: null, laterStationsOnly: false } as const
    expect(draftCountLineDe({ ...ohne, laws: 'pending' })).toEqual({ shown: '', pending: 'Die Gesetze des Bundes ohne Entwurf werden noch geladen.' })
    // The Vorlagen already there are counted, the laws named as coming.
    expect(draftCountLineDe({ ...ohne, vorlagen: [{ consultation: { kind: 'none' } }], laws: 'pending' })).toEqual({ shown: '1 Regierungsvorlage ohne Begutachtung', pending: 'Die Gesetze des Bundes ohne Entwurf werden noch geladen.' })
    expect(draftCountLineDe({ ...ohne, laws: 'pending', view: { norm: '', begutachtung: 'ohne', weg: ['klubs'] } }).shown).not.toMatch(/^0 /)
    expect(draftCountLineDe({ ...ohne, laws: [], landLaws: { pending: ['sbg'] } })).toEqual({ shown: '', pending: 'Die Gesetze des Landes Salzburg werden noch geladen.' })
    expect(draftCountLineDe({ ...ohne, laws: 'pending', landLaws: { pending: ['sbg'] } })).toEqual({ shown: '', pending: 'Die Gesetze des Bundes ohne Entwurf werden noch geladen. Die Gesetze des Landes Salzburg werden noch geladen.' })
    // Once they came and are none, the zero stands.
    expect(draftCountLineDe({ ...ohne, laws: [] }).shown).toBe('0 Entwürfe')
  })

  /* 14.11.2026: the open Vorlagen come lazily too, and the line stood
   * without them for a moment — under „Ohne Entwurf" as a total. */
  it('says the open Vorlagen on their way or failed, never as a zero or a partial total', () => {
    const ohne = { me: null, ris: null, laterStationsOnly: false } as const
    expect(draftCountLineDe({ ...ohne, vorlagen: 'pending', laws: [] })).toEqual({ shown: '', pending: 'Die Regierungsvorlagen ohne Entwurf werden noch geladen.' })
    expect(draftCountLineDe({ ...ohne, vorlagen: 'pending', laws: [{ consultation: 'none' }] })).toEqual({ shown: '1 Gesetz ohne Begutachtung', pending: 'Die Regierungsvorlagen ohne Entwurf werden noch geladen.' })
    expect(draftCountLineDe({ ...ohne, vorlagen: 'pending', laws: 'pending' })).toEqual({ shown: '', pending: 'Die Regierungsvorlagen ohne Entwurf werden noch geladen. Die Gesetze des Bundes ohne Entwurf werden noch geladen.' })
    // Failed: said in the count line's place for a source that could not be read.
    expect(draftCountLineDe({ ...ohne, vorlagen: 'failed', laws: [{ consultation: 'none' }] }).shown).toBe(
      '1 Gesetz ohne Begutachtung · die Regierungsvorlagen ohne Entwurf sind gerade nicht abrufbar',
    )
    expect(draftCountLineDe({ ...both, vorlagen: 'pending' })).toEqual({ shown: '152 Gesetzesentwürfe · 206 Verordnungsentwürfe', pending: 'Die Regierungsvorlagen ohne Entwurf werden noch geladen.' })
    expect(draftCountLineDe({ ...both, me: 0, ris: {}, vorlagen: 'pending' }).shown).not.toMatch(/^0 /)
    expect(draftCountLineDe({ ...both, vorlagen: 'failed' }).shown).toBe(
      '152 Gesetzesentwürfe · 206 Verordnungsentwürfe · die Regierungsvorlagen ohne Entwurf sind gerade nicht abrufbar',
    )
  })

  it('names the laws on their way in the default list beside the drafts already counted', () => {
    expect(draftCountLineDe({ ...both, laws: 'pending' })).toEqual({ shown: '152 Gesetzesentwürfe · 206 Verordnungsentwürfe', pending: 'Die Gesetze des Bundes ohne Entwurf werden noch geladen.' })
    expect(draftCountLineDe({ ...both, laender: { gesetz: 3 }, landLaws: { pending: ['w'] } })).toEqual({ shown: '155 Gesetzesentwürfe · 206 Verordnungsentwürfe', pending: 'Die Gesetze Wiens werden noch geladen.' })
    // A Land whose drafts and laws are both coming is named once.
    expect(draftCountLineDe({ ...both, laender: { pending: ['sbg'] }, landLaws: { pending: ['sbg'] } })).toEqual({ shown: '152 Gesetzesentwürfe · 206 Verordnungsentwürfe', pending: 'Die Entwürfe und Gesetze des Landes Salzburg werden noch geladen.' })
    expect(draftCountLineDe({ ...both, laender: { pending: ['sbg', 'w'] }, landLaws: { pending: ['sbg'] } })).toEqual({ shown: '152 Gesetzesentwürfe · 206 Verordnungsentwürfe', pending: 'Die Entwürfe der Länder werden noch geladen. Die Gesetze des Landes Salzburg werden noch geladen.' })
  })

  it('counts the Regierungsvorlagen as a term of their own', () => {
    const none = { consultation: { kind: 'none' as const } }
    expect(draftCountLineDe({ ...both, vorlagen: [none, none] }).shown).toBe(
      '152 Gesetzesentwürfe · 206 Verordnungsentwürfe · 2 Regierungsvorlagen ohne Begutachtung',
    )
  })

  it('counts the laws without a Begutachtung as a term of their own, never added up', () => {
    const none = { consultation: { kind: 'none' as const } }
    const laws = (n: number, consultation: 'none' | 'committee' = 'none') => Array.from({ length: n }, () => ({ consultation }))
    expect(draftCountLineDe({ me: null, vorlagen: [none], ris: null, laterStationsOnly: false, laws: laws(80) }).shown).toBe(
      '1 Regierungsvorlage ohne Begutachtung · 80 Gesetze ohne Begutachtung',
    )
    expect(draftCountLineDe({ me: null, vorlagen: [], ris: null, laterStationsOnly: false, laws: laws(1) }).shown).toBe('1 Gesetz ohne Begutachtung')
    // None in view: one zero, not a missing line.
    expect(draftCountLineDe({ me: null, vorlagen: [], ris: null, laterStationsOnly: false, laws: [] }).shown).toBe('0 Entwürfe')
    // Absent while the chip is off: the line is what it was.
    expect(draftCountLineDe(both).shown).toBe('152 Gesetzesentwürfe · 206 Verordnungsentwürfe')
  })

  it('counts an Ausschussbegutachtung in a term of its own, never added to „ohne Begutachtung" (10.11.2026)', () => {
    const laws = [...Array.from({ length: 59 }, () => ({ consultation: 'none' as const })), ...Array.from({ length: 8 }, () => ({ consultation: 'committee' as const }))]
    expect(draftCountLineDe({ me: null, vorlagen: [], ris: null, laterStationsOnly: false, laws }).shown).toBe(
      '59 Gesetze ohne Begutachtung · 8 Gesetze mit Ausschussbegutachtung',
    )
    expect(draftCountLineDe({ me: null, vorlagen: [], ris: null, laterStationsOnly: false, laws: [{ consultation: 'committee' }] }).shown).toBe(
      '1 Gesetz mit Ausschussbegutachtung',
    )
    expect(
      draftCountLineDe({ me: null, vorlagen: [{ consultation: { kind: 'none' } }, { consultation: { kind: 'committee' } }], ris: null, laterStationsOnly: false, laws: [] }).shown,
    ).toBe('1 Regierungsvorlage ohne Begutachtung · 1 Regierungsvorlage mit Ausschussbegutachtung')
  })

  it('shows the other laws under „Alle Arten" only, never under an option of „Ohne Entwurf" (10.12.2026)', () => {
    const law = (kind: 'rv' | 'antrag', consultation: 'none' | 'exempt' | 'unknown') => ({
      bgblNumber: `BGBl. I Nr. ${kind}-${consultation}`, bgblDate: '2026-03-31', title: 'T', decidedAt: null, committee: null, consultation,
      item: { kind, gp: 'XXVIII', inr: 1, citation: '1 d.B.', parliamentUrl: '' },
    })
    const laws = { withoutDraft: [law('rv', 'none'), law('antrag', 'none')], others: [law('rv', 'exempt'), law('antrag', 'unknown')] } as Parameters<typeof federalLawsOf>[0]
    expect(federalLawsOf(laws, ALL_ARTS).map((l) => l.consultation)).toEqual(['none', 'none', 'exempt', 'unknown'])
    expect(federalLawsOf(laws, viewOfOldAddress(undefined, 'ohne')).map((l) => l.consultation)).toEqual(['none', 'none'])
    expect(federalLawsOf(laws, viewOfOldAddress('vorlage', 'ohne')).map((l) => l.item.kind)).toEqual(['rv'])
    expect(federalLawsOf(laws, viewOfOldAddress('gesetz', undefined))).toEqual([])
    // „Gesetze" alone and a route alone (18.12.2026): every law row that matches, the others too.
    expect(federalLawsOf(laws, { ...ALL_ARTS, norm: 'gesetz' })).toHaveLength(4)
    expect(federalLawsOf(laws, { ...ALL_ARTS, weg: ['ministerien'] }).map((l) => l.consultation)).toEqual(['none', 'exempt'])
  })

  it('counts the budget procedure and „nicht feststellbar" in terms of their own, never added to the others (10.12.2026)', () => {
    const laws = [
      ...Array.from({ length: 3 }, () => ({ consultation: 'none' as const })),
      { consultation: 'exempt' as const },
      ...Array.from({ length: 2 }, () => ({ consultation: 'unknown' as const })),
    ]
    expect(draftCountLineDe({ me: null, vorlagen: [], ris: null, laterStationsOnly: false, laws }).shown).toBe(
      '3 Gesetze ohne Begutachtung · 1 Gesetz im Budgetverfahren · 2 Gesetze, Begutachtung nicht feststellbar',
    )
  })

  it('claims „ohne Begutachtung" only where every Vorlage is checked', () => {
    const vorlagen = [{ consultation: { kind: 'none' as const } }, { consultation: { kind: 'unknown' as const } }]
    expect(draftCountLineDe({ ...both, ris: null, vorlagen }).shown).toBe('148 Gesetzesentwürfe · 2 Regierungsvorlagen')
  })

  it('leaves the RIS half out under a station it cannot reach — not as rows, not as failed', () => {
    expect(draftCountLineDe({ ...both, laterStationsOnly: true }).shown).toBe('148 Gesetzesentwürfe')
    expect(draftCountLineDe({ ...both, ris: 'failed', laterStationsOnly: true }).shown).toBe('148 Gesetzesentwürfe')
    expect(draftCountLineDe({ ...both, laterStationsOnly: true, laender: { gesetz: 3 } }).shown).toBe('151 Gesetzesentwürfe')
  })

  it('uses the singular at one', () => {
    expect(draftCountLineDe({ me: 1, vorlagen: [{ consultation: { kind: 'none' } }], ris: null, laterStationsOnly: false }).shown).toBe(
      '1 Gesetzesentwurf · 1 Regierungsvorlage ohne Begutachtung',
    )
  })
})

describe('begutachtungGapReason', () => {
  it('names why a period carries no rows, and nothing where it does', () => {
    expect(begutachtungGapReason('unlinked')).toMatch(/nicht erfasst/)
    expect(begutachtungGapReason('unread')).toBe('Gerade nicht abrufbar')
    // Still being read after a start: its own, calm reason — the page asks again.
    expect(begutachtungGapReason('pending')).toMatch(/gerade eingelesen/)
    expect(begutachtungGapReason(null)).toBeNull()
    expect(begutachtungGapReason(undefined)).toBeNull()
  })

  it('names the start of the source as the reason for a period before it, from the date of the answer', () => {
    expect(begutachtungGapReason('beforeSource', '2004-01-01')).toBe(
      'Das Bundesgesetzblatt steht im RIS erst ab 2004. Für diese Gesetzgebungsperiode lässt sich nicht prüfen, welche Gesetze ohne Begutachtung kundgemacht wurden',
    )
    // Without the date, only the claim — never a second copy of it.
    expect(begutachtungGapReason('beforeSource')).toBe('Für diese Gesetzgebungsperiode lässt sich nicht prüfen, welche Gesetze ohne Begutachtung kundgemacht wurden')
  })
})

describe('lawsReachNoteDe', () => {
  const coversFrom = '2004-01-01'

  it('says the gap of a period wholly before the source, as a sentence', () => {
    expect(lawsReachNoteDe({ gp: 'XXI', available: false, gap: 'beforeSource', coversFrom })).toBe(
      'Das Bundesgesetzblatt steht im RIS erst ab 2004. Für diese Gesetzgebungsperiode lässt sich nicht prüfen, welche Gesetze ohne Begutachtung kundgemacht wurden.',
    )
  })

  it('keeps the list of a period that began before it, and says which laws it lacks', () => {
    expect(lawsReachNoteDe({ gp: 'XXII', available: true, gap: null, coversFrom })).toBe(
      'Gesetze, die vor dem 01.01.2004 kundgemacht wurden, fehlen in dieser Liste: Das Bundesgesetzblatt steht im RIS erst ab 2004.',
    )
  })

  it('says nothing where the source holds the whole period, or another gap speaks', () => {
    expect(lawsReachNoteDe({ gp: 'XXIII', available: true, gap: null, coversFrom })).toBeNull()
    expect(lawsReachNoteDe({ gp: 'XXVIII', available: true, gap: null, coversFrom })).toBeNull()
    expect(lawsReachNoteDe({ gp: 'XXII', available: false, gap: 'unread', coversFrom })).toBeNull()
    expect(lawsReachNoteDe(null)).toBeNull()
  })
})

describe('„Art", „Entwurf" and the route (18.12.2026)', () => {
  const V = (o: Partial<ArtView> = {}): ArtView => ({ ...ALL_ARTS, ...o })
  const viewOf = (query: Record<string, unknown>) => {
    const f = draftFiltersFromQuery(query)
    return { norm: f.norm, begutachtung: f.begutachtung, weg: f.weg }
  }
  const bundOnly = { bund: true, landsApply: false, ohneLandsApply: false }
  const sbgOnly = { bund: false, landsApply: true, ohneLandsApply: true }
  const bgldOnly = { bund: false, landsApply: true, ohneLandsApply: false }
  const bundBgld = { bund: true, landsApply: true, ohneLandsApply: false }
  const controls = (chosen: ArtView, o: { others?: boolean; landSelected?: boolean; s?: typeof bundOnly; a?: Parameters<typeof facetOptionReasonsFor>[1] } = {}) => {
    const s = o.s ?? bundBgld
    return facetControlsFor({
      chosen,
      others: o.others ?? true,
      landSelected: o.landSelected ?? true,
      standing: facetsStanding({ bund: s.bund, chosen }),
      reasons: facetOptionReasonsFor(s, o.a ?? {}, chosen.begutachtung),
    })
  }

  describe('the controls', () => {
    it('offer one value per question, in the house form', () => {
      const c = controls(ALL_ARTS)
      expect(c.norm.map((o) => o.label)).toEqual(['Alle Arten', 'Gesetze', 'Verordnungen', 'Staatsverträge', 'Andere'])
      expect(c.begutachtung.map((o) => o.label)).toEqual(['Entwurf: mit und ohne', 'Entwurf: mit', 'Entwurf: ohne', 'Entwurf: keiner zugeordnet'])
      expect(c.weg.map((o) => [o.label, o.pressed, o.disabled])).toEqual([['Ministerien', false, false], ['Klubs', false, false], ['Ausschüsse', false, false]])
      // Each kind names its documents on a second line (18.12.2026): Initiativanträge are found by that word.
      expect(c.weg.map((o) => o.hint)).toEqual(['Ministerialentwürfe, Regierungsvorlagen', 'Initiativanträge', 'Ausschussanträge'])
      expect(controls({ ...ALL_ARTS, begutachtung: 'ohne' }, { s: sbgOnly }).weg.map((o) => o.hint)).toEqual(['Entwürfe, Regierungsvorlagen', 'Initiativanträge'])
      // A Land has no Ministerien (maintainer, 18.12.2026): the kind is the Landesregierung's there, in the box, the button and the chip.
      expect(controls({ ...ALL_ARTS, begutachtung: 'ohne' }, { s: sbgOnly }).weg.map((o) => o.label)).toEqual(['Landesregierung', 'Klubs'])
      expect(routeButtonLabelDe(['ministerien', 'klubs'], 'land')).toBe('Eingebracht von: Landesregierung und Klubs')
      expect(activeFilterChips({ status: 'all', gp: '', ministry: '', begutachtung: 'ohne', weg: ['ministerien'], level: 'land' }).find((c) => c.key === 'weg')?.label).toBe('Eingebracht von: Landesregierung')
      // The route is one button in the grammar of „Themen" (18.12.2026), the same words on both levels.
      expect(FACETS_DE.weg.label).toBe('Eingebracht von')
      expect(routeButtonLabelDe([])).toBe('Eingebracht von: alle')
      expect(routeButtonLabelDe(['klubs'])).toBe('Eingebracht von: Klubs')
      expect(routeButtonLabelDe(['klubs', 'ausschuesse'])).toBe('Eingebracht von: Klubs und Ausschüsse')
    })
    it('offer „Andere" only while the view holds one, and „Ohne zugeordneten Entwurf" only with a Land — unless chosen', () => {
      const none = controls(ALL_ARTS, { others: false, landSelected: false })
      expect(none.norm.map((o) => o.value)).not.toContain('andere')
      expect(none.begutachtung.map((o) => o.value)).not.toContain('unzugeordnet')
      expect(controls(V({ norm: 'andere' }), { others: false, landSelected: false }).norm.map((o) => o.value)).toContain('andere')
      expect(controls(V({ begutachtung: 'unzugeordnet' }), { others: false, landSelected: false }).begutachtung.map((o) => o.value)).toContain('unzugeordnet')
    })
    it('disable a value with its reason after its label, and say the long reason as one note', () => {
      const c = controls(V({ begutachtung: 'ohne' }), { s: bgldOnly, landSelected: true })
      expect(c.begutachtung.find((o) => o.value === 'ohne')).toEqual({ value: 'ohne', label: 'Entwurf: ohne – nur für Gesetze des Bundes und Salzburgs feststellbar', disabled: true })
      expect(c.norm.find((o) => o.value === 'staatsvertrag')).toEqual({ value: 'staatsvertrag', label: 'Staatsverträge – nur für den Bund', disabled: true })
      expect(c.norm.find((o) => o.value === 'gesetz')!.disabled).toBe(false)
      expect(facetUnavailableNote('Ohne Entwurf', 'Nur für Gesetze des Bundes und Salzburgs feststellbar'))
        .toBe('„Ohne Entwurf“: nur für Gesetze des Bundes und Salzburgs feststellbar; die Liste ist deshalb nicht danach gefiltert.')
    })
    it('draw no control that cannot apply to the view\'s rows, and drop its value (maintainer, 18.12.2026)', () => {
      // Under a norm that is no law: neither „Entwurf" nor the route nor „Eingebracht von".
      for (const norm of ['verordnung', 'andere', 'staatsvertrag'] as const) {
        expect(facetsStanding({ bund: true, chosen: V({ norm }) }), norm).toEqual({ level: 'bund', begutachtung: false, weg: [], movers: false, afterMoving: false })
        const c = controls(V({ norm }))
        expect([c.begutachtung, c.weg], norm).toEqual([[], []])
      }
      // The Bund's list: every kind; the Klub sets wherever rows carry Klubs, „Mit Entwurf" too (18.12.2026).
      expect(facetsStanding({ bund: true, chosen: ALL_ARTS })).toEqual({ level: 'bund', begutachtung: true, weg: ['ministerien', 'klubs', 'ausschuesse'], movers: true, afterMoving: true })
      expect(facetsStanding({ bund: true, chosen: V({ begutachtung: 'mit' }) }).movers).toBe(true)
      expect(facetsStanding({ bund: true, chosen: ALL_ARTS, eu: true }).afterMoving).toBe(false)
      expect(facetsStanding({ bund: true, chosen: V({ begutachtung: 'unzugeordnet' }) }).movers).toBe(false)
      // Under „Ohne Entwurf" it stands (18.12.2026): the laws from an Antrag carry their Klubs.
      expect(facetsStanding({ bund: true, chosen: V({ begutachtung: 'ohne' }) }).movers).toBe(true)
      // A list of the Länder: the Landesregierung and the Klubs wherever a law norm is chosen (18.12.2026), never a Klub set.
      for (const b of ['', 'mit', 'ohne', 'unzugeordnet'] as const) expect(facetsStanding({ bund: false, chosen: V({ begutachtung: b }) }).weg, b).toEqual(['ministerien', 'klubs'])
      expect(facetsStanding({ bund: false, chosen: V({ norm: 'verordnung' }) }).weg).toEqual([])
      expect(facetsStanding({ bund: false, chosen: V({ begutachtung: 'ohne' }) }).movers).toBe(false)
      expect(controls(V({ begutachtung: 'ohne' }), { s: sbgOnly }).weg.map((w) => [w.value, w.disabled])).toEqual([['ministerien', false], ['klubs', false]])
      // The values of controls that do not stand drop.
      const land = facetsStanding({ bund: false, chosen: V({ weg: ['klubs'] }) })
      expect(coherentStanding(V({ weg: ['klubs', 'ausschuesse'] }), '', land).view).toEqual(V({ weg: ['klubs'] }))
      const ohneSbg = facetsStanding({ bund: false, chosen: V({ begutachtung: 'ohne', weg: ['ausschuesse', 'klubs'] }) })
      expect(coherentStanding(V({ begutachtung: 'ohne', weg: ['klubs', 'ausschuesse'] }), '', ohneSbg).view).toEqual(V({ begutachtung: 'ohne', weg: ['klubs'] }))
      const mit = V({ begutachtung: 'mit', weg: ['klubs'] })
      expect(coherentStanding(mit, 'NEOS,ÖVP,SPÖ', facetsStanding({ bund: true, chosen: mit })).movers).toBe('NEOS,ÖVP,SPÖ')
      const ia = V({ weg: ['klubs'] })
      expect(coherentStanding(ia, 'NEOS,ÖVP,SPÖ', facetsStanding({ bund: true, chosen: ia })).movers).toBe('NEOS,ÖVP,SPÖ')
    })
    it('leave standing under a value of „Gesetzestext seit der Einbringung" the Antrag rows alone, as the row rule does (`rowKindsStanding`)', () => {
      expect([...rowKindsStanding('')].sort()).toEqual(['antrag', 'land', 'landAntrag', 'law', 'me', 'ris', 'treaty', 'vorlage'])
      for (const value of ['neu', 'geaendert', 'unveraendert'] as const) expect([...rowKindsStanding(value)], value).toEqual(['antrag'])
    })
    it('draw „Gesetzestext seit der Einbringung" only on the Bund\'s list where Antrag rows can stand (18.12.2026)', () => {
      const bundStanding = (chosen: ArtView) => facetsStanding({ bund: true, chosen }).afterMoving
      expect(bundStanding(ALL_ARTS)).toBe(true)
      expect(bundStanding(V({ norm: 'gesetz' }))).toBe(true)
      expect(bundStanding(V({ weg: ['klubs'] }))).toBe(true)
      expect(bundStanding(V({ weg: ['ministerien', 'klubs'] }))).toBe(true)
      expect(bundStanding(V({ begutachtung: 'ohne' }))).toBe(true)
      expect(bundStanding(V({ begutachtung: 'ohne', weg: ['klubs'] }))).toBe(true)
      // „Mit Entwurf": an Antrag that carries a draft's text is that draft's row.
      expect(bundStanding(V({ begutachtung: 'mit' }))).toBe(false)
      expect(bundStanding(V({ begutachtung: 'unzugeordnet' }))).toBe(false)
      // A committee's motion carries the line too (22.12.2026).
      expect(bundStanding(V({ weg: ['ministerien', 'ausschuesse'] }))).toBe(true)
      expect(bundStanding(V({ begutachtung: 'ohne', weg: ['ausschuesse'] }))).toBe(true)
      expect(bundStanding(V({ weg: ['ministerien'] }))).toBe(false)
      expect(bundStanding(V({ begutachtung: 'ohne', weg: ['ministerien'] }))).toBe(false)
      for (const norm of ['verordnung', 'andere', 'staatsvertrag'] as const) expect(bundStanding(V({ norm })), norm).toBe(false)
      // Never on a list of the Länder.
      expect(facetsStanding({ bund: false, chosen: ALL_ARTS }).afterMoving).toBe(false)
      expect(facetsStanding({ bund: false, chosen: V({ begutachtung: 'ohne', weg: ['klubs'] }) }).afterMoving).toBe(false)
      // Its value drops where it does not stand, and stays where it does.
      const land = facetsStanding({ bund: false, chosen: ALL_ARTS })
      expect(coherentStanding(ALL_ARTS, '', land, 'neu').afterMoving).toBe('')
      const mit = V({ begutachtung: 'mit' })
      expect(coherentStanding(mit, '', facetsStanding({ bund: true, chosen: mit }), 'neu').afterMoving).toBe('')
      expect(coherentStanding(ALL_ARTS, '', facetsStanding({ bund: true, chosen: ALL_ARTS }), 'neu').afterMoving).toBe('neu')
      // Without a value, nothing changes.
      expect(coherentStanding(ALL_ARTS, '', facetsStanding({ bund: true, chosen: ALL_ARTS })).afterMoving).toBe('')
    })
    it('keep a chip that cannot apply for a reason of the data dashed, its reason for a screen reader', () => {
      const c = controls(V({ begutachtung: 'mit', weg: ['klubs'] }), { s: bundOnly, a: { gp: 'XX' } })
      expect(c.weg.find((w) => w.value === 'klubs')).toMatchObject({ disabled: true, pressed: true, reason: ANTRAG_ROUTE_UNAVAILABLE })
      // Salzburg's „Ohne Entwurf" still being read and asked no more: its chips stand, dashed.
      const waiting = controls(V({ begutachtung: 'ohne' }), { s: sbgOnly, a: { sbgLaws: { state: 'unavailable' } } })
      expect(waiting.weg.map((w) => w.reason)).toEqual([null, null])
    })
  })

  describe('the nouns of the rows', () => {
    it('say one kind by its own word and a mix as „Einträge", one number — never an Antrag an Entwurf (18.12.2026)', () => {
      const k = (o: Partial<Parameters<typeof rowNounDe>[0]>) => ({ drafts: 0, motions: 0, vorlagen: 0, treaties: 0, laws: 0, ...o })
      expect(rowNounDe(k({ drafts: 222 }), 'dat')).toEqual(['Entwurf', 'Entwürfen'])
      expect(rowNounDe(k({ motions: 9 }), 'dat')).toEqual(['Antrag', 'Anträgen'])
      expect(rowNounDe(k({ laws: 51 }), 'dat')).toEqual(['Gesetz', 'Gesetzen'])
      expect(rowNounDe(k({ treaties: 31 }), 'dat')).toEqual(['Staatsvertrag', 'Staatsverträgen'])
      expect(rowNounDe(k({ vorlagen: 2 }), 'nom')).toEqual(['Regierungsvorlage', 'Regierungsvorlagen'])
      expect(rowNounDe(k({ drafts: 8, motions: 196 }), 'nom')).toEqual(['Eintrag', 'Einträge'])
      expect(rowNounDe(k({ drafts: 400, laws: 108 }), 'dat')).toEqual(['Eintrag', 'Einträgen'])
      expect(rowNounDe(k({}), 'nom')).toEqual(['Entwurf', 'Entwürfe'])
      expect(rowTotal(k({ drafts: 400, motions: 196, laws: 47, treaties: 31 }))).toBe(674)
    })
  })

  describe('the address', () => {
    it('reads the three parameters, the routes repeated, in their order, repeats dropped', () => {
      expect(viewOf({ norm: 'gesetz', begutachtung: 'mit', wer: ['ausschuesse', 'klubs', 'ausschuesse'] }))
        .toEqual({ norm: 'gesetz', begutachtung: 'mit', weg: ['klubs', 'ausschuesse'] })
      expect(draftUrlQuery({ ...draftFiltersFromQuery({}), weg: ['klubs'] })).toEqual({ wer: 'klubs' })
      expect(draftUrlQuery({ ...draftFiltersFromQuery({}), weg: ['klubs', 'ministerien'] })).toEqual({ wer: ['ministerien', 'klubs'] })
      expect(viewOf({ begutachtung: 'MIT' })).toEqual(ALL_ARTS)
      expect(viewOf({ begutachtung: ['mit', 'ohne'] }).begutachtung).toBe('mit')
    })
    it('drops „Entwurf" and the route under a norm that is no law, and says so by rewriting the address', () => {
      const f = draftFiltersFromQuery({ norm: 'verordnung', begutachtung: 'mit', wer: 'ministerien' })
      expect([f.norm, f.begutachtung, f.weg]).toEqual(['verordnung', '', []])
      expect(draftUrlQuery(f)).toEqual({ norm: 'verordnung' })
      expect(coherentView(V({ norm: 'staatsvertrag', begutachtung: 'ohne', weg: ['klubs'] }))).toEqual(V({ norm: 'staatsvertrag' }))
    })
    it('translates every old address to the view it meant, a mismatched pair as the old select read it', () => {
      const cases: [Record<string, string>, ArtView][] = [
        [{}, ALL_ARTS],
        [{ begutachtung: 'mit' }, V({ begutachtung: 'mit' })],
        [{ art: 'gesetz' }, V({ norm: 'gesetz', begutachtung: 'mit' })],
        [{ art: 'ministerialentwurf' }, V({ norm: 'gesetz', begutachtung: 'mit' })],
        [{ begutachtung: 'mit', art: 'gesetz' }, V({ norm: 'gesetz', begutachtung: 'mit' })],
        [{ art: 'als-antrag' }, V({ begutachtung: 'mit', weg: ['klubs'] })],
        [{ art: 'als-ausschussantrag' }, V({ begutachtung: 'mit', weg: ['ausschuesse'] })],
        [{ art: 'verordnung' }, V({ norm: 'verordnung' })],
        [{ art: 'andere' }, V({ norm: 'andere' })],
        [{ begutachtung: 'ohne' }, V({ begutachtung: 'ohne' })],
        [{ begutachtung: 'ohne', art: 'vorlage' }, V({ begutachtung: 'ohne', weg: ['ministerien'] })],
        [{ begutachtung: 'ohne', art: 'antrag' }, V({ begutachtung: 'ohne', weg: ['klubs'] })],
        [{ begutachtung: 'ohne', art: 'ausschussantrag' }, V({ begutachtung: 'ohne', weg: ['ausschuesse'] })],
        [{ begutachtung: 'ohne', art: 'landesgesetz' }, V({ begutachtung: 'unzugeordnet' })],
        [{ art: 'initiativantraege' }, V({ weg: ['klubs'] })],
        [{ art: 'staatsvertraege' }, V({ norm: 'staatsvertrag' })],
        // Mismatched pairs (`coherentArt` until 18.12.2026).
        [{ begutachtung: 'ohne', art: 'gesetz' }, V({ begutachtung: 'ohne' })],
        [{ begutachtung: 'ohne', art: 'andere' }, V({ begutachtung: 'ohne' })],
        [{ begutachtung: 'mit', art: 'vorlage' }, V({ begutachtung: 'mit' })],
        [{ begutachtung: 'mit', art: 'staatsvertraege' }, V({ begutachtung: 'mit' })],
        [{ art: 'vorlage' }, ALL_ARTS],
        [{ art: 'landesgesetz' }, ALL_ARTS],
        [{ art: 'quatsch' }, ALL_ARTS],
      ]
      for (const [old, view] of cases) {
        expect(viewOf(old), JSON.stringify(old)).toEqual(view)
        expect(viewOfOldAddress(old.art, old.begutachtung), JSON.stringify(old)).toEqual(view)
        // Written back in the new parameters, never `art`.
        expect(draftUrlQuery(draftFiltersFromQuery(old)).art).toBeUndefined()
      }
      // An old address wins over new parameters beside it: it is read whole.
      expect(viewOf({ art: 'verordnung', norm: 'gesetz' })).toEqual(V({ norm: 'verordnung' }))
    })
    it('asks the draft halves for the instrument kind, by the norm alone', () => {
      expect(draftKindArt('')).toBe('')
      expect(draftKindArt('gesetz')).toBe('gesetz')
      expect(draftKindArt('andere')).toBe('unbestimmt')
      expect(draftKindArt('staatsvertrag')).toBe('')
    })
  })

  describe('which rows a view holds (the oracle holds every old option; here the new combinations)', () => {
    it('„Gesetze" alone: every law row — drafts of laws, Vorlagen, laws — none of another norm', () => {
      const g = V({ norm: 'gesetz' })
      expect(viewAdmitsDraft(g, 'gesetz')).toBe(true)
      expect(viewAdmitsDraft(g, 'verordnung')).toBe(false)
      expect(viewAdmitsOpenVorlage(g, 'none')).toBe(true)
      expect(viewAdmitsBundLaw(g, 'antrag')).toBe(true)
      expect(viewAdmitsLandLaw(g, { begutachtung: { kind: 'silent', reason: 'register-reach' }, registerCovers: false, route: null })).toBe(true)
      expect(treatyRowsOf(g)).toBe(false)
    })
    it('a kind alone: the rows of that kind, with or without a draft; a row of no kind matches none (18.12.2026)', () => {
      const rv = V({ weg: ['ministerien'] })
      // Every Ministerialentwurf is a ministry's, whatever became of it.
      expect(viewAdmitsMinisterialentwurf(rv, { active: false, chain: { rvCitation: '5 d.B.' } })).toBe(true)
      expect(viewAdmitsMinisterialentwurf(rv, { active: false, chain: { rvCitation: null, motionCitation: '1/A' } })).toBe(true)
      expect(viewAdmitsOpenVorlage(rv, 'unknown', 'regierungsvorlage')).toBe(true)
      expect(viewAdmitsOpenVorlage(rv, 'none', 'ausschussantrag')).toBe(false)
      expect(viewAdmitsOpenVorlage(rv, 'none', 'bundesratsantrag')).toBe(false)
      expect(viewAdmitsBundLaw(rv, 'rv')).toBe(true)
      expect(viewAdmitsBundLaw(rv, 'bundesratsantrag')).toBe(false)
      expect(viewAdmitsDraft(rv, 'gesetz')).toBe(true)
      expect(treatyRowsOf(rv)).toBe(true)
      // A Ministerium narrows „Ministerien" alone: a Vorlage and a law carry none.
      expect(viewAdmitsOpenVorlage(rv, 'unknown', 'regierungsvorlage', 'BMF')).toBe(false)
      expect(viewAdmitsBundLaw(rv, 'rv', 'withoutDraft', 'BMF')).toBe(false)
      const aa = V({ weg: ['ausschuesse'] })
      expect(viewAdmitsOpenVorlage(aa, 'unknown', 'ausschussantrag')).toBe(true)
      expect(viewAdmitsMinisterialentwurf(aa, { active: false, chain: { rvCitation: null, motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' } })).toBe(true)
      expect(viewAdmitsMinisterialentwurf(aa, { active: false, chain: { rvCitation: '5 d.B.' } })).toBe(false)
      expect(viewAdmitsDraft(aa, 'gesetz')).toBe(false)
      expect(antragRowsOf(aa, 'initiativantrag')).toBe(false)
      expect(treatyRowsOf(aa)).toBe(false)
    })
    it('two routes mean either: the union of the two views', () => {
      const both = V({ weg: ['klubs', 'ausschuesse'] })
      expect(antragRowsOf(both, 'initiativantrag')).toBe(true)
      expect(viewAdmitsOpenVorlage(both, 'unknown', 'ausschussantrag')).toBe(true)
      expect(viewAdmitsBundLaw(both, 'ausschussantrag')).toBe(true)
      // The law an Initiativantrag became is admitted; its row is the Antrag's (`joinAntragLaws`).
      expect(viewAdmitsBundLaw(both, 'antrag')).toBe(true)
    })
    it('„Ohne zugeordneten Entwurf" holds a Land\'s law by the register\'s reach, never the plain „Landesgesetz"', () => {
      const u = UNZUGEORDNET_VIEW
      expect(viewAdmitsLandLaw(u, { begutachtung: { kind: 'consulted', by: 'heading' }, registerCovers: true, route: null })).toBe(true)
      expect(viewAdmitsLandLaw(u, { begutachtung: { kind: 'silent', reason: 'register-reach' }, registerCovers: false, route: null })).toBe(false)
      expect(viewAdmitsBundLaw(u, 'rv')).toBe(false)
      expect(viewAdmitsOpenVorlage(u, 'none')).toBe(false)
    })
    it('counts an open committee\'s motion as what it is, never as a Regierungsvorlage', () => {
      const line = draftCountLineDe({
        me: null,
        vorlagen: [{ kind: 'ausschussantrag', consultation: { kind: 'unknown' } }, { kind: 'regierungsvorlage', consultation: { kind: 'none' } }],
        ris: null,
        laterStationsOnly: false,
      }).shown
      expect(line).toBe('1 Regierungsvorlage ohne Begutachtung · 1 Ausschussantrag')
    })
    it('says an empty list in the noun of what the view holds', () => {
      const zero = (view: ArtView) => draftCountLineDe({ me: 0, vorlagen: [], ris: null, laterStationsOnly: false, view }).shown
      expect(zero(ALL_ARTS)).toBe('0 Entwürfe')
      expect(zero(V({ begutachtung: 'mit' }))).toBe('0 Entwürfe')
      expect(zero(V({ norm: 'gesetz', begutachtung: 'mit' }))).toBe('0 Gesetzesentwürfe')
      expect(zero(V({ begutachtung: 'mit', weg: ['klubs'] }))).toBe('0 Gesetzesentwürfe')
      expect(zero(V({ norm: 'verordnung' }))).toBe('0 Verordnungsentwürfe')
      expect(zero(V({ norm: 'andere' }))).toBe('0 andere Entwürfe')
      expect(zero(V({ norm: 'staatsvertrag' }))).toBe('0 Staatsverträge')
      expect(zero(V({ begutachtung: 'ohne', weg: ['ministerien'] }))).toBe('0 Regierungsvorlagen')
      expect(zero(V({ weg: ['ministerien'] }))).toBe('0 Entwürfe')
      expect(zero(V({ weg: ['klubs'] }))).toBe('0 Initiativanträge')
      expect(zero(V({ weg: ['klubs', 'ausschuesse'] }))).toBe('0 Anträge')
      expect(zero(UNZUGEORDNET_VIEW)).toBe('0 Landesgesetze')
    })
  })

  describe('availability, known before a value is chosen', () => {
    const reasons = (s: FacetSources, a: Parameters<typeof facetReasonsFor>[1] = {}, b: ArtView['begutachtung'] = '') => facetReasonsFor(s, a, b)
    it('disables from the sources alone, without any answer', () => {
      expect(reasons(bgldOnly).norm).toEqual({ andere: 'nur für Entwürfe des Bundes', staatsvertrag: 'nur für den Bund' })
      expect(reasons(bgldOnly).begutachtung).toEqual({ ohne: 'Nur für Gesetze des Bundes und Salzburgs feststellbar', unzugeordnet: null })
      expect(reasons(bundOnly).begutachtung.unzugeordnet).toBe('nur für Gesetze der Länder')
      expect(reasons(bundOnly).norm).toEqual({ andere: null, staatsvertrag: null })
      expect(reasons(sbgOnly).begutachtung.ohne).toBeNull()
      // Whatever an answer says, a source-only reason stays the reason.
      expect(reasons(bgldOnly, { landLawsFailed: true }).begutachtung.ohne).toBe('Nur für Gesetze des Bundes und Salzburgs feststellbar')
    })
    it('keeps „Ohne Entwurf" enabled while its answer is pending, and disables it once the answer says so', () => {
      for (const s of [bundOnly, sbgOnly, bundBgld]) expect(reasons(s).begutachtung.ohne).toBeNull()
      expect(reasons(bundOnly, { bundLaws: null }).begutachtung.ohne).toBeNull()
      expect(reasons(bundOnly, { bundLaws: { available: true, gap: null } }).begutachtung.ohne).toBeNull()
      expect(reasons(bundOnly, { bundLaws: { available: false, gap: 'unlinked' } }).begutachtung.ohne).toBe(begutachtungGapReason('unlinked'))
      expect(reasons(bundOnly, { bundLaws: { available: false, gap: 'beforeSource', coversFrom: '2004-01-01' } }).begutachtung.ohne).toMatch(/^Das Bundesgesetzblatt steht im RIS erst ab 2004\./)
      expect(reasons(bundOnly, { bundLawsFailed: true }).begutachtung.ohne).toBe(begutachtungGapReason('unread'))
      // Where the Bund is a source, Salzburg's answer decides nothing.
      expect(reasons({ bund: true, landsApply: true, ohneLandsApply: true }, { sbgLaws: { state: 'unavailable' } }).begutachtung.ohne).toBeNull()
      expect(reasons(sbgOnly, { sbgLaws: { state: 'ok', statements: 'complete' } }).begutachtung.ohne).toBeNull()
      expect(reasons(sbgOnly, { sbgLaws: { state: 'unavailable' } }).begutachtung.ohne).toBe(begutachtungGapReason('unread'))
      expect(reasons(sbgOnly, { landLawsFailed: true }).begutachtung.ohne).toBe(begutachtungGapReason('unread'))
      // Not asked again: said as what the count line says (22.12.2026).
      expect(reasons(sbgOnly, { sbgLaws: { state: 'ok', statements: 'pending' } }).begutachtung.ohne).toBe(begutachtungGapReason('unread'))
    })
    it('keeps it enabled while the page will ask again, and lets the last answer decide (15.11.2026)', () => {
      for (const gap of ['pending', 'unread'] as const) {
        expect(reasons(bundOnly, { bundLaws: { available: false, gap }, bundLawsRetrying: true }).begutachtung.ohne, gap).toBeNull()
        // The last answer: `pending` after the last retry is no promise any more (22.12.2026).
        expect(reasons(bundOnly, { bundLaws: { available: false, gap }, bundLawsRetrying: false }).begutachtung.ohne, gap).toBe(begutachtungGapReason('unread'))
      }
      expect(reasons(sbgOnly, { sbgLaws: { state: 'ok', statements: 'pending' }, sbgLawsRetrying: false }).begutachtung.ohne).toBe(begutachtungGapReason('unread'))
      expect(reasons(sbgOnly, { sbgLaws: { state: 'ok', statements: 'pending' }, sbgLawsRetrying: true }).begutachtung.ohne).toBeNull()
      expect(reasons(sbgOnly, { sbgLaws: { state: 'unavailable' }, sbgLawsRetrying: true }).begutachtung.ohne).toBe(begutachtungGapReason('unread'))
      expect(reasons(bundOnly, { bundLawsFailed: true, bundLawsRetrying: true }).begutachtung.ohne).toBe(begutachtungGapReason('unread'))
    })
    it('says „gerade nicht abrufbar" once the retries ran out, never „gleich verfügbar" (22.12.2026)', () => {
      const note = (a: Parameters<typeof facetReasonsFor>[1], s = bundOnly) =>
        facetUnavailableNote(FACETS_DE.begutachtung.options.ohne, reasons(s, a).begutachtung.ohne!)
      const said = '„Ohne Entwurf“: gerade nicht abrufbar; die Liste ist deshalb nicht danach gefiltert.'
      expect(note({ bundLaws: { available: false, gap: 'pending' }, bundLawsRetrying: false })).toBe(said)
      expect(note({ sbgLaws: { state: 'ok', statements: 'pending' }, sbgLawsRetrying: false }, sbgOnly)).toBe(said)
      expect(begutachtungGapReason('unread')).toBe(GAP_LEAD_DE.unavailable)
    })
    it('words the same reasons short for the option labels', () => {
      const short = (a: Parameters<typeof facetOptionReasonsFor>[1]) => facetOptionReasonsFor(bundOnly, a, '').begutachtung.ohne
      expect(short({ bundLawsFailed: true })).toBe('gerade nicht abrufbar')
      expect(short({ bundLaws: { available: false, gap: 'unlinked' } })).toBe('für diese GP nicht erfasst')
      expect(short({ bundLaws: { available: false, gap: 'beforeSource', coversFrom: '2004-01-01' } })).toBe('erst ab 2004 prüfbar')
      expect(short({ bundLaws: { available: false, gap: 'pending' } })).toBe('gerade nicht abrufbar')
      expect(begutachtungGapShort('beforeSource')).toBe('für diese GP nicht prüfbar')
    })
    it('gives the route under „Mit Entwurf" the reasons of a draft\'s route: the table\'s periods, the chains, the live match', () => {
      expect(ANTRAG_ROUTE_UNAVAILABLE).toBe('nur für die XXVI. bis XXVIII. GP erfasst')
      for (const gp of ['XXVI', 'XXVII', 'XXVIII']) expect(reasons(bundOnly, { gp }, 'mit').weg.klubs, gp).toBeNull()
      for (const gp of ['XXV', 'XX', 'XXIX']) expect(reasons(bundOnly, { gp }, 'mit').weg.klubs, gp).toBe(ANTRAG_ROUTE_UNAVAILABLE)
      expect(reasons(bundOnly, { gp: '' }, 'mit').weg.klubs).toBeNull()
      expect(reasons(bundOnly, { gp: 'XXVII', chainsMissing: true }, 'mit').weg.klubs).toBe(begutachtungGapReason('unread'))
      expect(reasons(bundOnly, { gp: 'XXVIII', currentGp: 'XXVIII' }, 'mit').weg.ausschuesse).toBeNull()
      expect(reasons(bundOnly, { gp: 'XXVII', currentGp: 'XXVIII' }, 'mit').weg.ausschuesse).toBe(COMMITTEE_ROUTE_UNAVAILABLE)
      const unfinished = { gp: 'XXVIII', currentGp: 'XXVIII', routesUnfinished: true }
      // The match still running: the list does not ask again, so no promise (22.12.2026).
      expect(reasons(bundOnly, unfinished, 'mit').weg.ausschuesse).toBe(GAP_LEAD_DE.unavailable)
      expect(reasons(bundOnly, unfinished, 'mit').weg.klubs).toBe(GAP_LEAD_DE.unavailable)
      expect(facetOptionReasonsFor(bundOnly, unfinished, 'mit').weg.ausschuesse).toBe('gerade nicht abrufbar')
      expect(facetOptionReasonsFor(bundOnly, unfinished, 'mit').weg.klubs).toBe('gerade nicht abrufbar')
      expect(appliedViewOf({ norm: '', begutachtung: 'mit', weg: ['klubs'] }, (b) => reasons(bundOnly, unfinished, b)).notes)
        .toEqual(['„Klubs“: gerade nicht abrufbar; die Liste ist deshalb nicht danach gefiltert.'])
      // „Ministerien" holds every draft, whatever its route: no reason (18.12.2026).
      expect(reasons(bundOnly, unfinished, 'mit').weg.ministerien).toBeUndefined()
      expect(reasons(bundOnly, { chainsMissing: true }, 'mit').weg.ministerien).toBeUndefined()
      // Outside „Mit Entwurf" the rows that carry a route are items of their own: no such reason.
      expect(reasons(bundOnly, { gp: 'XX', chainsMissing: true }, '').weg).toEqual({})
      expect(reasons(bundOnly, { gp: 'XX', chainsMissing: true }, 'ohne').weg).toEqual({})
    })
    it('offers a Land\'s routes wherever its laws carry one (18.12.2026): „Klubs" not for drafts, nor where RIS names no route', () => {
      for (const b of ['', 'ohne', 'unzugeordnet'] as const) {
        expect(reasons({ ...sbgOnly, routeLandsApply: true }, {}, b).weg, b).toEqual({ klubs: null, ausschuesse: 'nur für Gesetze des Bundes' })
      }
      expect(reasons({ ...sbgOnly, routeLandsApply: true }, {}, 'mit').weg.klubs).toBe('bei Entwürfen der Länder nicht erfasst')
      expect(reasons({ ...bgldOnly, routeLandsApply: false }, {}, '').weg.klubs).toBe('im RIS nicht angegeben')
    })
    it('steps back each value that cannot apply alone, with one note each, the route by the „Entwurf" that applies', () => {
      const under = (s: FacetSources, a: Parameters<typeof facetReasonsFor>[1] = {}) => (b: ArtView['begutachtung']) => facetReasonsFor(s, a, b)
      // „Ohne Entwurf" unread: the route stays applied.
      const r1 = appliedViewOf(V({ begutachtung: 'ohne', weg: ['ministerien'] }), under(bundOnly, { bundLawsFailed: true }))
      expect(r1.view).toEqual(V({ weg: ['ministerien'] }))
      expect(r1.notes).toEqual(['„Ohne Entwurf“: gerade nicht abrufbar; die Liste ist deshalb nicht danach gefiltert.'])
      // On a Länder list without Salzburg: „Ohne Entwurf" steps back alone, „Klubs" stays (18.12.2026).
      const r2 = appliedViewOf(V({ begutachtung: 'ohne', weg: ['klubs'] }), under({ ...bgldOnly, routeLandsApply: true }), 'land')
      expect(r2.view).toEqual(V({ weg: ['klubs'] }))
      expect(r2.notes).toHaveLength(1)
      // „Mit Entwurf" with a period the table does not cover: the chip alone.
      const r3 = appliedViewOf(V({ begutachtung: 'mit', weg: ['klubs'] }), under(bundOnly, { gp: 'XX' }))
      expect(r3.view).toEqual(V({ begutachtung: 'mit' }))
      expect(r3.notes).toEqual(['„Klubs“: nur für die XXVI. bis XXVIII. GP erfasst; die Liste ist deshalb nicht danach gefiltert.'])
      expect(appliedViewOf(V({ norm: 'andere' }), under(sbgOnly)).view).toEqual(ALL_ARTS)
      expect(appliedViewOf(V({ norm: 'gesetz', weg: ['klubs'] }), under(bundOnly)).notes).toEqual([])
    })
    it('asks under every view for the answers availability needs — and the open Vorlagen only where they are rows', () => {
      for (const v of [V({ begutachtung: 'mit' }), V({ norm: 'gesetz', begutachtung: 'mit' }), V({ norm: 'verordnung' }), V({ norm: 'andere' })]) {
        expect(withoutDraftRequests(v, bundBgld)).toEqual({ vorlagen: false, bundLaws: true, landLaws: false })
        expect(withoutDraftRequests(v, sbgOnly)).toEqual({ vorlagen: false, bundLaws: false, landLaws: true })
        expect(withoutDraftRequests(v, bgldOnly)).toEqual({ vorlagen: false, bundLaws: false, landLaws: false })
      }
      expect(withoutDraftRequests(ALL_ARTS, bundBgld)).toEqual({ vorlagen: true, bundLaws: true, landLaws: true })
      // „Mit Entwurf" and the norms that are no law show no row without a draft, whatever the answers do.
      for (const v of [V({ begutachtung: 'mit' }), V({ norm: 'verordnung' }), V({ norm: 'staatsvertrag' })]) {
        expect(withoutDraftRowsOf(v)).toEqual({ vorlagen: false, bundLaws: false, landLaws: false })
      }
      // „Ohne Entwurf" may step back: it asks what the view shows without it.
      for (const v of [V({ begutachtung: 'ohne' }), UNZUGEORDNET_VIEW, V({ begutachtung: 'ohne', weg: ['ministerien'] })]) {
        expect(withoutDraftRequests(v, bundBgld)).toEqual({ vorlagen: true, bundLaws: true, landLaws: true })
      }
    })
  })

  describe('a draft\'s route', () => {
    it('the table\'s carrying paths are rows of the chip „Initiativantrag" under „Mit Entwurf" — the inference the row states', () => {
      const mit = V({ begutachtung: 'mit', weg: ['klubs'] })
      for (const [gp, byInr] of Object.entries(ANTRAG_PATHS)) {
        for (const inr of Object.keys(byInr).map(Number)) {
          const path = antragPathFor(gp, inr)
          const row = { active: false, chain: carriesDraft(path) ? { motionCitation: path.motion.citation, rvCitation: null } : { rvCitation: null } }
          expect(viewAdmitsMinisterialentwurf(mit, row), `${gp}/${inr}`).toBe(carriesDraft(path))
        }
      }
    })
    it('names every route a draft\'s row names, a Vorlage and an Antrag at once included', () => {
      // „Ministerien" always (18.12.2026): every draft is a ministry's.
      expect(routesOfMinisterialentwurf({ active: false, chain: { rvCitation: '80 d.B.', motionCitation: '416/A' } })).toEqual(['ministerien', 'klubs'])
      expect(routesOfMinisterialentwurf({ active: false, chain: { rvCitation: null, motionCitation: '684 d.B.', motionRoute: 'ausschussantrag' } })).toEqual(['ministerien', 'ausschuesse'])
      expect(routesOfMinisterialentwurf({ active: true, chain: { rvCitation: null, motionCitation: '1/A' } })).toEqual(['ministerien'])
      expect(routesOfMinisterialentwurf({ active: false })).toEqual(['ministerien'])
    })
  })

  describe('the full text', () => {
    const me = { kind: 'draft', draft: { active: false, chain: null } } as unknown as BegutSearchEntry
    const ris = (kind: RisConsultationKind) => ({ kind: 'ris', consultation: { kind } }) as BegutSearchEntry
    it('searches under every view but those whose rows it cannot reach', () => {
      expect(fullTextAdmitsView(ALL_ARTS)).toBe(true)
      expect(fullTextAdmitsView(UNZUGEORDNET_VIEW)).toBe(false)
      expect(fullTextAdmitsView(V({ begutachtung: 'ohne', weg: ['klubs'] }))).toBe(false)
      expect(fullTextAdmitsView(V({ begutachtung: 'ohne', weg: ['klubs', 'ministerien'] }))).toBe(true)
      expect(fullTextAdmitsView(V({ weg: ['ausschuesse'] }))).toBe(true)
    })
    it('cuts the hits by kind as the list does', () => {
      const hits = (v: ArtView) => [me, ris('gesetz'), ris('verordnung'), ris('unbestimmt')].map((e) => viewAdmitsSearchHit(v, e))
      expect(hits(ALL_ARTS)).toEqual([true, true, true, true])
      expect(hits(V({ begutachtung: 'mit' }))).toEqual([true, true, true, true])
      expect(hits(V({ norm: 'gesetz', begutachtung: 'mit' }))).toEqual([true, true, false, false])
      expect(hits(V({ norm: 'verordnung' }))).toEqual([false, false, true, false])
      expect(hits(V({ norm: 'andere' }))).toEqual([false, false, false, true])
      expect(hits(V({ weg: ['klubs'] }))).toEqual([false, false, false, false])
    })
  })
})

describe('the list\'s Land notes (14.11.2026)', () => {
  it('names the Länder that cannot answer „Alle ohne Entwurf"', () => {
    expect(ohneSilentNoteDe([])).toBeNull()
    expect(ohneSilentNoteDe(['noe'])).toBe('Nicht veröffentlicht: ob ein Landesgesetz ohne Entwurf entstand, für Niederösterreich. Die Landesgesetze dieses Landes stehen hier nicht.')
    expect(ohneSilentNoteDe(['noe', 'w'])).toMatch(/für die Länder Niederösterreich und Wien\. Die Landesgesetze dieser Länder/)
  })
  it('counts the laws beyond the register\'s reach', () => {
    expect(registerReachNote({})).toBeNull()
    expect(registerReachNote({ w: 3 })).toBe('3 Landesgesetze Wiens stehen hier nicht: Das Register reicht nicht weit genug zurück, um einen Entwurf auszuschließen.')
    expect(registerReachNote({ noe: 1, ktn: 2 })).toMatch(/^3 Landesgesetze der Länder /)
  })
  it('says the laws whose „ohne Begutachtung" could not be read instead of dropping them (15.11.2026)', () => {
    const law = (reason: 'unread' | 'pending' | 'budget' | null, route: 'vorlage' | 'antrag' | null = 'vorlage') => ({
      land: 'sbg' as const,
      begutachtung: reason ? { kind: 'silent' as const, reason } : { kind: 'none' as const },
      registerCovers: false,
      route: route ? { kind: route } : null,
    })
    const laws = [law('unread'), law('pending', 'antrag'), law('budget'), law(null), law('unread', null)]
    // „Alle ohne Entwurf": both unread ones and the pending one; a decided law or a method's silence is no gap.
    const ohne = (weg: ArtView['weg'] = []) => ({ ...ALL_ARTS, begutachtung: 'ohne' as const, weg })
    expect(ohneUnreadCounts(ohne(), laws)).toEqual({ sbg: 3 })
    // Vorlagen and Anträge: the route still decides.
    expect(ohneUnreadCounts(ohne(['ministerien']), laws)).toEqual({ sbg: 1 })
    expect(ohneUnreadCounts(ohne(['klubs']), laws)).toEqual({ sbg: 1 })
    // Not where every law is a row, nor under the register's value.
    for (const v of [ALL_ARTS, { ...ALL_ARTS, norm: 'gesetz' as const, begutachtung: 'mit' as const }, UNZUGEORDNET_VIEW]) expect(ohneUnreadCounts(v, laws)).toEqual({})
    expect(ohneUnreadNoteDe({})).toBeNull()
    expect(ohneUnreadNoteDe({ sbg: 1 })).toBe('Gerade nicht abrufbar: ob es eine Begutachtung gab, bei 1 Landesgesetz des Landes Salzburg, das deshalb hier nicht steht.')
    expect(ohneUnreadNoteDe({ sbg: 3 })).toBe('Gerade nicht abrufbar: ob es eine Begutachtung gab, bei 3 Landesgesetzen des Landes Salzburg, die deshalb hier nicht stehen.')
  })
  it('says the incomplete Länder in one line, linked to their own lists — and nothing with only complete ones', () => {
    expect(listCoverageParts(['bgld', 'sbg'])).toBeNull()
    // Oberösterreich dates 14 of its old Verordnungsentwürfe by nothing (26.12.2026): counted beside its name where the list is cut by a period.
    expect(listCoverageParts(['bgld', 'sbg', 'ooe'])!.map((p) => p.text).join('')).toBe('Nicht vollständig in der Liste: Oberösterreich.')
    expect(listCoverageParts(['bgld', 'ooe', 'w'], { ooe: 14 })!.map((p) => p.text).join('')).toBe('Nicht vollständig in der Liste: Oberösterreich (14 Entwürfe ohne Datum stehen in keinem Zeitraum) und Wien.')
    expect(listCoverageParts([])).toBeNull()
    // Kärnten's drafts are not read (24.12.2026), nor Tirol's Gesetzesentwürfe (26.12.2026): each has a sentence of its own, never a name here.
    const parts = listCoverageParts(['sbg', 'w', 'ktn', 't', 'noe'], { ktn: 27 })!
    expect(parts.map((p) => p.text).join('')).toBe('Nicht vollständig in der Liste: Wien und Niederösterreich.')
    expect(parts.filter((p) => p.href).map((p) => p.href)).toEqual(['/laender/wien', '/laender/niederoesterreich'])
    expect(listCoverageParts(['ktn', 't'])).toBeNull()
    // Its live count of undated drafts, as the line says it once they are read again.
    expect(coverageParts(['t', 'ktn', 'noe'], 'Nicht vollständig in der Liste: ', { ktn: 27 }).map((p) => p.text).join(''))
      .toBe('Nicht vollständig in der Liste: Tirol, Kärnten (27 Entwürfe ohne Datum stehen in keinem Zeitraum) und Niederösterreich.')
  })
  it('says what the list of one Land lacks instead of naming the Land (23.12.2026)', () => {
    expect(oneLandGapsDe(['w'])).toEqual([expect.stringMatching(/^Nicht veröffentlicht: ältere Entwürfe\. Wien nimmt/)])
    // A sentence per owner of the gap (26.12.2026).
    expect(oneLandGapsDe(['vbg'])).toEqual([
      expect.stringMatching(/^Nicht veröffentlicht: Gesetzesentwürfe aus Vorarlberg, deren Vorhaben länger abgeschlossen ist\./),
      expect.stringMatching(/^Nicht im Monitor: Verordnungsentwürfe aus Vorarlberg\./),
    ])
    // Not read since 24.12. and 26.12.2026: each list says that, in a sentence of its own.
    expect(oneLandGapsDe(['ktn'], { ktn: 27 })).toEqual([])
    expect(oneLandGapsDe(['t'])).toEqual([])
    // Drafts without a date, with their live count where the list has it; beside another gap the count says of what.
    expect(oneLandGapsDe(['ooe'], { ooe: 14 })).toEqual(['Nicht veröffentlicht: Beginn und Frist einiger Verordnungsentwürfe aus Oberösterreich aus den Jahren 2017 und 2018. Ein solcher Entwurf steht in keinem Zeitraum. Derzeit sind es 14.'])
    expect(oneLandGapsDe(['ooe'], {})[0]).toMatch(/ steht in keinem Zeitraum\.$/)
    expect(oneLandGapsDe(['w'], { w: 1 })[0]).toMatch(/nach einem Jahr\. 1 Entwurf ohne Datum steht in keinem Zeitraum\.$/)
    // Nothing missing, or more than one Land: the line that names the Länder says it.
    expect(oneLandGapsDe(['sbg'])).toEqual([])
    expect(oneLandGapsDe(['w', 'noe'])).toEqual([])
    expect(oneLandGapsDe([])).toEqual([])
  })
  it('judges each homepage list by what it shows (14.11.2026)', () => {
    // Running Begutachtungen: only the Verordnungsentwürfe can be missing —
    // the Steiermark's are not read, Vorarlberg does not list any. A Land
    // that drops a draft at its Frist (Niederösterreich, Wien) is whole here.
    expect(landsIncompleteFor([...LAND_CODES], 'laufend')).toEqual(['stmk', 'vbg'])
    // Kundgemacht: Verordnungen read, the draft held, the Kundmachung found (Oberösterreich's since its archive is read, 26.12.2026).
    // Kärnten and Tirol, whose drafts or Gesetzesentwürfe are not read, have their own sentences (24. and 26.12.2026).
    expect(landsIncompleteFor(['bgld', 'ktn', 'ooe', 'sbg', 'stmk', 't', 'vbg', 'w'], 'kundgemacht')).toEqual(['stmk', 'vbg', 'w'])
    const text = (parts: ReturnType<typeof landCoverageNote>) => parts!.map((p) => p.text).join('')
    expect(text(landCoverageNote(['noe', 'stmk', 't'], 'laufend'))).toBe('Nicht vollständig in dieser Liste: Steiermark.')
    expect(landCoverageNote(['noe', 'w'], 'laufend')).toBeNull()
    expect(text(landCoverageNote(['w'], 'kundgemacht'))).toBe('Nicht vollständig in dieser Liste: Wien.')
  })
})

describe('the Ministerium under „Ohne Entwurf" (10.11.2026)', () => {
  const f = { ministry: 'BMF' }
  it('is dropped while the value applies — its rows carry no Ministerium', () => {
    expect(coherentFilters(f, true).ministry).toBe('')
    expect(coherentFilters({ ...draftFiltersFromQuery({ begutachtung: 'ohne', ministry: 'BMF' }) }, true).ministry).toBe('')
  })
  it('stays where it does not apply: off, or unavailable for the period or the sources', () => {
    expect(coherentFilters(f, false).ministry).toBe('BMF')
  })
  it('leaves no Ministerium among the active-filter chips once dropped', () => {
    const dropped = coherentFilters({ status: 'all' as const, gp: '', ministry: 'BMF' }, true)
    expect(activeFilterChips(dropped)).toEqual([])
  })
  it('keeps the topic, which the Vorlagen without a draft carry (15.12.2026; dropped from 03.12.)', () => {
    expect(coherentFilters({ ministry: 'BMF', thema: ['Bildung', 'ohne'] }, true)).toEqual({ ministry: '', thema: ['Bildung', 'ohne'] })
    expect(coherentFilters(f, true)).not.toHaveProperty('thema')
  })
  it('takes the kind „Ministerien" with it where only the Ministerium ticked it, never a named one (22.12.2026)', () => {
    const parsed = (query: Record<string, string | string[]>) => ({ ...draftFiltersFromQuery(query), impliedKinds: kindsOnlyImplied(query) })
    const settled = (query: Record<string, string | string[]>) => coherentFilters(parsed(query), true)
    // `/bund/entwuerfe?begutachtung=ohne&ministry=BMF` is „Ohne Entwurf", not narrowed to „Ministerien".
    expect(settled({ begutachtung: 'ohne', ministry: 'BMF' })).toMatchObject({ ministry: '', weg: [] })
    expect(settled({ begutachtung: 'ohne', wer: 'klubs', ministry: 'BMF' })).toMatchObject({ ministry: '', weg: ['klubs'] })
    // A kind the address names stays.
    expect(settled({ begutachtung: 'ohne', wer: 'ministerien', ministry: 'BMF' })).toMatchObject({ ministry: '', weg: ['ministerien'] })
    // Where it does not apply, or no Ministerium is set, nothing moves.
    expect(coherentFilters(parsed({ begutachtung: 'ohne', ministry: 'BMF' }), false)).toMatchObject({ ministry: 'BMF', weg: ['ministerien'] })
    expect(coherentFilters({ ministry: '', weg: ['ministerien' as const], impliedKinds: ['ministerien' as const] }, true).weg).toEqual(['ministerien'])
  })
})

/**
 * Where a half of `/entwuerfe` stands (12.11.2026). The case that matters:
 * the server's render passed its deadline, the payload carries `null`, and
 * the browser must start in „loading" — not in „failed", not in „ready with
 * nothing".
 */
describe('halfState', () => {
  it('is off where the half is not asked for, whatever it holds', () => {
    expect(halfState(false, { items: [] }, null)).toBe('off')
    expect(halfState(false, null, new Error('x'))).toBe('off')
  })

  it('reads a missed server deadline (null) and a first answer still out (undefined) as loading', () => {
    expect(halfState(true, null, undefined)).toBe('loading')
    expect(halfState(true, undefined, undefined)).toBe('loading')
  })

  it('says failed over any answer it may still hold', () => {
    expect(halfState(true, { items: [] }, new Error('timeout'))).toBe('failed')
  })

  it('is ready with an answer, an empty one included', () => {
    expect(halfState(true, { items: [] }, null)).toBe('ready')
  })
})

describe('lateHalves', () => {
  it('lists the halves on their way beside the lead, never the lead', () => {
    expect(lateHalves('me', { me: 'ready', ris: 'loading', laender: 'loading' })).toEqual(['ris', 'laender'])
    expect(lateHalves('me', { me: 'loading', ris: 'ready', laender: 'off' })).toEqual([])
    expect(lateHalves('ris', { me: 'off', ris: 'ready', laender: 'loading' })).toEqual(['laender'])
  })

  it('does not count a failed half as late', () => {
    expect(lateHalves('me', { me: 'ready', ris: 'failed', laender: 'loading' })).toEqual(['laender'])
  })
})

/* ------------------------------------------------------------------ *
 * The time span by the sources (14.11.2026) — on a fixture calendar, never
 * on dates entered in `LAND_PERIODS`.
 * ------------------------------------------------------------------ */
const FIXTURE: LandPeriodCalendars = {
  sbg: [
    { id: 16, label: '16. Gesetzgebungsperiode', start: '2018-06-13' },
    { id: 17, label: '17. Gesetzgebungsperiode', start: '2023-06-14' },
  ],
  w: [{ id: 21, label: '21. Wahlperiode', start: '2020-11-24' }],
}

describe('?landtag= (14.11.2026)', () => {
  it('reads a period the calendar holds, in either case, as its canonical value', () => {
    expect(draftFiltersFromQuery({ landtag: 'sbg-17' }, FIXTURE).landtag).toBe('sbg-17')
    expect(draftFiltersFromQuery({ landtag: 'SBG-16' }, FIXTURE).landtag).toBe('sbg-16')
    expect(draftFiltersFromQuery({ landtag: ' Sbg-17 ' }, FIXTURE).landtag).toBe('sbg-17')
  })

  it('drops anything else, never an error', () => {
    for (const v of ['sbg-18', 'sbg-0', 'sbg-017', 'xyz-17', 'sbg', '17', 'sbg_17', 'w-17']) {
      expect(draftFiltersFromQuery({ landtag: v }, FIXTURE).landtag).toBe('')
    }
    // Against the shipped calendar too: a period it does not hold drops.
    expect(draftFiltersFromQuery({ landtag: 'sbg-99' }).landtag).toBe('')
  })

  it('round-trips through the URL beside the other filters', () => {
    const f = { ...empty, landtag: 'sbg-17', norm: 'gesetz' as const }
    expect(draftUrlQuery(f)).toEqual({ landtag: 'sbg-17', norm: 'gesetz' })
    expect(draftFiltersFromQuery(draftUrlQuery(f), FIXTURE)).toEqual(f)
  })

  it('never goes to the Bund endpoints', () => {
    expect(draftApiQuery({ ...empty })).not.toHaveProperty('landtag')
  })
})

describe('spanOptionsFor', () => {
  // XIII stands for a period the Bund's calendar does not reach (before XIV,
  // or a new one before its row is added).
  const gps = ['XXVIII', 'XXVII', 'XXVI', 'XIV', 'XIII']

  it('names the Bund\'s periods by dates and GP while the Bund is a source', () => {
    const opts = spanOptionsFor(periodViewFor(true, ['sbg'], FIXTURE), gps, 'XXVIII', FIXTURE)
    expect(opts.map((o) => o.value)).toEqual(gps)
    expect(opts[0]!.label).toBe('seit 24.10.2024 (GP XXVIII)')
    expect(opts[3]!.label).toBe('04.11.1975 – 04.06.1979 (GP XIV)')
    expect(opts[4]!.label).toBe('GP XIII')
  })

  it('names the Bund\'s spans by their dates alone for several Länder — and only those with a window', () => {
    const opts = spanOptionsFor(periodViewFor(false, ['sbg', 'w'], FIXTURE), gps, 'XXVIII', FIXTURE)
    expect(opts).toEqual([
      { value: 'XXVIII', label: 'seit 24.10.2024' },
      { value: 'XXVII', label: '23.10.2019 – 23.10.2024' },
      { value: 'XXVI', label: '09.11.2017 – 22.10.2019' },
      { value: 'XIV', label: '04.11.1975 – 04.06.1979' },
    ])
  })

  it('falls back to the dates for one Land whose calendar is empty', () => {
    const view = periodViewFor(false, ['ktn'], FIXTURE)
    expect(view.mode).toBe('dates')
    expect(spanOptionsFor(view, gps, 'XXVIII', FIXTURE)[0]).toEqual({ value: 'XXVIII', label: 'seit 24.10.2024' })
  })

  it('offers one Land\'s own periods, then the Bund\'s spans its calendar does not reach back to', () => {
    const opts = spanOptionsFor(periodViewFor(false, ['sbg'], FIXTURE), gps, '', FIXTURE)
    expect(opts).toEqual([
      { value: 'sbg-17', label: 'seit 14.06.2023 (17. Gesetzgebungsperiode)' },
      { value: 'sbg-16', label: '13.06.2018 – 13.06.2023 (16. Gesetzgebungsperiode)' },
      // XXVI began 09.11.2017, before Salzburg's calendar starts; XXVII and XXVIII do not.
      { value: 'XXVI', label: '09.11.2017 – 22.10.2019' },
      { value: 'XIV', label: '04.11.1975 – 04.06.1979' },
    ])
  })

  it('stands as „Zeitraum …" before any menu came', () => {
    expect(spanOptionsFor({ mode: 'bund' }, [], '', FIXTURE)).toEqual([{ value: '', label: 'Zeitraum …' }])
    expect(spanOptionsFor({ mode: 'dates' }, [], '', FIXTURE)).toEqual([{ value: '', label: 'Zeitraum …' }])
  })
})

describe('the span chip (14.11.2026)', () => {
  const base = { status: 'all' as const, art: '' as const, ministry: '' }

  it('keeps „GP XXVIII" for a Bund period', () => {
    expect(activeFilterChips({ ...base, gp: 'XXVIII' }, { mode: 'bund' }, FIXTURE)).toEqual([{ key: 'gp', label: 'GP XXVIII' }])
  })

  it('shows the compact dates where no period name applies', () => {
    expect(activeFilterChips({ ...base, gp: 'XXVII' }, { mode: 'dates' }, FIXTURE)).toEqual([{ key: 'gp', label: '23.10.2019–23.10.2024' }])
    expect(activeFilterChips({ ...base, gp: 'XXVIII' }, { mode: 'dates' }, FIXTURE)).toEqual([{ key: 'gp', label: 'seit 24.10.2024' }])
  })

  it('shows a Land period by its short designation and the Land', () => {
    expect(activeFilterChips({ ...base, gp: '', landtag: 'sbg-17' }, periodViewFor(false, ['sbg'], FIXTURE), FIXTURE)).toEqual([
      { key: 'landtag', label: '17. GP Salzburg' },
    ])
    expect(activeFilterChips({ ...base, gp: '', landtag: 'w-21' }, periodViewFor(false, ['w'], FIXTURE), FIXTURE)).toEqual([
      { key: 'landtag', label: '21. Wahlperiode Wien' },
    ])
  })
})

describe('the station of an open Vorlage (16.11.2026)', () => {
  it('is the one its endpoint read, and rv where a row carries none', () => {
    expect(openVorlageStationOf({ kind: 'regierungsvorlage', station: 'parlament' })).toBe('parlament')
    expect(openVorlageStationOf({ kind: 'regierungsvorlage', station: 'rv' })).toBe('rv')
    expect(openVorlageStationOf({ kind: 'regierungsvorlage' })).toBe('rv')
    // A motion stands at „Parlament" from its Einlangen, as /wege draws it (16.11.2026).
    expect(openVorlageStationOf({ kind: 'ausschussantrag', station: 'rv' })).toBe('parlament')
    expect(openVorlageStationOf({ kind: 'bundesratsantrag', station: 'rv' })).toBe('parlament')
    expect(openVorlageStationOf({ kind: 'ausschussantrag' })).toBe('parlament')
  })
})

describe('withoutDraftGapDe — the rows without a draft between their window and their law (16.11.2026)', () => {
  const view = (o: Partial<Parameters<typeof withoutDraftGapDe>[0]> = {}) =>
    withoutDraftGapDe({ bund: true, status: 'all', stations: ['parlament'], view: ALL_ARTS, ministry: '', eu: false, ...o })

  it('names the two kinds under „Parlament / Landtag", in one line; an Ausschussantrag stands in every state since 22.12.2026', () => {
    expect(view()).toBe(
      'Nicht im Monitor: Regierungsvorlagen des Bundes ohne Entwurf und Gesetzesanträge aus dem Bundesrat, die weder für Stellungnahmen offen noch kundgemacht sind.',
    )
    expect(view({ status: 'closed', stations: ['rv', 'parlament'] })).toBe(view())
    expect(view({ view: viewOfOldAddress(undefined, 'ohne') })).toBe(view())
  })
  it('names only the Vorlagen under „Regierungsvorlage", where no motion stands', () => {
    expect(view({ stations: ['rv'] })).toBe('Nicht im Monitor: Regierungsvorlagen des Bundes ohne Entwurf, die weder für Stellungnahmen offen noch kundgemacht sind.')
  })
  it('narrows to the route ticked', () => {
    const route = (weg: ArtView['weg'], begutachtung: ArtView['begutachtung'] = 'ohne') => ({ view: { ...ALL_ARTS, begutachtung, weg } })
    expect(view(route(['ministerien']))).toMatch(/^Nicht im Monitor: Regierungsvorlagen des Bundes ohne Entwurf, die weder/)
    expect(view(route(['ausschuesse']))).toBeNull()
    expect(view({ ...route(['ausschuesse']), stations: ['rv'] })).toBeNull()
  })
  it('stands under „Alle" too where a ticked route claims every Regierungsvorlage (18.12.2026)', () => {
    const route = (weg: ArtView['weg'], begutachtung: ArtView['begutachtung'] = '') => ({ view: { ...ALL_ARTS, begutachtung, weg }, stations: [] })
    expect(view(route(['ministerien'], 'ohne'))).toBe('Nicht im Monitor: Regierungsvorlagen des Bundes ohne Entwurf, die weder für Stellungnahmen offen noch kundgemacht sind.')
    expect(view(route(['ministerien', 'ausschuesse'], 'ohne'))).toBe(view(route(['ministerien'], 'ohne')))
    // Not where the claim is a draft's route, nor for the motions, which stand in every state (an Ausschussantrag since 22.12.2026).
    expect(view(route(['ausschuesse']))).toBeNull()
    expect(view(route(['klubs', 'ausschuesse']))).toBeNull()
    expect(view(route(['klubs']))).toBeNull()
    expect(view({ ...route(['ministerien'], 'ohne'), status: 'open' })).toBeNull()
  })
  it('stands nowhere rows are complete or cannot be of these kinds', () => {
    expect(view({ status: 'open' })).toBeNull()
    expect(view({ stations: [] })).toBeNull()
    expect(view({ stations: ['bgbl'] })).toBeNull()
    expect(view({ stations: ['begutachtung'] })).toBeNull()
    expect(view({ bund: false })).toBeNull()
    expect(view({ ministry: 'BMF' })).toBeNull()
    expect(view({ eu: true })).toBeNull()
    for (const [art, b] of [[undefined, 'mit'], ['gesetz', undefined], ['als-antrag', undefined], ['verordnung', undefined], ['andere', undefined], ['antrag', 'ohne'], ['landesgesetz', 'ohne'], ['initiativantraege', undefined], ['staatsvertraege', undefined]] as const) {
      expect(view({ view: viewOfOldAddress(art, b) }), `${art} ${b}`).toBeNull()
    }
  })
})

describe('a span of the reader\'s own: ?von=&bis= (18.11.2026)', () => {
  it('reads two days, and one alone as running to today', () => {
    expect(draftFiltersFromQuery({ von: '2026-11-09', bis: '2026-11-15' })).toEqual({ ...empty, von: '2026-11-09', bis: '2026-11-15' })
    expect(draftFiltersFromQuery({ von: '2026-11-09' })).toEqual({ ...empty, von: '2026-11-09' })
  })

  it('turns two ends round and drops what is no day', () => {
    expect(draftFiltersFromQuery({ von: '2026-11-15', bis: '2026-11-09' })).toMatchObject({ von: '2026-11-09', bis: '2026-11-15' })
    expect(draftFiltersFromQuery({ von: '2026-02-31' })).toMatchObject({ von: '', bis: '' })
    expect(draftFiltersFromQuery({ von: '9.11.2026' })).toMatchObject({ von: '', bis: '' })
    // A span needs its start: `bis` alone is no span.
    expect(draftFiltersFromQuery({ bis: '2026-11-15' })).toMatchObject({ von: '', bis: '' })
    // A broken `bis` leaves the span running.
    expect(draftFiltersFromQuery({ von: '2026-11-09', bis: 'morgen' })).toMatchObject({ von: '2026-11-09', bis: '' })
  })

  it('is the span in the link: no period beside it', () => {
    expect(draftUrlQuery({ ...empty, gp: 'XXVIII', landtag: 'sbg-17', von: '2026-11-09', bis: '2026-11-15' })).toEqual({ von: '2026-11-09', bis: '2026-11-15' })
    expect(draftUrlQuery({ ...empty, von: '2026-11-09' })).toEqual({ von: '2026-11-09' })
  })

  it('stands as one chip by its days, never beside a period chip', () => {
    expect(activeFilterChips({ status: 'all', gp: 'XXVIII', ministry: '', von: '2026-11-09', bis: '2026-11-15' }))
      .toEqual([{ key: 'zeitraum', label: '09.11.2026–15.11.2026' }])
    expect(activeFilterChips({ status: 'all', gp: 'XXVIII', ministry: '', von: '2026-11-09', bis: '' }))
      .toEqual([{ key: 'zeitraum', label: 'seit 09.11.2026' }])
  })
})

describe('laenderFailedTerm (06.12.2026)', () => {
  it('names the Länder together, never one by one', () => {
    expect(laenderFailedTerm([...LAND_CODES])).toBe('die Entwürfe der Länder')
    expect(laenderFailedTerm(['t', 'w'], 'Kundmachungen')).toBe('die Kundmachungen der Länder')
  })
  it('names a single Land, Wien in its own genitive', () => {
    expect(laenderFailedTerm(['t'])).toBe('die Entwürfe des Landes Tirol')
    expect(laenderFailedTerm(['w'], 'Kundmachungen')).toBe('die Kundmachungen Wiens')
  })
})

describe('the Länder laws whose route RIS does not name (18.12.2026)', () => {
  const law = (land: LandCode, route: 'vorlage' | 'antrag' | null) =>
    ({ land, begutachtung: { kind: 'silent', reason: 'unsupported' }, registerCovers: false, route: route ? { kind: route, number: null, url: null } : null }) as unknown as LandLaw
  const laws = [law('noe', null), law('noe', null), law('w', null), law('w', 'antrag'), law('sbg', 'vorlage')]
  it('counts them per Land only while a kind is ticked', () => {
    expect(routeUnknownCounts(ALL_ARTS, laws)).toEqual({})
    expect(routeUnknownCounts({ ...ALL_ARTS, weg: ['klubs'] }, laws)).toEqual({ noe: 2, w: 1 })
  })
  it('says it once, as the monitor\'s scope, never as an empty result', () => {
    expect(routeUnknownNoteDe({ noe: 2, w: 1 })).toBe('Nicht im Monitor: wer 3 Landesgesetze der Länder Niederösterreich und Wien in den Landtag einbrachte. Das RIS nennt bei diesen Landesgesetzen nicht, wer sie einbrachte; deshalb stehen sie unter keiner Auswahl von „Eingebracht von“.')
    expect(routeUnknownNoteDe({})).toBeNull()
  })
})
