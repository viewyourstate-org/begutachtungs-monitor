import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { AntragFetchInit } from '../server/utils/laender/antraege/common'
import {
  STMK_ANTRAG_TYPE,
  isStmkLawCandidate,
  parseStmkAntrag,
  parseStmkAntragRows,
  parseStmkStepRows,
  stmkAntragOf,
  stmkAntragReader,
  stmkAntragStateOf,
  stmkClubsOf,
  stmkIdOfRoute,
  stmkProposalCarriesLaw,
  type StmkAntragRow,
  type StmkSteps,
} from '../server/utils/laender/antraege/steiermark'
import { LandEntryError, LandSourceError } from '../server/utils/laender/gate'
import { STMK_PERIODS, stmkDetailUrl, stmkSearchUrl, stmkUnlabelledAttachment } from '../server/utils/laender/steiermark'
import { documentLinkParts } from '../server/utils/laender/session'

/*
 * Fixtures: PALLAST's REST answers of 19.12.2026, each asked once
 * (`harness/landtag-antraege-stmk`). The XIX. period's search for the
 * motions whole; its Berichte and Beschlüsse cut to the EZ of the motions
 * whose title names a law and of the two pending motions with a Bericht
 * (1761, 1069); the XVIII. and XVII. periods' searches cut to the motions
 * whose title names a law. Seven motions' answers, every mover's and
 * Landesrat's name replaced by „Max Muster" (the Klub in brackets kept),
 * the Begründung cut.
 */
const dir = join(__dirname, 'fixtures/landtag-antraege/stmk')
const fixture = (name: string): unknown => JSON.parse(readFileSync(join(dir, name), 'utf8'))
const [XIX, XVIII, XVII] = STMK_PERIODS as [(typeof STMK_PERIODS)[number], (typeof STMK_PERIODS)[number], (typeof STMK_PERIODS)[number]]

const rowsXix = parseStmkAntragRows(fixture('suche-antraege-xix-2026-12-19.json'), XIX)
const rowsXviii = parseStmkAntragRows(fixture('suche-antraege-xviii-2026-12-19.json'), XVIII)
const rowsXvii = parseStmkAntragRows(fixture('suche-antraege-xvii-2026-12-19.json'), XVII)
const steps: StmkSteps = {
  berichte: parseStmkStepRows(fixture('suche-bericht-xix-2026-12-19.json'), 'BERICHT', XIX),
  beschluesse: parseStmkStepRows(fixture('suche-beschluss-xix-2026-12-19.json'), 'BESCHLUSS', XIX),
}
const known = new Set(rowsXix.flatMap((r) => (r.fraction ? [r.fraction] : [])))
const row = (rows: StmkAntragRow[], ez: number): StmkAntragRow => rows.find((r) => r.ez === ez)!
const detail = (name: string) => fixture(`antrag-${name}-2026-12-19.json`)

describe('Steiermark\'s motions: the gate', () => {
  it('reads the XIX. period\'s search whole, every row a selbständiger Antrag with its EZ/OZ', () => {
    expect(rowsXix).toHaveLength(492)
    expect(row(rowsXix, 1784)).toMatchObject({ oz: 1, fraction: 'ÖVP', status: { value: 'CLOSED', text: 'Abgeschlossen' } })
  })
  it('refuses an answer that is not the list: no list, another type, a row twice, none at all', () => {
    const rows = fixture('suche-antraege-xix-2026-12-19.json') as Record<string, unknown>[]
    const begutachtungen = fixture('../../laender/steiermark-api-suche-2026-12-07.json')
    for (const bad of [{ error: 'x' }, begutachtungen, [rows[0], rows[0]], []]) {
      expect(() => parseStmkAntragRows(bad, XIX)).toThrow(LandSourceError)
      try {
        parseStmkAntragRows(bad, XIX)
      } catch (err) {
        expect(err).not.toBeInstanceOf(LandEntryError)
      }
    }
    expect(() => parseStmkStepRows(rows, 'BERICHT', XIX)).toThrow(LandSourceError)
    expect(() => parseStmkStepRows([], 'BESCHLUSS', XIX)).toThrow(LandSourceError)
  })
  it('takes a row of the type without its EZ, or a motion\'s answer for another, as an entry not read', () => {
    const rows = fixture('suche-antraege-xix-2026-12-19.json') as Record<string, unknown>[]
    expect(() => parseStmkAntragRows([{ ...rows[0], ez: undefined }, ...rows.slice(1)], XIX)).toThrow(LandEntryError)
    expect(() => parseStmkAntragRows([{ ...rows[0], subject: '  ' }, ...rows.slice(1)], XIX)).toThrow(LandEntryError)
    expect(() => parseStmkAntrag(detail('xix-1784-1'), row(rowsXix, 1780), known)).toThrow(LandEntryError)
    expect(() => parseStmkAntrag({ ...(detail('xix-1784-1') as object), type: { value: STMK_ANTRAG_TYPE.replace('ANTRAG', 'X') } }, row(rowsXix, 1784), known)).toThrow(LandEntryError)
  })
})

