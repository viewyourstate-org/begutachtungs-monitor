import type { H3Event } from 'h3'
import { describe, expect, it } from 'vitest'
import { draftFiltersFromQuery } from '../shared/utils/draftList/filters'
import { listFiltersOfQuery } from '../shared/utils/draftList/pageFilters'
import type { ListRowsData } from '../shared/utils/draftList/rows'
import { filterSchluesselTeile, filterVokabularOf, filterZaehlSchluessel, type FilterVokabular, gemerkteFilter, merkeFilter } from '../server/utils/zaehlung/filter'
import { erfasse, leererTag, lies, serialisiere, verbinde } from '../server/utils/zaehlung/tag'
import { fasseZusammen } from '../server/utils/zaehlung/zugriffe'

/**
 * The count of a filtered list's feed by filter value (22.12.2026). What
 * costs the most if it breaks: a word from an address — a search term, a
 * made-up topic, a name in `?ministry=` — reaching the day file, the
 * combination of a fetch being kept, or the Klub sets published one by one.
 */
const VOCAB: FilterVokabular = {
  themen: new Set(['Bildung', 'Klima, Umwelt und Energie']),
  ministerien: new Set(['BMJ', 'BMF']),
  klubSets: new Set(['GRÜNE,ÖVP', 'SPÖ']),
}

describe('filterZaehlSchluessel', () => {
  it('names each set value once, under the list, the Länder folded', () => {
    // As the route reads an address: `listFiltersOfQuery`, which also names the kinds only a value ticked.
    const f = listFiltersOfQuery({
      status: 'open', station: 'rv', norm: 'gesetz', wer: ['klubs', 'ausschuesse'], thema: ['Bildung', 'ohne'], ministry: 'bmj',
      eingebracht: 'ÖVP,GRÜNE', nachher: 'neu', eu: 'umsetzung', gp: 'XXVII', q: 'Klimaschutz Mustermann',
    }, { bund: true, laender: [] })
    expect(filterZaehlSchluessel('bund', f, VOCAB)).toEqual([
      'bund|eingebracht=GRÜNE,ÖVP',
      'bund|eu=umsetzung',
      'bund|gp=XXVII',
      'bund|ministry=BMJ',
      'bund|nachher=neu',
      'bund|norm=gesetz',
      'bund|q=gesetzt',
      'bund|station=rv',
      'bund|status=open',
      'bund|thema=Bildung',
      'bund|thema=ohne',
      'bund|wer=ausschuesse',
    ])
    expect(filterZaehlSchluessel('sbg', listFiltersOfQuery({ landtag: 'SBG-17', begutachtung: 'mit', ministry: 'BMJ' }, { bund: false, laender: ['sbg'] }), VOCAB)).toEqual(['laender|begutachtung=mit', 'laender|landtag=sbg-17'])
    expect(filterZaehlSchluessel('laender', draftFiltersFromQuery({}), VOCAB)).toEqual([])
  })

  it('keeps a span of the reader\'s own as a word, never its days, and no period beside it', () => {
    const f = draftFiltersFromQuery({ von: '2026-11-09', bis: '2026-11-15', gp: 'XXVIII' })
    expect(filterZaehlSchluessel('bund', f, VOCAB)).toEqual(['bund|zeitraum=eigen'])
  })

  it('counts a kind only a value implied under that value, not as a choice', () => {
    const f = { ...draftFiltersFromQuery({ ministry: 'BMF' }), impliedKinds: ['ministerien' as const] }
    expect(f.weg).toEqual(['ministerien'])
    expect(filterZaehlSchluessel('bund', f, VOCAB)).toEqual(['bund|ministry=BMF'])
  })

  it('counts a written-out kind beside its value under the value alone, as the chips show it', () => {
    // The address /abonnieren and the page's write-back produce: the kind written out, nothing implied.
    const ministry = draftFiltersFromQuery({ wer: 'ministerien', ministry: 'BMJ' })
    expect(filterZaehlSchluessel('bund', ministry, VOCAB)).toEqual(['bund|ministry=BMJ'])
    const klubs = draftFiltersFromQuery({ wer: ['klubs', 'ausschuesse'], eingebracht: 'SPÖ' })
    expect(filterZaehlSchluessel('bund', klubs, VOCAB)).toEqual(['bund|eingebracht=SPÖ', 'bund|wer=ausschuesse'])
    // A kind without its value is still a choice of its own.
    expect(filterZaehlSchluessel('bund', draftFiltersFromQuery({ wer: 'ministerien' }), VOCAB)).toEqual(['bund|wer=ministerien'])
  })

  it('writes `andere` for a topic, ministry or Klub set the list does not name, and a period the calendars do not hold not at all', () => {
    const f = { ...draftFiltersFromQuery({}), thema: ['Erfunden', 'Bildung'], ministry: 'Mustermann', eingebracht: 'NEOS', gp: 'MMXX', landtag: 'w-99' }
    expect(filterZaehlSchluessel('bund', f, VOCAB)).toEqual(['bund|eingebracht=andere', 'bund|ministry=andere', 'bund|thema=Bildung', 'bund|thema=andere'])
  })

  /*
   * Property: whatever strings the free parameters carry, the only words of
   * them a key holds are the vocabulary's, `ohne`, `andere`, `gesetzt` and
   * `eigen`. Seeded, so a failure repeats.
   */
  it('never lets a word of the address into a key, for any value', () => {
    let seed = 20261222
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
    const ALPHABET = 'abcXYZ019 ,|=-_äöüÖ/\\"\'<>%&.'
    const word = () => Array.from({ length: 1 + Math.floor(rand() * 24) }, () => ALPHABET[Math.floor(rand() * ALPHABET.length)]).join('')
    const pick = <T>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!
    const allowed = new Set([...VOCAB.themen, ...VOCAB.ministerien, ...VOCAB.klubSets, 'ohne', 'andere'])
    for (let i = 0; i < 2000; i++) {
      const q = word()
      const thema = [word(), pick([...VOCAB.themen, 'ohne', word()])]
      const ministry = pick([word(), 'bmj', 'BMF', word().toUpperCase()])
      const eingebracht = pick([word(), 'SPÖ', 'GRÜNE,ÖVP', 'ohne'])
      const raw = { ...draftFiltersFromQuery({}), q, thema, ministry, eingebracht, gp: word(), landtag: word(), status: word(), norm: word(), weg: [word()], stations: [word()], nachher: word(), eu: word(), begutachtung: word(), von: '' }
      const keys = filterZaehlSchluessel(pick(['bund', 'laender', 't'] as const), raw as never, VOCAB)
      for (const key of keys) {
        const teile = filterSchluesselTeile(key)
        expect(teile, key).not.toBeNull()
        const { param, wert } = teile!
        if (param === 'q') expect(wert).toBe('gesetzt')
        else if (param === 'thema' || param === 'ministry' || param === 'eingebracht') expect(allowed.has(wert), key).toBe(true)
        else throw new Error(`a random value made a key of its own: ${key}`)
      }
      expect(keys).toContain(`${keys[0]!.split('|')[0]}|q=gesetzt`)
      for (const w of [q, ...thema, ministry, eingebracht]) {
        if (!allowed.has(w) && !allowed.has(w.toUpperCase())) expect(keys.some((k) => k.endsWith(`=${w}`)), w).toBe(false)
      }
    }
  })
})

