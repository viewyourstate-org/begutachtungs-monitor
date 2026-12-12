/**
 * What an Anliegen's page cannot show, at the step it qualifies
 * (06.12.2026, maintainer): every gap is a gap sentence in the section of
 * its step (`AnliegenStationSection.gaps`), the stages the monitor could not
 * place close the state card (`AnliegenView.unreadStages`). Until then they
 * stood together in a last chapter, „Was diese Seite nicht zeigt"
 * (`anliegenNotShown`); its conditions stand below as the oracle, so no
 * entry of the old list is lost for any kind.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { AnliegenDetail, AnliegenKind } from '../shared/types'
import { anliegenIsBundesrat } from '../shared/utils/anliegen'
import { assembleAnliegenDetail, type AnliegenContent } from '../server/utils/parliament/anliegen'
import { BMI_VOLKSBEGEHREN, anliegenView, gapText, type AnliegenView } from '../app/utils/anliegenView'

const KIND: Readonly<Record<string, AnliegenKind>> = { PET: 'petition', BI: 'buergerinitiative', I: 'volksbegehren', 'PET-BR': 'petition-bundesrat' }

/** „XXVIII-BI-5", „BR-PET-BR-56": a recorded item through the real reader. */
function detail(name: string, extra: Partial<AnliegenDetail> = {}): AnliegenDetail {
  const m = /^([A-Z]+)-(PET-BR|PET|BI|I)-(\d+)$/.exec(name)!
  const [, gp, typ, nr] = m as unknown as [string, string, string, string]
  const content = (JSON.parse(readFileSync(new URL(`./fixtures/anliegen/${name}.json`, import.meta.url), 'utf8')) as { content: AnliegenContent }).content
  const d = assembleAnliegenDetail({ gp, kind: KIND[typ]!, inr: Number(nr) }, content, { statements: 0, support: 12 })
  return { ...d, periodEnded: gp !== 'XXVIII' && gp !== 'BR', ...extra }
}

/** Each section's gaps as lines, by the section's id; sections without one left out. */
function gapsBySection(v: AnliegenView): Record<string, string[]> {
  return Object.fromEntries(v.sections.filter((s) => s.gaps.length).map((s) => [s.id, s.gaps.map(gapText)]))
}

/** Every gap sentence of the page, the card's footer included. */
function allGaps(v: AnliegenView): string[] {
  return [...v.sections.flatMap((s) => s.gaps.map(gapText)), ...(v.unreadStages ? [gapText(v.unreadStages)] : [])]
}

const AFTER_NR = 'Nicht veröffentlicht: was aus dem Anliegen nach dem Nationalrat wurde; keine Quelle verknüpft ein späteres Gesetz mit einer Petition, einer Bürgerinitiative oder einem Volksbegehren.'
const AFTER_BR = 'Nicht veröffentlicht: was aus der Petition nach dem Bundesrat wurde; keine Quelle verknüpft ein späteres Gesetz mit einer Petition an den Bundesrat.'
const WHY_NOTE = 'Nicht im Monitor: der Verlauf nennt nur den Antrag und die Abstimmung; im Sammelbericht des Ausschusses sucht der Monitor nicht danach.'
const WHY_REPORT = 'Nicht im Monitor: der Verlauf nennt nur den Bericht und die Abstimmung über ihn; den Bericht liest der Monitor nicht aus.'
const WHOM = 'Nicht im Monitor: das Parlament nennt unter den angefragten Stellen auch einzelne Personen; der Monitor zeigt deshalb nur ihre Zahl.'
const VA = 'Nicht veröffentlicht: was sie mit dem Anliegen getan hat; der Verlauf des Parlaments endet mit der Übermittlung.'
const ADMIN = 'Nicht veröffentlicht: was sie mit der Petition getan hat; der Verlauf des Parlaments endet mit der Übermittlung.'
/** Since 08.12.2026 a station of its own with a row saying where it stands, no longer a gap sentence (`registrationStep`). */
const VB_SUPPORT_ROW = 'ROW:ergebnis'