describe('Steiermark\'s motions: which carry a draft law', () => {
  it('asks the answer of a motion whose title names a law, no other', () => {
    expect(rowsXix.filter((r) => isStmkLawCandidate(r.title))).toHaveLength(39)
    expect(isStmkLawCandidate('Änderung der Geschäftsordnung des Landtages Steiermark')).toBe(true)
    expect(isStmkLawCandidate('Verlängerung der Krähen-Verordnung')).toBe(false)
    expect(isStmkLawCandidate('Zweitwohnsitze')).toBe(false)
  })
  it('keeps a motion whose proposal points to the attached law text, where the title alone would not', () => {
    for (const name of ['xix-1784-1', 'xix-1780-1', 'xix-303-1', 'xix-1857-1', 'xviii-2688-1']) {
      expect(stmkProposalCarriesLaw((detail(name) as { attachmentProposal: string }).attachmentProposal)).toBe(true)
    }
    // „Die Landesregierung wird aufgefordert, …": a request to act, no draft law.
    for (const name of ['xix-1591-1', 'xvii-2822-1']) {
      expect(stmkProposalCarriesLaw((detail(name) as { attachmentProposal: string }).attachmentProposal)).toBe(false)
    }
    expect(stmkProposalCarriesLaw('<p>Der Landtag wolle beschließen:</p><p>Gesetz vom […], mit dem das Steiermärkische Baugesetz geändert wird</p>')).toBe(true)
    expect(stmkProposalCarriesLaw(undefined)).toBe(false)
  })
})

describe('Steiermark\'s motions: the row', () => {
  it('names the number as the Landtag writes it, the period, the day brought in, the Klubs, the committee and the law text', () => {
    const r = row(rowsXix, 1784)
    expect(stmkAntragOf(r, parseStmkAntrag(detail('xix-1784-1'), r, known), steps, XIX)).toEqual({
      land: 'stmk',
      id: 'xix-1784-1',
      number: 'EZ 1784/1',
      period: 'XIX. GP',
      title: 'Gesetz vom […], mit dem das Steiermärkische Kultur- und Sportförderungsabgabegesetz geändert wird',
      date: '2026-11-04',
      // The row names ÖVP; a mover of FPÖ makes it both Klubs'.
      clubs: ['FPÖ', 'ÖVP'],
      state: 'unknown',
      stateLabel: 'Abgeschlossen',
      stateDate: '',
      committee: 'Finanzen',
      url: 'https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=ca589780-5b5e-4300-b229-4fa3cb924dda',
      lgbl: null,
      textUrl: 'https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=ca589780-5b5e-4300-b229-4fa3cb924dda#dok=Gesetzestext_StKSAG.docx',
      decidedTextUrl: null,
    })
  })
  it('takes the Beilage named the law text over its Textgegenüberstellung', () => {
    const r = row(rowsXix, 1857)
    expect(parseStmkAntrag(detail('xix-1857-1'), r, known).textFile).toBe('Novelle_Stmk_Nächtigungsabgabengesetz_Gesetzestext.docx')
    expect(parseStmkAntrag(detail('xix-1591-1'), row(rowsXix, 1591), known).textFile).toBeNull()
  })
  it('reads only the Klub of a mover, and only a Klub the period names', () => {
    expect(stmkClubsOf('ÖVP', [{ displayName: 'Abg. Max Muster (SPÖ)' }, { displayName: 'Abg. Max Muster (Wahlkreis Graz)' }, { displayName: 'Abg. Max Muster' }], known)).toEqual(['ÖVP', 'SPÖ'])
    // PALLAST writes „Grüne"; the site's name for the Klub is „GRÜNE".
    expect(row(rowsXix, 1905).fraction).toBe('Grüne')
    expect(stmkClubsOf(row(rowsXix, 1905).fraction, [{ displayName: 'Abg. Max Muster (Grüne)' }], known)).toEqual(['GRÜNE'])
    const r = row(rowsXviii, 2688)
    const d = parseStmkAntrag(detail('xviii-2688-1'), r, new Set(rowsXviii.flatMap((x) => (x.fraction ? [x.fraction] : []))))
    expect(d).toMatchObject({ date: '2022-11-29', clubs: ['ÖVP', 'SPÖ'], committee: 'Klimaschutz', carriesLaw: true })
    expect(JSON.stringify(d)).not.toContain('Muster')
  })
})

