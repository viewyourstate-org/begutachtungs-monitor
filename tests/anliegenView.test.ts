/**
 * Step 2 of `docs/research/umsetzungsplan-petitionen-volksbegehren.md`: what
 * the page of an Anliegen says (`app/utils/anliegenView.ts`), built from the
 * recorded items through the real reader (`assembleAnliegenDetail`) — the
 * rail's rows and their order per kind with each row's summary, the station
 * sections under the rail's names with the details, the headline's
 * branches, the door on the item's own flag, the counts, and the words the
 * page never uses.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { AnliegenCounts, AnliegenDetail, AnliegenKind, AnliegenRow } from '../shared/types'
import { anliegenStatementFormUrl, anliegenSupportFormUrl } from '../shared/utils/anliegen'
import { BUND_ANLIEGEN_PATH } from '../shared/utils/levelPaths'
import { assembleAnliegenDetail, type AnliegenContent } from '../server/utils/parliament/anliegen'
import {
  ANLIEGEN_BACK_DE,
  ANLIEGEN_LIST_DE,
  anliegenCounts,
  anliegenHeadline,
  anliegenParticipation,
  anliegenRail,
  anliegenSections,
  anliegenLead,
  anliegenTopicChips,
  anliegenTopicLine,
  anliegenTopicUnknown,
  anliegenTopicUnknownDe,
  filterAnliegenByTopic,
  anliegenView,
  factText,
  gapText,
  voteFacts,
  type AnliegenRailRow,
  type AnliegenStationSection,
} from '../app/utils/anliegenView'

const FIXTURES: [name: string, kind: AnliegenKind][] = [
  ['XXVIII-BI-5', 'buergerinitiative'],
  ['XXVIII-BI-1', 'buergerinitiative'],
  ['XXVIII-PET-13', 'petition'],
  ['XXV-BI-1', 'buergerinitiative'],
  ['XXV-BI-12', 'buergerinitiative'],
  ['XXVIII-I-98', 'volksbegehren'],
  ['XXVIII-I-2', 'volksbegehren'],
]

const COUNTS: AnliegenCounts = { statements: 3, support: 24 }

function detail(name: string, extra: Partial<AnliegenDetail> = {}, counts: AnliegenCounts = COUNTS): AnliegenDetail {
  const kind = FIXTURES.find(([n]) => n === name)![1]
  const [gp, , nr] = name.split('-') as [string, string, string]
  const content = (JSON.parse(readFileSync(new URL(`./fixtures/anliegen/${name}.json`, import.meta.url), 'utf8')) as { content: AnliegenContent }).content
  // The running period is XXVIII in every fixture's world.
  return { ...assembleAnliegenDetail({ gp, kind, inr: Number(nr) }, content, counts), periodEnded: gp !== 'XXVIII', ...extra }
}

/** A row as one line of text: „Name [state] — fact · fact". */
function line(row: AnliegenRailRow): string {
  const mark = row.marked ? '*' : ''
  return `${row.name}${mark} [${row.state}] — ${row.facts.map(factText).join(' · ')}`
}

/** A section as lines: its heading, then „Title: fact · fact" per row, then „¶ note". */
function section(s: AnliegenStationSection): string[] {
  return [`## ${s.heading}`, ...s.rows.map((r) => `${r.title}: ${r.facts.map(factText).join(' · ')}`), ...(s.note ? [`¶ ${s.note}`] : [])]
}

const NR_NOTE = '¶ Der Nationalrat stimmt über den Bericht des Ausschusses ab, nicht über das einzelne Anliegen.'

