/**
 * What the committee's step says about a hearing (08.12.2026): the copy
 * (`app/utils/committeeHearing.ts`), the term, and an Anliegen's rows, gaps
 * and „Methode" in the three states — true says it with its source, false
 * says nothing, null says why it is not known.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { AnliegenDetail, AnliegenKind, CommitteeHearing } from '../shared/types'
import { assembleAnliegenDetail, type AnliegenContent } from '../server/utils/parliament/anliegen'
import { anliegenSections, factText, gapText, type AnliegenStationSection } from '../app/utils/anliegenView'
import { COMMITTEE_HEARING_DE, committeeHeardDe, committeeHearingGap, committeeHearingShown } from '../app/utils/committeeHearing'
import { TERMS } from '../app/utils/terms'

const URL_70 = 'https://www.parlament.gv.at/gegenstand/XXVIII/I/70'
const heard = (value: boolean | null, unread?: CommitteeHearing['unread']): CommitteeHearing =>
  value === null ? { reportUrl: URL_70, heard: null, unread } : { reportUrl: URL_70, heard: value }

describe('the copy', () => {
  it('says the fact with its source', () => {
    expect(committeeHeardDe()).toBe('Der Ausschuss hat Auskunftspersonen angehört (laut Bericht).')
  })

  it('a gap only where the report was not read, its lead word by whose gap it is', () => {
    expect(committeeHearingGap(heard(true))).toBeNull()
    expect(committeeHearingGap(heard(false))).toBeNull()
    expect(committeeHearingGap(null)).toBeNull()
    expect(committeeHearingGap(heard(null, 'unavailable'))?.kind).toBe('unavailable')
    // A PDF the monitor never reads is its scope, not a failed reading (docs/decisions/ui.md).
    expect(committeeHearingGap(heard(null, 'pdfOnly'))?.kind).toBe('outOfScope')
    expect(committeeHearingGap(heard(null, 'unreadable'))?.kind).toBe('unreadable')
    expect(committeeHearingGap(heard(null, 'pdfOnly'))?.text).toMatch(/^ob der Ausschuss Auskunftspersonen angehört hat\. Der Monitor liest das aus dem Text des Berichts/)
  })

  it('never claims an absence', () => {
    const all = [JSON.stringify(COMMITTEE_HEARING_DE), committeeHeardDe()].join(' ')
    expect(all).not.toMatch(/keine Anhörung|nicht angehört|ohne Anhörung/)
  })

  it('the „Methode" explains it where the step says something', () => {
    expect(committeeHearingShown(heard(true))).toBe(true)
    expect(committeeHearingShown(heard(null, 'unavailable'))).toBe(true)
    expect(committeeHearingShown(heard(false))).toBe(false)
    expect(committeeHearingShown(undefined)).toBe(false)
  })

  it('the term says who Auskunftspersonen can be, and names nobody', () => {
    const t = TERMS.auskunftspersonen
    expect(t.label).toBe('Was „Auskunftspersonen“ heißt')
    for (const who of ['Expertinnen und Experten', 'Ministeriums', 'Volksbegehrens', 'Bürgerinitiative', '§ 40 GOG-NR']) expect(t.definition).toContain(who)
    expect(t.definition.split(/(?<=\.)\s/).length).toBeLessThanOrEqual(3)
  })
})

function detail(name: string, kind: AnliegenKind, hearings?: AnliegenDetail['hearings']): AnliegenDetail {
  const content = (JSON.parse(readFileSync(new URL(`./fixtures/anliegen/${name}.json`, import.meta.url), 'utf8')) as { content: AnliegenContent }).content
  const [gp, , inr] = name.split('-')
  const d = assembleAnliegenDetail({ gp: gp!, kind, inr: Number(inr) }, content, { statements: null, support: null })
  return hearings ? { ...d, hearings } : d
}

const section = (d: AnliegenDetail, id: string): AnliegenStationSection => anliegenSections(d).find((s) => s.id === id)!

describe('an Anliegen\'s committee step', () => {
  // 1/BI XXVIII: its Erledigung is reported in Sammelbericht 65 d.B., which names „1/BI" at its Anhörung.
  it('a Bürgerinitiative heard: under the deliberation, the Sammelbericht as its source', () => {
    const d = detail('XXVIII-BI-1', 'buergerinitiative', { committee: heard(true), subjectCommittee: null })
    const s = section(d, 'ausschuss')
    const row = s.rows.find((r) => r.hearing)!
    expect(row.key).toBe('beratung')
    expect(row.hearing!.sammelbericht).toEqual({ href: d.course.disposal!.report!.url, label: d.course.disposal!.report!.citation, external: true })
    expect(s.hearing).toBe('sammelbericht')
    expect(s.gaps.map(gapText).join(' ')).not.toContain('Auskunftspersonen')
  })

  it('not heard by the report: nothing at all, no gap and no „Methode"', () => {
    const s = section(detail('XXVIII-BI-1', 'buergerinitiative', { committee: heard(false), subjectCommittee: null }), 'ausschuss')
    expect(s.rows.some((r) => r.hearing)).toBe(false)
    expect(s.hearing).toBeNull()
    expect(s.gaps.map(gapText).join(' ')).not.toContain('Auskunftspersonen')
  })

  it('not read: the gap under the row the hearing would stand under, no row of its own', () => {
    // ui.md rejects a row of its own: the report is the source and stands in that row (`CommitteeHearingNote` with `gap`).
    const s = section(detail('XXVIII-BI-1', 'buergerinitiative', { committee: heard(null, 'unavailable'), subjectCommittee: null }), 'ausschuss')
    const row = s.rows.find((r) => r.hearing)!
    expect(row.key).toBe('beratung')
    expect(row.hearing!.value.heard).toBeNull()
    expect(s.gaps.map((g) => g.title)).not.toContain('Auskunftspersonen')
    expect(s.gaps.map(gapText).join(' ')).not.toContain('Auskunftspersonen')
    expect(s.hearing).toBe('sammelbericht')
  })

  it('a Volksbegehren heard: under its report\'s row, „(laut Bericht)"', () => {
    const d = detail('XXVIII-I-98', 'volksbegehren', { committee: heard(true), subjectCommittee: null })
    const s = section(d, 'ausschuss')
    const row = s.rows.find((r) => r.hearing)!
    expect(row.key).toBe('bericht')
    expect(factText(row.facts[0]!)).toBe(d.course.committeeReport!.citation)
    expect(row.hearing!.sammelbericht).toBeNull()
    expect(s.hearing).toBe('report')
  })

  it('a page without a reading says nothing about it', () => {
    const s = section(detail('XXVIII-I-98', 'volksbegehren'), 'ausschuss')
    expect(s.rows.some((r) => r.hearing)).toBe(false)
    expect(s.hearing).toBeNull()
  })
})