describe('filterVokabularOf', () => {
  it('takes topics, ministries and Klub sets from the list\'s answers alone', () => {
    const data = {
      drafts: {
        state: 'ok',
        value: {
          topicOptions: [{ label: 'Bildung', count: 3 }],
          ministries: [{ code: 'BMJ', name: 'Justiz' }],
          items: [{ topics: ['Gesundheit'], active: true, chain: { motionCitation: '12/A', motionRoute: 'antrag', motionClubs: ['NEOS'] } }],
        },
      },
      ris: { state: 'ok', value: { ministries: [{ code: 'bmf', name: 'Finanzen' }], items: [] } },
      antraege: { state: 'ok', value: { items: [{ moverClubs: ['ÖVP', 'GRÜNE'], topics: ['Verkehr'] }, { moverClubs: null }] } },
      vorlagen: { state: 'failed' },
      laender: { state: 'off' },
    } as unknown as Partial<ListRowsData>
    const v = filterVokabularOf(data)
    expect([...v.themen].sort()).toEqual(['Bildung', 'Gesundheit', 'Verkehr'])
    expect([...v.ministerien].sort()).toEqual(['BMF', 'BMJ'])
    expect(v.klubSets.has('GRÜNE,ÖVP')).toBe(true)
    expect(v.klubSets.has('ohne')).toBe(true)
    expect(v.klubSets.has('')).toBe(false)
    expect(filterVokabularOf({})).toEqual({ themen: new Set(), ministerien: new Set(), klubSets: new Set() })
  })
})

