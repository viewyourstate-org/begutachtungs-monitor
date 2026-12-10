import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LAND_CODES } from '../shared/utils/laender'
import {
  RECHTSLAGE_ANCHOR,
  RECHTSLAGE_BUND,
  RECHTSLAGE_LAENDER,
  RECHTSLAGE_LAENDER_ALL,
  RECHTSLAGE_VORLAGE_TEXTS,
  VORLAGE_RULES_DE,
  BEGUTACHTUNG_COLUMNS,
  BEGUTACHTUNG_DE,
  BEGUTACHTUNG_MARKS,
  RECHTSLAGE_MUTED,
  begutachtungRows,
  rowForHash,
} from '../shared/utils/rechtslage'
import { CHECK_DE } from '../shared/utils/bedingungen'

describe('Rechtslage', () => {
  it('holds every Land once, in the alphabet\'s order of the site, with an anchor of its own', () => {
    expect(RECHTSLAGE_LAENDER.map((l) => l.land)).toEqual([...LAND_CODES])
    const ids = [...RECHTSLAGE_LAENDER.map((l) => l.id), ...Object.values(RECHTSLAGE_ANCHOR)]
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

  it('the Vorlage check\'s yardstick says what is ruled in part, in the page\'s words, and links the texts read', () => {
    expect(CHECK_DE.vorlage.yardstick).toMatchObject({ source: 'Rechtslage', to: `/rechtslage#${RECHTSLAGE_ANCHOR.vorlage}` })
    expect(CHECK_DE.vorlage.yardstick.text).toContain(VORLAGE_RULES_DE)
    expect(RECHTSLAGE_BUND.vorlage.text).toContain(VORLAGE_RULES_DE)
    expect(new Set(RECHTSLAGE_VORLAGE_TEXTS.map((t) => t.href)).size).toBe(RECHTSLAGE_VORLAGE_TEXTS.length)
  })

  /* 29.11.2026: the first reading claimed „Weder die Verfassung noch ein
   * Gesetz" and „Kein Text regelt es", and Kärnten's Verordnungen as „nicht
   * geregelt"; each was narrowed by a text found on the second. */
  it('claims no duty only in general, and names the laws that ask for one', () => {
    expect(RECHTSLAGE_BUND.summary).toContain('allgemeine Pflicht')
    expect(RECHTSLAGE_BUND.vorlage.text).not.toMatch(/Kein Text regelt/)
    const labels = RECHTSLAGE_BUND.facts.flatMap((f) => f.sources.map((x) => x.label)).join('\n')
    for (const text of ['Verhältnismäßigkeitsprüfungs-Gesetz', 'Arbeiterkammergesetz', 'Wirtschaftskammergesetz', 'Art. 14b Abs. 4 B-VG']) expect(labels).toContain(text)
  })

  it('states Kärnten\'s duty for Verordnungen of the Landesregierung with its article', () => {
    const ktn = RECHTSLAGE_LAENDER.find((l) => l.land === 'ktn')!
    expect(ktn.rows.ordinances).toMatch(/^Verordnungen der Landesregierung/)
    expect(ktn.basis.map((t) => t.label)).toContain('Art. 38 Abs. 2 K-LVG')
  })

  it('cites the Konsultationsmechanismus for each side with its own Absatz and the Fristen\' Abs. 4', () => {
    const label = (facts: readonly { label: string; sources: readonly { label: string }[] }[], fact: string) => facts.find((f) => f.label === fact)!.sources[0]!.label
    expect(label(RECHTSLAGE_BUND.facts, 'Frist für Länder und Gemeinden')).toBe('Art. 1 Abs. 1 und 4 Vereinbarung über einen Konsultationsmechanismus, BGBl. I Nr. 35/1999')
    expect(label(RECHTSLAGE_LAENDER_ALL, 'Frist für Bund und Gemeinden')).toBe('Art. 1 Abs. 2 und 4 Vereinbarung über einen Konsultationsmechanismus, BGBl. I Nr. 35/1999')
  })

  it('calls a Land\'s constitution by one word within its block', () => {
    for (const l of RECHTSLAGE_LAENDER) {
      const words = new Set(Object.values(l.rows).flatMap((row) => row.match(/in der (Landesverfassung|Landesordnung|Stadtverfassung) nicht geregelt/g) ?? []))
      expect(words.size, l.name).toBeLessThanOrEqual(1)
    }
  })

  /* 04.12.2026: „Was diese Seite nicht sagt" left the foot of the page; each sentence stands in its table's „Methode". */
  it('the table\'s „Methode" keeps the proof behind „Praxis" and says what was not read', () => {
    const method = readFileSync('app/components/method/MethodRechtslageBegutachtung.vue', 'utf8')
    for (const text of ['Volltextsuche im Bundesrecht', 'Richtlinien der', 'Bezirkshauptmannschaften', ':to="EU_COUNTRY_PATH"']) expect(method).toContain(text)
  })

  it('every fact names a source', () => {
    for (const f of [...RECHTSLAGE_BUND.facts, ...RECHTSLAGE_LAENDER_ALL]) expect(f.sources.length, f.label).toBeGreaterThan(0)
  })

  /* 04.12.2026: the table „Begutachtung" replaced the blocks per Land. */
  it('the table has the Bund first, then every Land, a short answer in every cell, and opens the Bund at #vorlage', () => {
    const rows = begutachtungRows()
    expect(rows.map((r) => r.id)).toEqual([RECHTSLAGE_ANCHOR.bund, ...RECHTSLAGE_LAENDER.map((l) => l.id)])
    expect(rows[0]!.anchors).toEqual([RECHTSLAGE_ANCHOR.vorlage])
    for (const r of rows) for (const c of BEGUTACHTUNG_COLUMNS) expect(r.cells[c.key]?.trim().length, `${r.id}/${c.key}`).toBeGreaterThan(0)
  })

  it('a short answer is one word or a number, the first column follows the Land\'s state, and every answer of the scale is a mark the legend names', () => {
    const state = { required: 'vorgeschrieben', byDecision: 'auf Beschluss', notInConstitution: 'Praxis' } as const
    for (const l of RECHTSLAGE_LAENDER) {
      expect(l.short.laws, l.land).toBe(state[l.duty])
      for (const v of Object.values(l.short)) expect(v.split('\n')[0]!.split(' ').length, `${l.land}: ${v}`).toBeLessThanOrEqual(4)
    }
    expect(RECHTSLAGE_BUND.short.laws).toBe('Praxis')
    // 04.12.2026: the scale's answers are marks, and every mark a cell draws stands in the legend.
    const inLegend = new Set(BEGUTACHTUNG_DE.legend.flatMap((l) => l.entries.map((e) => e.mark)))
    for (const r of begutachtungRows()) {
      for (const key of ['laws', 'ordinances', 'motions', 'who'] as const) {
        if (r.id === RECHTSLAGE_ANCHOR.bund && key === 'motions') continue
        expect(BEGUTACHTUNG_MARKS[r.cells[key]], `${r.id}/${key}: ${r.cells[key]}`).toBeDefined()
      }
      for (const v of Object.values(r.cells)) {
        const m = BEGUTACHTUNG_MARKS[v.split('\n')[0]!]
        if (m) expect(inLegend.has(m.mark), `${r.id}: ${v}`).toBe(true)
      }
    }
    expect(RECHTSLAGE_MUTED).toEqual(['nicht geregelt'])
  })

  /* 04.12.2026: the links of /zahlen (#vorlage), /datenlage (a Land's slug) and the other table land on an open row. */
  it('an address\'s hash opens its row: by the row\'s id, by an anchor inside it, never by an unknown or empty hash', () => {
    const rows = begutachtungRows()
    expect(rowForHash(rows, '#bund')?.id).toBe(RECHTSLAGE_ANCHOR.bund)
    expect(rowForHash(rows, `#${RECHTSLAGE_ANCHOR.vorlage}`)?.id).toBe(RECHTSLAGE_ANCHOR.bund)
    const land = RECHTSLAGE_LAENDER[0]!
    expect(rowForHash(rows, land.id)?.id).toBe(land.id)
    expect(rowForHash(rows, '#gibt-es-nicht')).toBeUndefined()
    expect(rowForHash(rows, '#')).toBeUndefined()
    expect(rowForHash(rows, '')).toBeUndefined()
  })

  it('the table ties each row\'s button to its opened row, and gives each column group its own <colgroup> (WCAG 1.3.1)', () => {
    const table = readFileSync('app/components/rechtslage/RechtslageTable.vue', 'utf8')
    expect(table).toContain(':aria-controls="detailId(row.id)"')
    expect(table).toContain(':id="detailId(row.id)"')
    expect(table).toMatch(/<colgroup v-for="\(run, gi\) in runs"/)
    expect(table).toContain('scope="colgroup"')
  })
})