describe('Steiermark\'s motions: the state', () => {
  it('is the register\'s word, open only where nothing stands under a pending motion\'s EZ', () => {
    expect(stmkAntragStateOf(row(rowsXix, 1857), steps, '2026-11-25')).toEqual({ state: 'open', stateLabel: 'Sitzung zugeordnet', stateDate: '2026-11-25' })
    expect(stmkAntragStateOf(row(rowsXix, 1761), steps, '')).toEqual({ state: 'committee', stateLabel: 'Bericht (§ 36 GeoLT)', stateDate: '' })
    // A Bericht and a Beschluss under a pending motion's EZ: not told.
    expect(stmkAntragStateOf(row(rowsXix, 1069), steps, '').state).toBe('unknown')
    expect(stmkAntragStateOf(row(rowsXix, 533), steps, '')).toEqual({ state: 'withdrawn', stateLabel: 'Zurückgezogen', stateDate: '' })
    // Passed or turned down, only the Beschluss's answer says (see the module's head).
    expect(stmkAntragStateOf(row(rowsXix, 1784), steps, '')).toEqual({ state: 'unknown', stateLabel: 'Abgeschlossen', stateDate: '' })
  })
  it('does not call a closed period\'s pending motion open', () => {
    const pending = rowsXviii.find((r) => r.status.value === 'ASSIGNED_MEETING')!
    expect(stmkAntragStateOf(pending, null, '2021-01-01')).toEqual({ state: 'unknown', stateLabel: 'Sitzung zugeordnet', stateDate: '' })
    expect(rowsXvii.length).toBeGreaterThan(0)
  })
})

describe('Steiermark\'s motions: the reader', () => {
  const P19 = { id: 19, from: '2024-12-18', to: null }
  it('follows from the XVII. period, refuses one PALLAST has not, and places an id by its numeral', async () => {
    expect(stmkAntragReader.floor).toBe(17)
    expect(stmkAntragReader.periodsOfId!('xix-1784-1')).toEqual([19])
    expect(stmkAntragReader.periodsOfId!('xvii-2822-1')).toEqual([17])
    expect(stmkAntragReader.periodsOfId!('1784-1')).toEqual([])
    const none = { text: async () => { throw new Error('asked') } }
    await expect(stmkAntragReader.read(none, { id: 16, from: '2010-10-21', to: '2015-06-15' })).rejects.toThrow(LandSourceError)
  })
  it('asks the search, the Berichte, the Beschlüsse and each candidate\'s answer, and keeps those that carry a draft law', async () => {
    const all = fixture('suche-antraege-xix-2026-12-19.json') as { uuid: string; ez: number; subject: string }[]
    const recorded = new Map([1784, 1780, 303, 1591, 1857].map((ez) => [all.find((r) => r.ez === ez)!.uuid, detail(`xix-${ez}-1`)]))
    // The recorded motions and every motion whose title names no law, so no other answer is asked.
    const search = all.filter((r) => recorded.has(r.uuid) || !isStmkLawCandidate(r.subject))
    const asked: string[] = []
    const fetch = {
      async text(url: string, init?: AntragFetchInit) {
        const type = (init?.body as { type?: string } | undefined)?.type
        asked.push(type ?? url)
        if (url === stmkSearchUrl(XIX) && init?.method === 'POST') {
          const answer = type === STMK_ANTRAG_TYPE ? search : type === 'BERICHT' ? fixture('suche-bericht-xix-2026-12-19.json') : fixture('suche-beschluss-xix-2026-12-19.json')
          return JSON.stringify(answer)
        }
        const ref = [...recorded.keys()].find((uuid) => url === stmkDetailUrl(uuid, XIX))
        if (!ref) throw new Error(`not recorded: ${url}`)
        return JSON.stringify(recorded.get(ref))
      },
    }
    const { items: got, completeFrom } = await stmkAntragReader.read(fetch, P19)
    expect(completeFrom).toBeNull()
    expect(asked.slice(0, 3)).toEqual([STMK_ANTRAG_TYPE, 'BERICHT', 'BESCHLUSS'])
    expect(asked).toHaveLength(3 + 5)
    expect(got.map((a) => [a.number, a.state, a.clubs])).toEqual([
      ['EZ 1857/1', 'open', ['FPÖ', 'ÖVP']],
      ['EZ 1784/1', 'unknown', ['FPÖ', 'ÖVP']],
      ['EZ 1780/1', 'unknown', ['FPÖ', 'ÖVP']],
      ['EZ 303/1', 'unknown', ['KPÖ']],
    ])
  })
  it('refuses an answer that is no JSON as not the register\'s', async () => {
    const fetch = { text: async () => '<html>Request Rejected</html>' }
    await expect(stmkAntragReader.read(fetch, P19)).rejects.toThrow(LandSourceError)
  })
})