describe('anliegenRail — recorded items', () => {
  // XXVIII/BI/5: carried over from XXVII, Kenntnisnahme im Ausschuss, the
  // plenary took note of the Sammelbericht. Three rows, all reached, the
  // last marked; the committee's ending is an event in its row. The rail
  // carries the summary, the sections the rest, links included.
  it('reads a Kenntnisnahme im Ausschuss that the plenary reported (XXVIII/BI/5)', () => {
    const d = detail('XXVIII-BI-5')
    const rows = anliegenRail(d)
    expect(rows.map(line)).toEqual([
      'Eingebracht [done] — aus der XXVII. Gesetzgebungsperiode übernommen',
      'Ausschuss für Petitionen und Bürgerinitiativen [done] — Zur Kenntnis genommen am 26.06.2025',
      'Nationalrat* [done] — Sammelbericht 159 d.B. am 24.09.2025 zur Kenntnis genommen',
    ])
    expect(rows.map((r) => r.href)).toEqual(['#eingebracht', '#ausschuss', '#nationalrat'])
    // The rail's summaries hold no link: the row itself is the link.
    expect(rows.flatMap((r) => r.facts).some((f) => f.link)).toBe(false)
    const sections = anliegenSections(d)
    expect(sections.map(section)).toEqual([
      [
        '## Eingebracht',
        'Übernommen: aus der XXVII. Gesetzgebungsperiode (53/BI) · in der XXVIII. Gesetzgebungsperiode seit 24.10.2024',
        'Eingebracht von: mindestens 500 Bürgerinnen und Bürgern',
        'Unterstützungen: 24',
      ],
      [
        '## Ausschuss für Petitionen und Bürgerinitiativen',
        'Beratung: zugewiesen am 26.02.2025 · 2 Sitzungen, zuletzt am 26.06.2025 · 1 Stellungnahme angefordert',
        'Erledigung: Zur Kenntnis genommen am 26.06.2025 · dafür: ÖVP, SPÖ, NEOS · dagegen: FPÖ, GRÜNE',
      ],
      ['## Nationalrat', 'Beschluss: Sammelbericht 159 d.B. am 24.09.2025 zur Kenntnis genommen', NR_NOTE],
    ])
    // The note on what the plenary votes on stands under „Beschluss"; the committee's section has none.
    expect(sections.map((s) => s.noteAfter)).toEqual([null, null, 'beschluss'])
    expect(sections[0]!.rows[0]!.facts[0]!.link).toEqual({ href: '/anliegen/XXVII/buergerinitiative/53', label: '53/BI', external: false })
    expect(sections[2]!.rows[0]!.facts[0]!.link).toEqual({ href: 'https://www.parlament.gv.at/gegenstand/XXVIII/I/159', label: '159 d.B.', external: true })
    expect(anliegenHeadline(d).text).toBe('Im Ausschuss zur Kenntnis genommen')
  })

  // XXVIII/BI/1: forwarded to the Bildungsausschuss; the plenary took note of
  // the Sammelbericht reporting that, and the item lives on there.
  it('puts the subject committee after the Nationalrat once the plenary took note (XXVIII/BI/1)', () => {
    const d = detail('XXVIII-BI-1')
    const rows = anliegenRail(d)
    expect(rows.map((r) => r.id)).toEqual(['eingebracht', 'ausschuss', 'nationalrat', 'fachausschuss'])
    expect(rows.map(line)).toEqual([
      'Eingebracht [done] — aus der XXVII. Gesetzgebungsperiode übernommen',
      'Ausschuss für Petitionen und Bürgerinitiativen [done] — An den Bildungsausschuss weitergeleitet am 03.04.2025',
      'Nationalrat [done] — Sammelbericht 65 d.B. am 24.04.2025 zur Kenntnis genommen',
      'Bildungsausschuss* [current] — zuletzt am 25.06.2025 behandelt',
    ])
    // The sections follow the rail's order: the subject committee last.
    expect(anliegenSections(d).map((s) => s.id)).toEqual(['eingebracht', 'ausschuss', 'nationalrat', 'fachausschuss'])
    expect(section(anliegenSections(d).at(-1)!)).toEqual([
      '## Bildungsausschuss',
      'Beratung: zugewiesen am 10.04.2025 · zuletzt am 25.06.2025 behandelt · vertagt',
    ])
    expect(anliegenHeadline(d).text).toBe('An den Bildungsausschuss weitergeleitet')
  })

  // Before the plenary took note of the Sammelbericht, the subject committee
  // already holds the item: its row stands before the pale Nationalrat.
  it('puts the subject committee before a Nationalrat that has not taken note yet', () => {
    const d = detail('XXVIII-BI-1')
    const rows = anliegenRail({ ...d, course: { ...d.course, plenary: null, end: 'zuweisung' } })
    expect(rows.map((r) => `${r.id}:${r.state}`)).toEqual([
      'eingebracht:done', 'ausschuss:done', 'fachausschuss:current', 'nationalrat:open',
    ])
    // A step not reached has no section, and its row no link.
    expect(rows.find((r) => r.id === 'nationalrat')!.href).toBeNull()
    expect(anliegenSections({ ...d, course: { ...d.course, plenary: null, end: 'zuweisung' } }).map((s) => s.id))
      .toEqual(['eingebracht', 'ausschuss', 'fachausschuss'])
  })

  // XXV/BI/1: forwarded, and the subject committee has no entry at all.
  it('says that the subject committee has no entry (XXV/BI/1)', () => {
    const d = detail('XXV-BI-1')
    expect(line(anliegenRail(d).at(-1)!)).toBe('Ausschuss für Arbeit und Soziales* [done] — zugewiesen am 26.03.2014')
    expect(section(anliegenSections(d).at(-1)!)).toEqual([
      '## Ausschuss für Arbeit und Soziales',
      'Beratung: zugewiesen am 26.03.2014',
      '¶ Im Verlauf des Parlaments steht zu diesem Ausschuss kein Eintrag.',
    ])
  })

  // 13/PET XXVIII: open, in deliberation, adjourned and resumed; two members
  // handed it in. Requests counted, never whom they ask.
  it('reads an open Petition in deliberation (XXVIII/PET/13)', () => {
    const d = detail('XXVIII-PET-13')
    const rows = anliegenRail(d)
    expect(rows.map(line)).toEqual([
      'Eingebracht [done] — am 25.09.2025',
      'Ausschuss für Petitionen und Bürgerinitiativen* [current] — zugewiesen am 26.09.2025',
      'Nationalrat [open] — ',
    ])
    expect(anliegenSections(d).map(section)).toEqual([
      ['## Eingebracht', 'Einlangen im Nationalrat: am 25.09.2025', 'Überreicht von: Mandatarin Beispiel (ÖVP) und Mandatar Zweitbeispiel (ÖVP), Mitglieder des Nationalrates', 'Unterstützungen: 24'],
      ['## Ausschuss für Petitionen und Bürgerinitiativen', 'Beratung: zugewiesen am 26.09.2025 · 4 Sitzungen, zuletzt am 22.10.2026 · 6 Stellungnahmen angefordert'],
    ])
    expect(anliegenHeadline(d).text).toBe('In Behandlung')
  })

  // 12/BI XXV: „mehrstimmig ( dafür: S,V … )" is not read into clubs.
  it('says „mit Mehrheit" and names no club for the older vote shape (XXV/BI/12)', () => {
    const committee = anliegenSections(detail('XXV-BI-12')).find((s) => s.id === 'ausschuss')!
    expect(committee.rows.find((r) => r.key === 'erledigung')!.facts.map(factText)).toEqual(['Zur Kenntnis genommen am 01.07.2014', 'mit Mehrheit'])
  })

  // 98 d.B. XXVIII: erste Lesung, the Verfassungsausschuss with both duties,
  // Bericht 200 d.B., Kenntnisnahme in plenary.
  it('reads a Volksbegehren with an erste Lesung and the committee’s duties (XXVIII/I/98)', () => {
    const d = detail('XXVIII-I-98')
    expect(anliegenRail(d).map(line)).toEqual([
      // Its first station, before it arrives (08.12.2026): the Innenministerium's part of its way.
      'Eintragung [done] — beim Bundesministerium für Inneres',
      'Eingelangt [done] — am 28.05.2025',
      'Erste Lesung [done] — am 11.07.2025',
      'Verfassungsausschuss [done] — Bericht 200 d.B.',
      'Nationalrat* [done] — Zur Kenntnis genommen am 24.09.2025',
    ])
    // The Erste Lesung is a date and nothing more: no section, no link.
    expect(anliegenRail(d).map((r) => r.href)).toEqual(['#eintragung', '#eingebracht', null, '#ausschuss', '#nationalrat'])
    expect(anliegenSections(d).map(section)).toEqual([
      ['## Eintragung', 'Ergebnis: beim Bundesministerium für Inneres'],
      ['## Eingelangt', 'Einlangen im Nationalrat: am 28.05.2025'],
      [
        '## Verfassungsausschuss',
        'Beratung: zugewiesen am 11.07.2025 · 1 Sitzung am 15.09.2025',
        'Fristen: Vorberatung aufzunehmen bis 05.10.2025 · Bericht zu erstatten bis 05.02.2026',
        'Bericht: 200 d.B.',
      ],
      ['## Nationalrat', 'Beschluss: Zur Kenntnis genommen am 24.09.2025 · alle Klubs dafür'],
    ])
    expect(anliegenHeadline(d).text).toBe('Vom Nationalrat zur Kenntnis genommen')
  })

  // 2 d.B. XXVIII: carried over from XXVII, no erste Lesung, the adopted
  // Entschließung 6/AEA with the Kenntnisnahme.
  it('reads a carried-over Volksbegehren with a resolution and no first reading (XXVIII/I/2)', () => {
    const d = detail('XXVIII-I-2')
    const rows = anliegenRail(d)
    expect(rows.map((r) => r.id)).toEqual(['eintragung', 'eingebracht', 'ausschuss', 'nationalrat'])
    expect(rows.map(line)).toEqual([
      'Eintragung [done] — beim Bundesministerium für Inneres',
      'Eingelangt [done] — aus der XXVII. Gesetzgebungsperiode übernommen',
      'Umweltausschuss [done] — Bericht 180 d.B.',
      'Nationalrat* [done] — Zur Kenntnis genommen am 10.07.2025',
    ])
    const sections = anliegenSections(d)
    expect(section(sections[1]!)).toEqual(['## Eingelangt', 'Übernommen: aus der XXVII. Gesetzgebungsperiode (2547 d.B.) · in der XXVIII. Gesetzgebungsperiode seit 24.10.2024'])
    expect(sections[1]!.rows[0]!.facts[0]!.link?.href).toBe('/anliegen/XXVII/volksbegehren/2547')
    expect(section(sections[3]!)).toEqual(['## Nationalrat', 'Beschluss: Zur Kenntnis genommen am 10.07.2025 · alle Klubs dafür', 'Entschließung: angenommen (6/AEA)'])
  })

  // Every row says its state in a word; exactly one is marked.
  it('announces every row’s state in a word and marks exactly one row', () => {
    for (const [name] of FIXTURES) {
      const rows = anliegenRail(detail(name))
      expect(rows.filter((r) => r.marked)).toHaveLength(1)
      for (const r of rows) expect(r.announce).toBe(r.state === 'open' ? 'nicht erreicht' : 'erreicht')
    }
  })

  // The rail is the table of contents: a row links exactly where a section
  // renders, under the row's own name.
  it('links every row to the section of its name, and only those', () => {
    for (const [name] of FIXTURES) {
      const d = detail(name)
      const sections = anliegenSections(d)
      for (const r of anliegenRail(d)) {
        const s = sections.find((x) => x.id === r.id)
        expect(r.href, `${name} ${r.id}`).toBe(s ? `#${s.anchor}` : null)
        if (s) expect(s.heading).toBe(r.name)
      }
    }
  })

  // The Stellungnahmen stand with the committee; „Stellungnahmen: 0" only
  // where no table counts them.
  it('puts the Stellungnahmen in the committee’s section, and their count only where no table says it', () => {
    const v = anliegenView(detail('XXVIII-BI-5'))
    expect(v.statementsAt).toBe('ausschuss')
    const committeeRows = (view: typeof v) => view.sections.find((s) => s.id === 'ausschuss')!.rows.map((r) => r.key)
    expect(committeeRows(v)).not.toContain('statements')
    const none = anliegenView(detail('XXVIII-BI-5', {}, { statements: 0, support: 3 }))
    expect(none.sections.find((s) => s.id === 'ausschuss')!.rows.at(-1)).toEqual({ key: 'statements', title: 'Stellungnahmen', facts: [{ text: '0' }] })
    // Open with none yet: the table says „Bisher keine eingebracht", no row.
    const open = anliegenView(detail('XXVIII-PET-13', {}, { statements: 0, support: 3 }))
    expect(committeeRows(open)).not.toContain('statements')
    // Before a committee holds the item, the Einbringung's section holds them.
    const d = detail('XXVIII-PET-13')
    expect(anliegenView({ ...d, course: { ...d.course, committee: null } }).statementsAt).toBe('eingebracht')
  })
})