describe('each gap stands in the section of its step', () => {
  it('Petition and Bürgerinitiative: the committee’s gaps in its section, what came after in the last', () => {
    // 5/BI XXVIII: requests adopted, taken note of in the committee, the plenary reached.
    expect(gapsBySection(anliegenView(detail('XXVIII-BI-5')))).toEqual({ ausschuss: [WHOM, WHY_NOTE], nationalrat: [AFTER_NR] })
    // 13/PET XXVIII: still in the committee — its section is the course's last.
    expect(gapsBySection(anliegenView(detail('XXVIII-PET-13')))).toEqual({ ausschuss: [WHOM, AFTER_NR] })
    // 1/BI XXVIII: forwarded; the subject committee's section closes the course.
    expect(gapsBySection(anliegenView(detail('XXVIII-BI-1')))).toEqual({ fachausschuss: [AFTER_NR] })
    // 144/PET XXIV: the Übermittlung stands in the Nationalrat's section, which agreed to it.
    expect(gapsBySection(anliegenView(detail('XXIV-PET-144')))).toEqual({ nationalrat: [VA, AFTER_NR] })
  })

  it('Volksbegehren: where its Unterstützung happens is a station of its own, its row linked, once, and no gap', () => {
    for (const name of ['XXVIII-I-98', 'XXVIII-I-2']) {
      const v = anliegenView(detail(name))
      expect(gapsBySection(v)).toEqual({ nationalrat: [AFTER_NR] })
      expect(v.rail[0]!.id).toBe('eintragung')
      const row = v.sections.find((s) => s.id === 'eintragung')!.rows.find((r) => r.key === 'ergebnis')!
      expect(row.title).toBe('Ergebnis')
      expect(row.facts[0]!.link).toEqual({ href: BMI_VOLKSBEGEHREN, label: 'Bundesministerium für Inneres', external: true })
      // Never said a second time, under the door or anywhere else.
      expect(JSON.stringify(v).match(/Bundesministerium für Inneres/g)).toHaveLength(2)
    }
  })

  it('Volksbegehren: a refused Wortlaut is „Nicht lesbar“ in its Einlangen, with the Beilage linked; one not read says nothing', () => {
    const d = detail('XXVIII-I-2')
    const url = 'https://www.parlament.gv.at/dokument/XXVIII/I/2/fnameorig_1658103.html'
    const gaps = gapsBySection(anliegenView({ ...d, wortlautUnreadable: { reason: 'no-boundary', url } }))
    expect(gaps.eingebracht).toEqual(['Nicht lesbar: er steht in der Beilage.'])
    expect(gapsBySection(anliegenView(d)).eingebracht).toBeUndefined()
  })

  it('Volksbegehren: its Begründung is a row linking the Beilage, only where one follows the demand', () => {
    const d = detail('XXVIII-I-2')
    const url = 'https://www.parlament.gv.at/dokument/XXVIII/I/2/fnameorig_1658103.html'
    const rowOf = (reasons: boolean) =>
      anliegenView({ ...d, wortlaut: { paragraphs: ['Wir fordern X.'], url, reasons } }).sections.find((s) => s.id === 'eingebracht')!.rows.find((r) => r.key === 'begruendung')
    expect(rowOf(true)?.facts[0]!.link).toEqual({ href: url, label: 'Beilage des Parlaments', external: true })
    expect(rowOf(false)).toBeUndefined()
    expect(anliegenView(d).sections.find((s) => s.id === 'eingebracht')!.rows.find((r) => r.key === 'begruendung')).toBeUndefined()
  })

  it('Volksbegehren: a committee that requested statements says why it only counts them', () => {
    const d = detail('XXVIII-I-98')
    const committee = { ...d.course.committee!, statementRequests: [{ date: '2024-11-20', adopted: true }] }
    expect(gapsBySection(anliegenView({ ...d, course: { ...d.course, committee } })).ausschuss).toEqual([WHOM])
  })

  it('Petition an den Bundesrat: the Übermittlung’s and the report’s gaps in the committee’s section', () => {
    // 56/PET-BR/2024 and 22/PET-BR/2008: übermittelt — the committee's section closes the course.
    expect(gapsBySection(anliegenView(detail('BR-PET-BR-56')))).toEqual({ ausschuss: [ADMIN, AFTER_BR] })
    expect(gapsBySection(anliegenView(detail('BR-PET-BR-22')))).toEqual({
      eingebracht: ['Nicht veröffentlicht: das Parlament vermerkt „Keine Veröffentlichung der Dokumente“.'],
      ausschuss: [ADMIN, AFTER_BR],
    })
    // 28/PET-BR/2011: a report, taken note of by the Bundesrat.
    expect(gapsBySection(anliegenView(detail('BR-PET-BR-28')))).toEqual({
      eingebracht: ['Nicht veröffentlicht: das Parlament vermerkt „Keine Veröffentlichung der Dokumente“.'],
      ausschuss: [WHY_REPORT],
      bundesrat: [AFTER_BR],
    })
  })

  // Each gap only where the item has what it is about.
  it('names a committee gap only where the item has what it is about', () => {
    const d = detail('XXVIII-BI-5')
    // A request that was not adopted is no request the page speaks of.
    const rejected = { ...d.course.committee!, statementRequests: [{ date: '2025-04-03', adopted: false }] }
    expect(gapsBySection(anliegenView({ ...d, course: { ...d.course, committee: rejected } })).ausschuss).toEqual([WHY_NOTE])
    expect(allGaps(anliegenView(detail('XXVIII-PET-13')))).not.toContain(WHY_NOTE)
    expect(allGaps(anliegenView(detail('XXVIII-BI-1')))).not.toContain(WHOM)
  })
})

