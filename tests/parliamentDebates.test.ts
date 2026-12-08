/**
 * The debates in plenary read off a record's Verlauf (`debates.ts`,
 * 08.12.2026): the speakers' tables in Parliament's order, the gate that
 * names only a member beside their page at Parliament, the Bundesrat's
 * debate with protocol pages alone, and the table as the Anliegen's cache
 * keeps it.
 *
 * Fixtures: `tests/fixtures/debatte/` (README), cut from real records; the
 * speakers are members of the Nationalrat, the Bundesrat and the
 * government, named by Parliament under CC BY 4.0.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  isDebateStageText,
  readDebates,
  reduceSpeechTable,
  speakerOf,
  speechOf,
} from '../server/utils/parliament/debates'
import type { RawVerlaufPhase } from '../server/utils/parliament/phases'

function phases(name: string): RawVerlaufPhase[] {
  return (JSON.parse(readFileSync(new URL(`./fixtures/debatte/${name}.json`, import.meta.url), 'utf8')) as { content: { phase: RawVerlaufPhase[] } }).content.phase
}

const P = 'https://www.parlament.gv.at'

describe('readDebates', () => {
  // 1042 d.B. XXVII: one debate in each chamber, each speech with its page and video.
  it('reads the Nationalrat’s and the Bundesrat’s debate in Parliament’s order (1042 d.B. XXVII)', () => {
    const debates = readDebates(phases('XXVII-I-1042'))
    expect(debates.map((d) => [d.step, d.date, d.sitting, d.speeches.length, d.protocol.length])).toEqual([
      ['plenum-nr', '2021-10-14', 127, 10, 0],
      ['plenum-br', '2021-10-21', 931, 8, 0],
    ])
    expect(debates[0]!.speeches[0]).toEqual({
      name: 'MMag. Dr. Agnes Totter, BEd',
      personUrl: `${P}/person/5632`,
      club: 'V',
      land: null,
      kind: 'Pro',
      protocol: [{ page: 106, url: `${P}/dokument/XXVII/NRSITZ/127/fnameorig_1438284.html#RU_253970` }],
      videoUrl: `${P}/aktuelles/mediathek/XXVII/NRSITZ/127?DEBATTE=5&TS=1634222533`,
    })
    // The Bundesrat's cell adds the Land after the club.
    expect(debates[1]!.speeches[0]).toMatchObject({ name: 'Elisabeth Lindner-Wolff, MSc', club: 'V', land: 'W', kind: 'Pro' })
  })

  // A member of the government in their office as the record gives it; „Mag.<sup>a</sup>" as written.
  it('keeps the office the record abbreviates and joins a superscript to its word (526 d.B. XXVIII)', () => {
    const speeches = readDebates(phases('XXVIII-I-526')).flatMap((d) => d.speeches)
    expect(speeches.find((s) => s.kind === 'Regierungsbank')).toMatchObject({ name: 'BM Dr. Anna Sporrer', club: 'S' })
    expect(speeches.map((s) => s.name)).toContain('Mag.a Dr.in Petra Oberrauner')
    expect(speeches.every((s) => s.name && s.personUrl)).toBe(true)
  })

  // 630 d.B. XXVII: the Bundesrat's record has the debate's pages and no speakers' table.
  it('links the Bundesrat’s protocol pages where its record lists no speakers (630 d.B. XXVII)', () => {
    const br = readDebates(phases('XXVII-I-630')).filter((d) => d.step === 'plenum-br')
    expect(br).toHaveLength(1)
    expect(br[0]!.speeches).toEqual([])
    expect(br[0]!.sitting).toBe(921)
    expect(br[0]!.protocol.length).toBeGreaterThan(0)
    expect(br[0]!.protocol.every((p) => p.url.startsWith(`${P}/dokument/BR/BRSITZ/921/`))).toBe(true)
  })

  // A table beside the Bundesrat's „Debatte" stage wins: its pages are not listed twice.
  it('reads a phase with a table from the table alone', () => {
    const br = readDebates(phases('XXVII-I-1042')).filter((d) => d.step === 'plenum-br')
    expect(br).toHaveLength(1)
    expect(br[0]!.protocol).toEqual([])
  })

  // Per stage, not per phase: a „Debatte" stage of a sitting no table covers is a debate of its own.
  it('reads the protocol pages of a sitting no table in the phase covers', () => {
    const table = { rendertype: 'table', data: { rows: [['<a href="/person/1">BR A (V/W)</a>', 'Pro', [{ sitzung_id: 931, fund_von: 5, url: '/dokument/BR/BRSITZ/931/x.html#a' }], null]] } }
    const pages = (sitting: number) => [{ sitzung_id: sitting, fund_von: 7, url: `/dokument/BR/BRSITZ/${sitting}/y.html#b` }]
    const phase = (sitting: number) => [{ name: 'Plenarberatungen BR', stages: [
      { date: '10.01.2025', text: `${sitting}. Sitzung: Debatte`, fsth: pages(sitting) },
      { date: '21.01.2025', text: 'Wortmeldungen in der Debatte', reden: table },
    ] }]
    // Another sitting: both debates, in the Verlauf's order.
    expect(readDebates(phase(925)).map((d) => [d.sitting, d.speeches.length, d.protocol.length])).toEqual([[925, 0, 1], [931, 1, 0]])
    // The table's own sitting, listed both ways: one debate, from the table.
    expect(readDebates(phase(931)).map((d) => [d.sitting, d.speeches.length, d.protocol.length])).toEqual([[931, 1, 0]])
  })

  // An Antrag's first reading is a debate of its own step.
  it('reads the erste Lesung of an Antrag (149/A XXVIII)', () => {
    const debates = readDebates(phases('XXVIII-A-149'))
    expect(debates.map((d) => d.step)).toEqual(['erste-lesung-nr'])
    expect(debates[0]!.speeches.map((s) => s.kind)).toContain('Antragsteller')
  })

  // A table in a committee's phase is no debate in plenary.
  it('reads no table outside the plenary phases', () => {
    const table = { rendertype: 'table', data: { rows: [['<a href="/person/1" target="_blank">Abg. Beispiel (V)</a>', 'Pro', [], null]] } }
    expect(readDebates([{ name: 'Ausschussberatungen NR', stages: [{ date: '01.01.2025', text: 'Wortmeldungen in der Debatte', reden: table }] }])).toEqual([])
    expect(readDebates([{ name: 'Plenarberatungen NR', stages: [{ date: '01.01.2025', text: 'Wortmeldungen in der Debatte', reden: table }] }])).toHaveLength(1)
  })

  // The agenda the debate's sitting links: the document in the Nationalrat, the sitting's page in the Bundesrat.
  it('reads the agenda of the debate’s own sitting (1042 d.B. XXVII)', () => {
    expect(readDebates(phases('XXVII-I-1042')).map((d) => d.agenda)).toEqual([
      { url: `${P}/dokument/XXVII/NRSITZ/127/TO_05360204.html`, kind: 'tagesordnung' },
      { url: `${P}/gegenstand/BR/BRSITZ/931`, kind: 'sitzung' },
    ])
  })

  // An agenda of another sitting is not this debate's.
  it('takes no agenda of another sitting', () => {
    const table = { rendertype: 'table', data: { rows: [['<a href="/person/1">Abg. A (V)</a>', 'Pro', [{ sitzung_id: 92, fund_von: 1, url: '/dokument/XXVIII/NRSITZ/92/x.html#a' }], null]] } }
    const stages = [{ date: '01.01.2025', text: 'Auf der <a href="/dokument/XXVIII/NRSITZ/91/TO_1.html">Tagesordnung</a> der 91. Sitzung' }, { date: '01.01.2025', text: 'Wortmeldungen in der Debatte', reden: table }]
    expect(readDebates([{ name: 'Plenarberatungen NR', stages }])[0]!.agenda).toBeNull()
  })

  it('knows the stage that names a debate', () => {
    expect(isDebateStageText('931. Sitzung: Debatte')).toBe(true)
    expect(isDebateStageText('<a href="/gegenstand/XXVII/NRSITZ/127">127. Sitzung des Nationalrates</a>: Debatte')).toBe(true)
    expect(isDebateStageText('Wortmeldungen in der Debatte')).toBe(false)
  })
})

describe('the /person/ gate', () => {
  // Only a cell that is exactly one link to a member's page gives a name.
  it.each([
    ['plain text', 'Erika Musterfrau (V)'],
    ['a link to another page', '<a href="/gegenstand/XXVIII/I/1">Erika Musterfrau (V)</a>'],
    ['a link to another host', '<a href="https://example.org/person/1">Erika Musterfrau (V)</a>'],
    ['text beside the link', 'Erika Musterfrau <a href="/person/1">(V)</a>'],
    ['a link with text after it', '<a href="/person/1">Abg. A (V)</a> und Erika Musterfrau'],
  ])('names nobody from %s', (_, cell) => {
    const s = speakerOf(cell)
    expect(s.name).toBeNull()
    expect(s.personUrl).toBeNull()
    expect(JSON.stringify(s)).not.toContain('Musterfrau')
  })

  it('reads the club where the cell gives one, named or not', () => {
    expect(speakerOf('Erika Musterfrau (V)').club).toBe('V')
    expect(speakerOf('<a href="/person/12" target="_blank">Abg. Beispiel (S/St)</a>')).toEqual({ name: 'Abg. Beispiel', personUrl: `${P}/person/12`, club: 'S', land: 'St' })
    expect(speakerOf('<a href="/person/12">Abg. Ohne Klub</a>')).toEqual({ name: 'Abg. Ohne Klub', personUrl: `${P}/person/12`, club: null, land: null })
    expect(speakerOf(null)).toEqual({ name: null, personUrl: null, club: null, land: null })
  })

  it('keeps no link off Parliament’s protocol and Mediathek paths', () => {
    const s = speechOf(['<a href="/person/1">Abg. A (V)</a>', 'Contra', [{ url: 'https://example.org/x', fund_von: 3 }, { url: '/dokument/XXVIII/NRSITZ/9/x.html#a', fund_von: 4 }], { url: 'javascript:alert(1)' }])
    expect(s?.protocol).toEqual([{ page: 4, url: `${P}/dokument/XXVIII/NRSITZ/9/x.html#a` }])
    expect(s?.videoUrl).toBeNull()
  })
})

describe('reduceSpeechTable', () => {
  // The cached table reads to the same debates as Parliament's.
  it.each(['XXVII-I-1042', 'XXVIII-I-526', 'XXVII-I-630', 'XXVIII-A-149'])('reads the same debates from the reduced table (%s)', (name) => {
    const raw = phases(name)
    const reduced = raw.map((p) => ({ ...p, stages: (p.stages ?? []).map((s) => ({ ...s, reden: reduceSpeechTable(s.reden) })) }))
    expect(readDebates(reduced)).toEqual(readDebates(raw))
  })

  // A row that is no speech counts nowhere: not in Parliament's record, not in the cache's.
  it('keeps no row that is no speech', () => {
    const table = { rendertype: 'table', data: { rows: [['<a href="/person/1">Abg. A (V)</a>', 'Pro', [], null], null, 'x'] as unknown as unknown[][] } }
    const raw = [{ name: 'Plenarberatungen NR', stages: [{ date: '01.01.2025', reden: table }] }]
    const reduced = [{ name: 'Plenarberatungen NR', stages: [{ date: '01.01.2025', reden: reduceSpeechTable(table) }] }]
    expect(reduceSpeechTable(table)?.data?.rows).toHaveLength(1)
    expect(readDebates(reduced)).toEqual(readDebates(raw))
    expect(readDebates(reduced)[0]!.speeches).toHaveLength(1)
  })

  // A name the gate refuses never reaches the reduced table; its club does.
  it('keeps no name the gate refuses', () => {
    const table = { rendertype: 'table', data: { rows: [
      ['<a href="/person/1" target="_blank">Abg. Rednerin (V)</a>', 'Pro', [], { url: '/aktuelles/mediathek/XXVIII/NRSITZ/1?TS=1' }],
      ['Erika Musterfrau (G)', 'Contra', [], null],
    ] } }
    const reduced = reduceSpeechTable(table)
    expect(JSON.stringify(reduced)).not.toContain('Musterfrau')
    expect(readDebates([{ name: 'Plenarberatungen NR', stages: [{ date: '01.01.2025', reden: reduced }] }])[0]!.speeches).toEqual([
      { name: 'Abg. Rednerin', personUrl: `${P}/person/1`, club: 'V', land: null, kind: 'Pro', protocol: [], videoUrl: `${P}/aktuelles/mediathek/XXVIII/NRSITZ/1?TS=1` },
      { name: null, personUrl: null, club: 'G', land: null, kind: 'Contra', protocol: [], videoUrl: null },
    ])
  })
})