describe('anliegenHeadline — each branch', () => {
  // Carried over: the successor's page beside the headline.
  it('names the next period and links the successor', () => {
    const d = detail('XXVIII-BI-5')
    const h = anliegenHeadline({ ...d, course: { ...d.course, carriedTo: { gp: 'XXIX', inr: 7 }, end: 'uebernommen' } })
    expect(h.text).toBe('In die XXIX. Gesetzgebungsperiode übernommen')
    expect(h.link).toEqual({ href: '/anliegen/XXIX/buergerinitiative/7', label: '7/BI', external: false })
  })

  // A subject committee that reported: both facts, nothing about the plenary.
  it('says the subject committee’s report beside the forwarding', () => {
    const d = detail('XXVIII-BI-1')
    const sc = { ...d.course.subjectCommittee!, report: { citation: '300 d.B.', url: null } }
    expect(anliegenHeadline({ ...d, course: { ...d.course, subjectCommittee: sc } }).text)
      .toBe('An den Bildungsausschuss weitergeleitet, dort Bericht 300 d.B.')
  })

  // Kenntnisnahme im Ausschuss, before the plenary took note of the report too.
  it('says „Im Ausschuss zur Kenntnis genommen" with or without the plenary', () => {
    const d = detail('XXVIII-BI-5')
    expect(anliegenHeadline({ ...d, course: { ...d.course, plenary: null, end: 'kenntnisnahme-ausschuss' } }).text)
      .toBe('Im Ausschuss zur Kenntnis genommen')
  })

  // An open item in a period that has ended; the same item in the running one.
  it('says the period ended only for an open item of an ended period', () => {
    const d = detail('XXVIII-PET-13')
    expect(anliegenHeadline({ ...d, periodEnded: true }).text).toBe('Ohne Erledigung – Gesetzgebungsperiode beendet')
    expect(anliegenHeadline({ ...d, periodEnded: false }).text).toBe('In Behandlung')
    expect(anliegenHeadline({ ...d, periodEnded: undefined }).text).toBe('In Behandlung')
  })

  // A Volksbegehren without a plenary step yet.
  it('says „In Behandlung" for a Volksbegehren before the plenary', () => {
    const d = detail('XXVIII-I-98')
    expect(anliegenHeadline({ ...d, course: { ...d.course, plenary: null, end: 'offen' } }).text).toBe('In Behandlung')
  })

  // An ended item's rail marks its last step, but nothing is „current".
  it('marks no row as current once the item’s period ended', () => {
    const d = detail('XXVIII-PET-13', { periodEnded: true })
    expect(anliegenRail(d).some((r) => r.state === 'current')).toBe(false)
  })
})