describe('the stages the monitor could not place', () => {
  // A gap of the whole course: under the rail, never in a section.
  it('close the state card, singular and plural, with Parliament’s page', () => {
    const d = detail('XXVIII-BI-5')
    const view = (n: number) => anliegenView({ ...d, course: { ...d.course, unreadStages: n } })
    expect(view(0).unreadStages).toBeNull()
    expect(gapText(view(1).unreadStages!)).toBe('Nicht im Monitor: 1 Eintrag im Verlauf des Parlaments. Der Monitor konnte ihn nicht zuordnen; er steht auf parlament.gv.at.')
    expect(gapText(view(3).unreadStages!)).toBe('Nicht im Monitor: 3 Einträge im Verlauf des Parlaments. Der Monitor konnte sie nicht zuordnen; sie stehen auf parlament.gv.at.')
    expect(view(3).unreadStages!.link).toEqual({ href: d.parliamentUrl, label: 'auf parlament.gv.at', external: true })
    expect(view(3).sections.flatMap((s) => s.gaps.map(gapText)).join(' ')).not.toContain('Einträge')
  })
})

/**
 * The old list's conditions, as `anliegenNotShown` had them until
 * 06.12.2026, each entry by the new sentence that carries it. Every entry
 * the old chapter showed must stand on the page now.
 */
function oldList(d: AnliegenDetail): string[] {
  const unread = d.course.unreadStages > 0 ? [`UNREAD:${d.course.unreadStages}`] : []
  if (anliegenIsBundesrat(d.root.kind)) {
    return [AFTER_BR, ...(d.course.transmission ? [ADMIN] : []), ...(d.course.committeeReport ? [WHY_REPORT] : []), ...unread]
  }
  const out = [AFTER_NR]
  if (d.root.kind !== 'volksbegehren') {
    if (d.course.disposal?.kind === 'kenntnisnahme') out.push(WHY_NOTE)
    if (d.course.disposal?.kind === 'volksanwaltschaft' && d.course.plenary?.kind === 'uebermittlung-zugestimmt') out.push(VA)
    if (d.course.committee?.statementRequests.some((r) => r.adopted)) out.push(WHOM)
  } else {
    out.push(VB_SUPPORT_ROW)
  }
  return [...out, ...unread]
}

describe('no entry of the old „Was diese Seite nicht zeigt" is lost', () => {
  const FIXTURES = [
    'XXVIII-PET-13', 'XXIV-PET-144', 'XXII-PET-47', 'XXII-PET-64', 'XXII-PET-80',
    'XXVIII-BI-5', 'XXVIII-BI-1', 'XXV-BI-1', 'XXV-BI-12', 'XXIV-BI-37', 'XXIV-BI-71', 'XXII-BI-3',
    'XXVIII-I-98', 'XXVIII-I-2',
    'BR-PET-BR-56', 'BR-PET-BR-28', 'BR-PET-BR-22',
  ]
  it.each(FIXTURES)('%s', (name) => {
    for (const unreadStages of [0, 2]) {
      const base = detail(name)
      const d = { ...base, course: { ...base.course, unreadStages } }
      const shown = allGaps(anliegenView(d))
      for (const entry of oldList(d)) {
        if (entry.startsWith('ROW:')) expect(anliegenView(d).sections.flatMap((s) => s.rows.map((r) => r.key))).toContain(entry.slice(4))
        else if (entry.startsWith('UNREAD:')) expect(shown).toContain(`Nicht im Monitor: ${unreadStages} Einträge im Verlauf des Parlaments. Der Monitor konnte sie nicht zuordnen; sie stehen auf parlament.gv.at.`)
        else expect(shown).toContain(entry)
      }
    }
  })

  it('covers every kind', () => {
    expect(new Set(FIXTURES.map((n) => detail(n).root.kind))).toEqual(new Set(['petition', 'buergerinitiative', 'volksbegehren', 'petition-bundesrat']))
  })
})