describe('Steiermark\'s motions: idOfRoute', () => {
  const route = (number: string | null, kind: 'antrag' | 'vorlage' = 'antrag') => ({ kind, number, url: null, withheld: 'suche' as const })
  it('places RIS\'s „EZ n/1" in the period of the Beschluss', () => {
    expect(stmkIdOfRoute(route('EZ 1498/1'), { decidedAt: '2026-07-07', date: '2026-09-15' })).toBe('xix-1498-1')
    // Decided in the XVIII. period, promulgated in the XIX.: the Beschluss's day decides (LGBl. Nr. 165/2024).
    expect(stmkIdOfRoute(route('EZ 4274/1'), { decidedAt: '2024-11-05', date: '2024-12-23' })).toBe('xviii-4274-1')
    expect(stmkIdOfRoute(route('EZ 3692/1'), { decidedAt: '2019-11-19', date: '2020-01-31' })).toBe('xvii-3692-1')
    expect(stmkAntragReader.idOfRoute(route('EZ 1784/1'), { decidedAt: '2026-12-15', date: '' })).toBe('xix-1784-1')
  })
  it('places it by the Kundmachung only well inside a period', () => {
    expect(stmkIdOfRoute(route('EZ 1812/1'), { decidedAt: '', date: '2021-12-16' })).toBe('xviii-1812-1')
    // 112 days after the XVIII. period began: the Beschluss may be the XVII.'s (LGBl. Nr. 34/2020).
    expect(stmkIdOfRoute(route('EZ 423/1'), { decidedAt: '', date: '2020-04-07' })).toBeNull()
  })
  it('ties nothing it cannot tie', () => {
    expect(stmkIdOfRoute(route('EZ 1409/1', 'vorlage'), { decidedAt: '2026-07-07', date: '' })).toBeNull()
    expect(stmkIdOfRoute(route(null), { decidedAt: '2026-07-07', date: '' })).toBeNull()
    expect(stmkIdOfRoute(route('1409/1'), { decidedAt: '2026-07-07', date: '' })).toBeNull()
    expect(stmkIdOfRoute(route('EZ 1409/1'), { decidedAt: '', date: '' })).toBeNull()
    // Before the XVII. period: not read.
    expect(stmkIdOfRoute(route('EZ 2100/1'), { decidedAt: '2013-05-14', date: '2013-06-01' })).toBeNull()
  })
})

describe('Steiermark\'s motions: the text\'s door', () => {
  it('finds a Beilage that has no label by the file name the motion\'s link carries', () => {
    const json = JSON.parse(readFileSync('tests/fixtures/landtag-antraege/stmk/antrag-xix-1784-1-2026-12-19.json', 'utf8')) as Record<string, unknown>
    const label = documentLinkParts('https://pallast2.stmk.gv.at/pallast-p/pub/document?ref=ca589780-5b5e-4300-b229-4fa3cb924dda#dok=Gesetzestext_StKSAG.docx')!.label
    expect(stmkUnlabelledAttachment(json, label)).toMatchObject({ uuid: 'd4590fcb-3c58-484b-aeb7-447b97b2584d', label: 'Gesetzestext_StKSAG.docx' })
    expect(stmkUnlabelledAttachment(json, 'Gesetzestext')).toBeUndefined()
    // A labelled Beilage is found by its label only, as before.
    const labelled = { attachments: [{ uuid: 'u', label: 'Erläuterungen', filename: 'Gesetzestext_StKSAG.docx' }] }
    expect(stmkUnlabelledAttachment(labelled, 'Gesetzestext_StKSAG.docx')).toBeUndefined()
  })
})