describe('anliegenParticipation — the door', () => {
  // An open Petition: both actions, Parliament's own form addresses.
  it('opens the door on the item’s own flags (XXVIII/PET/13)', () => {
    const d = detail('XXVIII-PET-13')
    const p = anliegenParticipation(d)
    const at = anliegenView(d).statementsAt
    expect(p.door).not.toBeNull()
    expect(p.door!.frist).toBe(false)
    expect(p.door!.heading).toBe('Unterstützung und Stellungnahme möglich')
    expect(p.door!.actions).toEqual([
      { kind: 'link', label: 'Unterstützen', href: 'https://www.parlament.gv.at/gegenstand/XXVIII/PET/13?selectedStage=103&appForm=1#appForm', group: 'support', section: 'eingebracht' },
      { kind: 'link', label: 'Stellungnahme als Privatperson', href: 'https://www.parlament.gv.at/gegenstand/XXVIII/PET/13?selectedStage=101&persForm=1#persForm', group: 'statement', section: at },
      { kind: 'link', label: 'Stellungnahme für eine Organisation', href: 'https://www.parlament.gv.at/gegenstand/XXVIII/PET/13?selectedStage=101&orgForm=1#orgForm', group: 'statement', section: at },
    ])
    expect(p.door!.note).toBe('Das Fenster hat keine Frist. Es schließt, wenn die Behandlung im Nationalrat endet.')
    const [support, statement] = p.door!.groups!
    expect(support!.key).toBe('support')
    expect(support!.quote?.source).toBe('Parlament')
    expect(statement!.key).toBe('statement')
    expect(statement!.quote).not.toBeNull()
    expect(statement!.expectation).toBe('anliegen')
    expect(p.closedLine).toBeNull()
  })

  // Each action repeats as the short card in a section the page renders.
  it('repeats each action at the end of a section that renders', () => {
    for (const [name] of FIXTURES) {
      const d = detail(name)
      const v = anliegenView(d)
      const door = anliegenParticipation({ ...d, participation: { support: 'open', statements: 'open' } }, v.statementsAt).door
      const anchors = v.sections.map((s) => s.anchor)
      for (const a of door!.actions) expect(anchors).toContain(a.section)
    }
  })

  // Closed: no door, one muted line.
  it('says in one line that nothing is possible (XXVIII/BI/5)', () => {
    const p = anliegenParticipation(detail('XXVIII-BI-5'))
    expect(p.door).toBeNull()
    expect(p.closedLine).toBe('Unterstützung und Stellungnahme sind nicht möglich.')
  })

  // A Volksbegehren never offers Unterstützung — not even on a flag that says open.
  it('never offers Unterstützung for a Volksbegehren', () => {
    for (const name of ['XXVIII-I-98', 'XXVIII-I-2']) {
      const d = detail(name)
      for (const support of ['impossible', 'open', 'closed'] as const) {
        for (const statements of ['open', 'closed'] as const) {
          const p = anliegenParticipation({ ...d, participation: { support, statements } })
          expect(p.door?.actions.map((a) => a.group) ?? []).not.toContain('support')
          expect(p.door?.groups?.find((g) => g.key === 'support')?.quote ?? null).toBeNull()
        }
      }
    }
  })

  // The two form addresses follow Parliament's `appformlink` and `formlink`.
  it('builds Parliament’s two form addresses', () => {
    const root = { gp: 'XXVIII', kind: 'buergerinitiative' as const, inr: 5 }
    expect(anliegenSupportFormUrl(root)).toBe('https://www.parlament.gv.at/gegenstand/XXVIII/BI/5?selectedStage=103&appForm=1#appForm')
    expect(anliegenStatementFormUrl(root)).toBe('https://www.parlament.gv.at/gegenstand/XXVIII/BI/5?selectedStage=101&persForm=1#persForm')
    expect(anliegenStatementFormUrl(root, 'organisation')).toBe('https://www.parlament.gv.at/gegenstand/XXVIII/BI/5?selectedStage=101&orgForm=1#orgForm')
  })
})