describe('merkeFilter', () => {
  it('leaves the keys on the event for the plugin, and nothing on any other request', () => {
    const event = { context: {} } as unknown as H3Event
    expect(gemerkteFilter(event)).toBeNull()
    merkeFilter(event, 'bund', draftFiltersFromQuery({ status: 'open', q: 'x' }), VOCAB)
    expect(gemerkteFilter(event)).toEqual(['bund|q=gesetzt', 'bund|status=open'])
  })
})

describe('the day file by filter value', () => {
  it('counts each value once per fetch, readers and programs apart', () => {
    const d = leererTag('2026-12-22')
    erfasse(d, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:bund', filter: ['bund|status=open', 'bund|thema=Bildung', 'bund|status=open'] })
    erfasse(d, { klasse: 'feed', programm: 'sonstige', herkunft: null, abo: 'feed:bund', filter: ['bund|status=open'] })
    erfasse(d, { klasse: 'feed', programm: null, herkunft: null, abo: 'feed:bund' })
    expect(d.filter).toEqual({ 'bund|status=open': { aufrufe: 1, bots: 1 }, 'bund|thema=Bildung': { aufrufe: 1, bots: 0 } })
  })

  it('round-trips with the map, reads a file from before it as not split, and refuses a corrupt map', () => {
    const d = leererTag('2026-12-22')
    erfasse(d, { klasse: 'feed', programm: null, herkunft: null, filter: ['laender|landtag=sbg-17'] })
    d.stand = '2026-12-22T12:00:00.000Z'
    expect(lies(serialisiere(d))).toEqual(d)

    const { filter: _filter, ...before } = d
    const old = lies(JSON.stringify(before))
    expect(old).not.toBeNull()
    expect(old!.filter).toBeNull()
    expect(lies(JSON.stringify({ ...d, filter: null }))!.filter).toBeNull()
    expect(lies(JSON.stringify({ ...d, filter: { 'bund|q=gesetzt': { aufrufe: 'x', bots: 0 } } }))).toBeNull()

    // A day a restart split: the sum keeps the map; two halves without it stay without.
    expect(verbinde(old!, d).filter).toEqual({ 'laender|landtag=sbg-17': { aufrufe: 1, bots: 0 } })
    expect(verbinde(old!, old!).filter).toBeNull()
  })
})

describe('fasseZusammen by filter value', () => {
  function day(t: string, filter: Record<string, { aufrufe: number; bots: number }> | null) {
    return { ...leererTag(t), filter }
  }

  it('sums the Klub sets into one row, names ministries, and starts after the day the split began', () => {
    const first = day('2026-12-20', null)
    const cut = day('2026-12-21', { 'bund|status=open': { aufrufe: 50, bots: 0 } })
    const full = day('2026-12-22', {
      'bund|eingebracht=GRÜNE,ÖVP': { aufrufe: 2, bots: 1 },
      'bund|eingebracht=SPÖ': { aufrufe: 3, bots: 0 },
      'bund|eingebracht=andere': { aufrufe: 1, bots: 0 },
      'bund|ministry=BMJ': { aufrufe: 4, bots: 0 },
      'bund|ministry=andere': { aufrufe: 1, bots: 0 },
      'laender|q=gesetzt': { aufrufe: 0, bots: 2 },
      'bund|status=open': { aufrufe: 0, bots: 0 },
      kaputt: { aufrufe: 9, bots: 0 },
    })
    const s = fasseZusammen([full, first, cut], new Date('2026-12-22T15:00:00Z'), new Map([['BMJ', 'Bundesministerium für Justiz']]))
    // The oldest file is left out, and so is the day after it, the split's first and cut short.
    expect(s.nachFilter.seit).toBe('2026-12-22')
    expect(s.nachFilter.zeilen).toEqual([
      { liste: 'bund', param: 'eingebracht', wert: 'gesetzt', ministerium: null, aufrufe: 6, bots: 1 },
      { liste: 'bund', param: 'ministry', wert: 'BMJ', ministerium: 'Bundesministerium für Justiz', aufrufe: 4, bots: 0 },
      { liste: 'bund', param: 'ministry', wert: 'andere', ministerium: null, aufrufe: 1, bots: 0 },
      { liste: 'laender', param: 'q', wert: 'gesetzt', ministerium: null, aufrufe: 0, bots: 2 },
    ])
    expect(JSON.stringify(s.nachFilter)).not.toMatch(/ÖVP|SPÖ|GRÜNE/)
  })

  it('says nothing was split before a day held the map', () => {
    const s = fasseZusammen([day('2026-12-20', null), day('2026-12-21', null)], new Date('2026-12-21T15:00:00Z'), null)
    expect(s.nachFilter).toEqual({ seit: null, zeilen: [] })
  })
})