describe('an Abstandnahme von der weiteren Verhandlung (GP XIX–XXII, 12.12.2026)', () => {
  const PB_OLD = 'Ausschuß für Petitionen und Bürgerinitiativen'
  const stages = (extra: [string, string][]): AnliegenContent => ({
    phase: [{ name: 'Ausschussberatungen NR', stages: [
      ['28.01.1999', `Zuweisung an den ${PB_OLD}`],
      ['19.03.1999', `${PB_OLD}: Abstandnahme von der weiteren Verhandlung<br>Dafür: SPÖ, ÖVP, L, GRÜNE, dagegen: F`],
      ...extra,
    ].map(([date, text]) => ({ date, text })) }],
  })
  const page = (content: AnliegenContent, periodEnded: boolean): AnliegenDetail =>
    ({ ...assembleAnliegenDetail({ gp: 'XX', kind: 'petition', inr: 33 }, content, { statements: 0, support: null }), periodEnded })

  // The committee's decision with its vote, in Parliament's words; the plenary decides the state.
  it('shows the committee’s decision with its vote, and the plenary’s step as the state', () => {
    const d = page(stages([
      ['19.03.1999', `${PB_OLD}: <a href="/gegenstand/XX/I/1700">Sammelbericht des Ausschusses für Petitionen und Bürgerinitiativen (1700 d.B.)</a>`],
      ['16.04.1999', '166. Sitzung des Nationalrates: Antrag, den Ausschussbericht zur Kenntnis zu nehmen, <b>angenommen</b><br>Dafür: SPÖ, ÖVP, dagegen: F, L, GRÜNE'],
    ]), true)
    expect(anliegenRail(d).map(line)).toEqual([
      'Eingebracht [done] — ',
      'Ausschuss für Petitionen und Bürgerinitiativen [done] — Von der weiteren Verhandlung Abstand genommen am 19.03.1999',
      'Nationalrat* [done] — Sammelbericht 1700 d.B. am 16.04.1999 zur Kenntnis genommen',
    ])
    expect(section(anliegenSections(d).find((s) => s.id === 'ausschuss')!)).toContain(
      'Beschluss: Von der weiteren Verhandlung Abstand genommen am 19.03.1999 · dafür: SPÖ, ÖVP, Liberales Forum, GRÜNE · dagegen: FPÖ',
    )
    expect(anliegenHeadline(d).text).toBe('Bericht des Ausschusses vom Nationalrat zur Kenntnis genommen')
    expect(anliegenView(d).sections.find((s) => s.id === 'ausschuss')!.gaps.map(gapText)).toContain(
      'Nicht im Monitor: der Verlauf nennt nur den Beschluss und die Abstimmung; im Sammelbericht des Ausschusses sucht der Monitor nicht danach.',
    )
  })

  // Nothing after it (only GP XIX's records): the decision itself, never „Ohne Erledigung".
  it('says the committee’s decision alone where nothing follows it', () => {
    const d = page(stages([]), true)
    expect(d.course.end).toBe('abstandnahme')
    expect(anliegenHeadline(d).text).toBe('Im Ausschuss: Von der weiteren Verhandlung Abstand genommen')
  })
})

describe('anliegenCounts and the gaps', () => {
  // An unread count is „nicht lesbar", never 0; a Volksbegehren has no Unterstützungen line.
  it('says „nicht lesbar" for a count that was not read', () => {
    const none = { statements: null, support: null }
    const text = (d: AnliegenDetail) => anliegenCounts(d).map((c) => `${c.title}: ${c.text}`)
    expect(text(detail('XXVIII-BI-5', {}, none))).toEqual(['Unterstützungen: nicht lesbar', 'Stellungnahmen: nicht lesbar'])
    expect(text(detail('XXVIII-I-98', {}, none))).toEqual(['Stellungnahmen: nicht lesbar'])
    expect(text(detail('XXVIII-BI-5', {}, { statements: 0, support: 12582 }))).toEqual(['Unterstützungen: 12.582', 'Stellungnahmen: 0'])
  })

  // A Volksbegehren before 01.08.2021 (`predatesFiling`, set by the service): its 0 was no choice anybody made.
  it('says „erst ab 01.08.2021 möglich" for a Volksbegehren on which no Stellungnahme was possible', () => {
    const text = (d: AnliegenDetail) => anliegenCounts(d).map((c) => `${c.title}: ${c.text}`)
    const zero = { statements: 0, support: 0 }
    expect(text(detail('XXVIII-I-98', { predatesFiling: true }, zero))).toEqual(['Stellungnahmen: erst ab 01.08.2021 möglich'])
    expect(text(detail('XXVIII-I-98', { predatesFiling: true }, { statements: 109, support: 0 }))).toEqual(['Stellungnahmen: 109'])
    expect(text(detail('XXVIII-I-98', {}, zero))).toEqual(['Stellungnahmen: 0'])
  })

  // Each gap at its step; the full table per kind and the check that none
  // of the old chapter's entries is lost: tests/anliegenGaps.test.ts.
  it('says what the page cannot show in the section it qualifies', () => {
    const v = anliegenView(detail('XXVIII-BI-5'))
    const gaps = (id: string) => v.sections.find((s) => s.id === id)!.gaps.map(gapText)
    expect(gaps('ausschuss')).toEqual([
      'Nicht im Monitor: das Parlament nennt unter den angefragten Stellen auch einzelne Personen; der Monitor zeigt deshalb nur ihre Zahl.',
      'Nicht im Monitor: der Verlauf nennt nur den Antrag und die Abstimmung; im Sammelbericht des Ausschusses sucht der Monitor nicht danach.',
    ])
    expect(gaps('nationalrat')).toEqual(['Nicht veröffentlicht: was aus dem Anliegen nach dem Nationalrat wurde; keine Quelle verknüpft ein späteres Gesetz mit einer Petition, einer Bürgerinitiative oder einem Volksbegehren.'])
    expect(v.unreadStages).toBeNull()
  })
})

describe('a Volksbegehren’s station „Eintragung“', () => {
  const d = detail('XXVIII-I-2')
  const url = 'https://www.parlament.gv.at/dokument/XXVIII/I/2/fnameorig_1658103.html'

  it('shows the Bundeswahlbehörde’s count, and links the Innenministerium for the days', () => {
    const v = anliegenView({ ...d, registration: { valid: 126767, share: '2,00', url } })
    expect(v.rail[0]!.facts.map(factText)).toEqual(['126.767 gültige Eintragungen'])
    expect(section(v.sections[0]!)).toEqual([
      '## Eintragung',
      'Gültige Eintragungen: 126.767 inklusive Unterstützungserklärungen · 2,00 % der Stimmberechtigten',
      'Eintragungszeitraum: beim Bundesministerium für Inneres',
    ])
  })

  it('without a result read, says where it happened and links the table', () => {
    const v = anliegenView(d)
    expect(v.rail[0]!.facts.map(factText)).toEqual(['beim Bundesministerium für Inneres'])
    expect(section(v.sections[0]!)).toEqual(['## Eintragung', 'Ergebnis: beim Bundesministerium für Inneres'])
  })

  it('credits the Bundeswahlbehörde under „Eintragung“ where its result was read, nobody where not, Parliament elsewhere', () => {
    const withResult = anliegenView({ ...d, registration: { valid: 126767, share: '2,00', url } })
    expect(withResult.sections[0]!.credit).toEqual({ before: 'Quelle: Bundeswahlbehörde, in der ', label: 'Beilage', href: url })
    expect(anliegenView(d).sections[0]!.credit).toBeNull()
    expect(withResult.sections[1]!.credit).toEqual({ before: 'Quelle: ', label: 'Parlament', href: d.parliamentUrl })
  })

  it('names its rail as the Volksbegehren’s way, which starts before the Nationalrat', () => {
    expect(anliegenView(d).railLabel).toBe('Der Weg des Volksbegehrens')
    expect(anliegenView(detail('XXVIII-PET-13')).railLabel).toBe('Das Anliegen im Nationalrat')
  })
})

describe('the topics under the title', () => {
  const item = (topics: string[] | undefined, kind: AnliegenKind = 'petition', gp = 'XXVIII', arrivedAt: string | null = null) =>
    ({ topics, root: { gp, kind, inr: 1 }, course: { arrivedAt } }) as unknown as AnliegenDetail
  const labels = (d: AnliegenDetail) => anliegenTopicLine(d)?.links.map((l) => l.label)

  it('leaves out the topic every Anliegen carries, and links each other one into the list of its period', () => {
    const line = anliegenTopicLine(item(['Klima, Umwelt und Energie', 'Parlament und Demokratie', 'Verkehr und Infrastruktur']))!
    expect(line.lead).toBe('Themen: ')
    expect(line.links[0]).toEqual({
      label: 'Klima, Umwelt und Energie',
      // `alle=1`: open and closed alike, so the list holds the item the reader came from.
      to: `${BUND_ANLIEGEN_PATH}?thema=Klima%2C%20Umwelt%20und%20Energie&gp=XXVIII&alle=1`,
      title: 'Alle Anliegen zum Thema Klima, Umwelt und Energie anzeigen',
    })
    expect(labels(item(['Parlament und Demokratie', 'Bildung']))).toEqual(['Bildung'])
    expect(anliegenTopicLine(item(['Parlament und Demokratie', 'Bildung']))!.lead).toBe('Thema: ')
  })

  it('links a Petition an den Bundesrat into the period it arrived in', () => {
    expect(anliegenTopicLine(item(['Soziales'], 'petition-bundesrat', 'BR', '2024-04-05'))!.links[0]!.to).toBe(`${BUND_ANLIEGEN_PATH}?thema=Soziales&gp=XXVII&alle=1`)
    expect(anliegenTopicLine(item(['Soziales'], 'petition-bundesrat', 'BR', null))!.links[0]!.to).toBe(`${BUND_ANLIEGEN_PATH}?thema=Soziales&alle=1`)
  })

  it('says nothing where it is the only one, nor for none or unknown', () => {
    expect(anliegenTopicLine(item(['Parlament und Demokratie']))).toBeNull()
    expect(anliegenTopicLine(item([]))).toBeNull()
    expect(anliegenTopicLine(item(undefined))).toBeNull()
  })
})

describe('the list’s topics', () => {
  const row = (inr: number, topics?: string[], state: unknown = { kind: 'in-behandlung' }) =>
    ({ root: { gp: 'XXVIII', kind: 'petition', inr }, state, ...(topics ? { topics } : {}) }) as unknown as AnliegenRow
  const rows = [
    row(1, ['Bildung', 'Parlament und Demokratie']),
    row(2, ['Parlament und Demokratie', 'Soziales']),
    row(3, ['Parlament und Demokratie']),
    // Its record arrived, its topics in a shape the reader does not know.
    row(4),
  ]

  it('offers the topics of the rows, never the one every Anliegen carries, and „Noch ohne Thema“ last', () => {
    expect(anliegenTopicChips(rows, []).map((c) => c.value)).toEqual(['Bildung', 'Soziales', 'ohne'])
    expect(anliegenTopicChips(rows, ['Wirtschaft']).map((c) => c.value)).toEqual(['Bildung', 'Soziales', 'Wirtschaft', 'ohne'])
  })

  it('keeps a row that carries any chosen topic, and one with none of its own under „ohne“', () => {
    expect(filterAnliegenByTopic(rows, ['Bildung', 'Soziales']).map((r) => r.root.inr)).toEqual([1, 2])
    expect(filterAnliegenByTopic(rows, ['ohne']).map((r) => r.root.inr)).toEqual([3])
    expect(filterAnliegenByTopic(rows, []).length).toBe(4)
  })

  it('counts the rows whose topics are unknown under a choice, by cause, and says so with each one’s lead word', () => {
    const late = row(5, undefined, null)
    expect(anliegenTopicUnknown([...rows, late], ['Bildung'])).toEqual({ unavailable: 1, unreadable: 1 })
    expect(anliegenTopicUnknown(rows, [])).toEqual({ unavailable: 0, unreadable: 0 })
    expect(anliegenTopicUnknownDe({ unavailable: 1, unreadable: 2 })).toEqual([
      'Gerade nicht abrufbar: das Thema eines Anliegens; es steht deshalb nicht in der Liste.',
      'Nicht lesbar: das Thema von 2 Anliegen; sie stehen deshalb nicht in der Liste.',
    ])
    expect(anliegenTopicUnknownDe({ unavailable: 0, unreadable: 0 })).toEqual([])
  })

  it('says „noch ohne Thema“ as what it is in the count line, never as a topic', () => {
    expect(ANLIEGEN_LIST_DE.topicMatches(3, ['ohne'])).toBe('3 noch ohne Thema')
    expect(ANLIEGEN_LIST_DE.topicMatches(15, ['Bildung', 'ohne'])).toBe('15 zum Thema Bildung oder noch ohne Thema')
    expect(ANLIEGEN_LIST_DE.topicMatches(21, ['Bildung'])).toBe('21 zum Thema Bildung')
    expect(ANLIEGEN_LIST_DE.topicMatches(30, ['Bildung', 'Soziales'])).toBe('30 zu 2 Themen')
  })
})

describe('a Volksbegehren’s lead', () => {
  const base = { wortlaut: undefined } as unknown as AnliegenDetail
  const url = 'https://www.parlament.gv.at/dokument/XXVIII/I/2/fnameorig_1658103.html'

  it('labels the demand with the Beilage’s word and leads to the whole of it on the page', () => {
    const lead = anliegenLead({ ...base, wortlaut: { paragraphs: ['Der Nationalrat möge X beschließen.'], url, reasons: true } })
    expect(lead).toEqual({ lead: { label: 'Wortlaut', text: 'Der Nationalrat möge X beschließen.', cut: false }, href: '#wortlaut', linkName: 'Mehr unter „Wortlaut“' })
  })

  it('cuts a long demand as every lead is cut, and says nothing without one', () => {
    const long = 'Der Bundesverfassungsgesetzgeber wird aufgefordert dem Beispiel von Frankreich, Italien und Tschechien zu folgen und strenge Gesetze zur Bekämpfung von Lebensmittelverschwendung zu beschließen.'
    const lead = anliegenLead({ ...base, wortlaut: { paragraphs: [long, 'Zweiter Absatz.'], url, reasons: false } })!
    expect(lead.lead.cut).toBe(true)
    expect(lead.lead.text.length).toBeLessThanOrEqual(160)
    expect(anliegenLead(base)).toBeNull()
    expect(anliegenLead({ ...base, wortlaut: { paragraphs: [], url, reasons: false } })).toBeNull()
  })
})

describe('singular and plural', () => {
  // One sitting, one request; several of each.
  it('words one Sitzung and one Stellungnahme in the singular', () => {
    const d = detail('XXVIII-BI-5')
    const c = d.course.committee!
    const one = { ...c, sittings: [{ date: '2025-04-03', adjourned: true }], statementRequests: [{ date: '2025-04-03', adopted: true }, { date: '2025-04-03', adopted: false }] }
    const deliberation = (dd: AnliegenDetail) => anliegenSections(dd).find((s) => s.id === 'ausschuss')!.rows.find((r) => r.key === 'beratung')!.facts.map(factText)
    const facts = deliberation({ ...d, course: { ...d.course, committee: one } })
    expect(facts).toEqual(['zugewiesen am 26.02.2025', '1 Sitzung am 03.04.2025', 'vertagt', '1 Stellungnahme angefordert'])
    const many = { ...c, sittings: [...c.sittings, { date: '2025-07-01', adjourned: true }] }
    const manyFacts = deliberation({ ...d, course: { ...d.course, committee: many } })
    expect(manyFacts).toEqual(['zugewiesen am 26.02.2025', '3 Sitzungen, zuletzt am 01.07.2025', 'zuletzt vertagt', '1 Stellungnahme angefordert'])
  })
})

describe('words the page never uses', () => {
  // „alle Klubs dafür", never „einstimmig".
  it('says „alle Klubs dafür" where no club voted against', () => {
    expect(voteFacts({ for: ['FPÖ', 'ÖVP'], against: [] }, false).map(factText)).toEqual(['alle Klubs dafür'])
    expect(voteFacts(null, true).map(factText)).toEqual(['mit Mehrheit'])
    expect(voteFacts(null, false)).toEqual([])
  })

  // The whole view of every fixture: no „einstimmig", no request text, no
  // Erstunterzeichner, no masked addressee.
  it('keeps every fixture’s whole view free of the forbidden words', () => {
    for (const [name] of FIXTURES) {
      const text = JSON.stringify(anliegenView(detail(name)))
      expect(text, name).not.toMatch(/einstimmig/i)
      expect(text, name).not.toContain('Stellungnahme von')
      expect(text, name).not.toContain('Einholung')
      expect(text, name).not.toContain('Erstunterzeichner')
      // „(gekürzt)" is how the fixtures mask every name, presenters included.
      expect(text, name).not.toContain('(gekürzt)')
    }
  })

  // A Petition's presenters by name and Klub since 08.12.2026: handing a Petition in is the
  // member's own act (docs/decisions/legal.md, „A holder of public office is named …").
  it('names a Petition’s presenters with their Klub (XXVIII/PET/13)', () => {
    const d = detail('XXVIII-PET-13')
    const eingebracht = (presenters: AnliegenDetail['presenters']) =>
      anliegenSections({ ...d, presenters })[0]!.rows.filter((r) => r.key === 'presenters').map((r) => `${r.title}: ${r.facts.map(factText).join('')}`)
    // The fixture's own two, as the page shows them.
    expect(eingebracht(d.presenters)).toEqual(['Überreicht von: Mandatarin Beispiel (ÖVP) und Mandatar Zweitbeispiel (ÖVP), Mitglieder des Nationalrates'])
    expect(eingebracht([{ name: 'A', club: 'V' }])).toEqual(['Überreicht von: A (ÖVP), Mitglied des Nationalrates'])
    expect(eingebracht([{ name: 'A', club: 'S' }, { name: 'B', club: 'V' }, { name: 'C', club: 'G' }])).toEqual(['Überreicht von: A (SPÖ), B (ÖVP) und C (GRÜNE), Mitglieder des Nationalrates'])
    // The same member twice is named once; a code the table does not know is left out.
    expect(eingebracht([{ name: 'A', club: 'V' }, { name: 'A', club: 'V' }])).toEqual(['Überreicht von: A (ÖVP), Mitglied des Nationalrates'])
    expect(eingebracht([{ name: 'A', club: 'Q' }])).toEqual(['Überreicht von: A, Mitglied des Nationalrates'])
    // An entry without a name (no member's page): the clubs alone, as until 08.12.2026.
    expect(eingebracht([{ name: null, club: 'V' }])).toEqual(['Überreicht von: einem Mitglied des Nationalrates (ÖVP)'])
    expect(eingebracht([{ name: 'A', club: 'S' }, { name: null, club: 'V' }, { name: 'B', club: 'S' }])).toEqual(['Überreicht von: Mitgliedern des Nationalrates (SPÖ, ÖVP)'])
    expect(eingebracht([{ name: null, club: null }])).toEqual(['Überreicht von: einem Mitglied des Nationalrates'])
    expect(eingebracht([{ name: null, club: 'Q' }, { name: null, club: null }])).toEqual(['Überreicht von: Mitgliedern des Nationalrates'])
    expect(eingebracht([])).toEqual([])
  })

  // A Bürgerinitiative never names anyone, even with a „Petition überreicht von" entry.
  it('names nobody on a Bürgerinitiative', () => {
    const d = detail('XXVIII-BI-5', { presenters: [{ name: 'Mandatarin Beispiel', club: 'V' }] })
    const text = JSON.stringify(anliegenView(d))
    expect(text).not.toMatch(/überreicht/i)
    expect(text).not.toContain('Mandatarin Beispiel')
  })

  // The back link leads to the list of Anliegen (step 3).
  it('leads back to the list of Anliegen', () => {
    expect(ANLIEGEN_BACK_DE).toEqual({ to: BUND_ANLIEGEN_PATH, label: 'Alle Anliegen' })
  })
})
