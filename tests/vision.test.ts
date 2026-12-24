import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BEDINGUNGEN } from '../shared/utils/bedingungen'
import { BEDINGUNGEN_GESETZE } from '../shared/utils/bedingungenGesetze'
import { todayIso } from '../shared/utils/format'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { LAND_CODES, LAND_NAME, LAND_SLUG } from '../shared/utils/laender'
import { PAGE_NAME_DE } from '../shared/utils/pageNames'
import { VISION_GAPS_PATH, VISION_PATH, VISION_CHANGES_PATH, visionSourceHref } from '../shared/utils/visionAddress'
import {
  VISION_AENDERUNGEN,
  VISION_INSTITUTIONEN,
  VISION_NICHT_HIER,
  VISION_AENDERN_DE,
  VISION_UNABHAENGIG,
  VISION_WEG_STATIONEN,
  visionAenderungId,
  visionAenderungTo,
  visionOffen,
  visionStrecke,
  visionTeile,
  visionWer,
} from '../app/utils/visionAenderungen'
import { VISION_BEISPIEL, VISION_BEISPIEL_DE, VISION_BEISPIEL_LUECKEN, VISION_BEISPIEL_STATIONEN } from '../app/utils/visionBeispiel'
import {
  VISION_BESTAND,
  VISION_BETRIFFT,
  VISION_FRAGEN,
  VISION_HAEUFIG,
  VISION_STATIONEN,
  VISION_STELLEN,
  visionAntworten,
  visionLuecken,
  visionStand,
  type VisionStation,
} from '../app/utils/visionBestand'
import { visionOpenAt, visionOpenTo, visionToggleTo } from '../app/utils/visionMarks'
import * as TEXTE from '../app/utils/visionTexte'
import * as ZIEL from '../app/utils/visionZiel'

/* `/vision` (23.12.2026): the one page that states a goal. What the
 * inventory says is held against its evidence, every gap of the example
 * against a change that closes it, and the texts against the page's rules
 * (`docs/decisions/vision.md`). */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const STATION_DE: Record<VisionStation, string> = { entwurf: 'Entwurf', begutachtung: 'Begutachtung', vorlage: 'Regierungsvorlage', parlament: 'Parlament' }

/** The memo's rows: publisher, station and question to the state it proves. */
function evidence(): Map<string, { stand: string; beleg: string }> {
  const rows = new Map<string, { stand: string; beleg: string }>()
  const tables = read('docs/research/vision-bestandsaufnahme.md').split(/^## /m).find((s) => s.startsWith('3. '))!
  for (const block of tables.split(/^### /m).slice(1)) {
    const stelle = block.slice(0, block.indexOf('\n')).trim()
    for (const line of block.split('\n')) {
      const [, station, frage, stand, beleg] = line.split('|').map((c) => c.trim())
      if (!beleg || station === 'Station' || station!.startsWith('--')) continue
      rows.set(`${stelle}|${station}|${frage}`, { stand: stand!, beleg })
    }
  }
  return rows
}

describe('the inventory of the ten', () => {
  const rows = evidence()
  const answers = VISION_STELLEN.flatMap(({ key, name }) => VISION_STATIONEN.flatMap((station) =>
    visionAntworten(key, station).map((a) => ({ ...a, name, station, row: rows.get(`${name}|${STATION_DE[station]}|${VISION_FRAGEN[a.frage]}`) }))))

  it('stands in the order of the Länder, the Bund first, never by how much is there', () => {
    expect(VISION_STELLEN.map((s) => s.name)).toEqual(['Bund', ...LAND_CODES.map((l) => LAND_NAME[l])])
  })

  it('has evidence for every answer, and the evidence says the same state', () => {
    const STATE = { ja: 'ja', 'ja, bis auf Einzelfälle': 'ja', 'ja, an ein bis zwei Fällen gelesen': 'ja', 'Lücke belegt': 'fehlt', 'für Programme gesperrt': 'gesperrt' } as Record<string, string>
    expect(answers).toHaveLength(210)
    for (const a of answers) {
      const at = `${a.name}, ${a.station}, ${a.frage}`
      expect(a.row, at).toBeDefined()
      expect(STATE[a.row!.stand], at).toBe(a.stand)
      expect(a.worte, at).toMatch(/\.\)?$/)
    }
  })

  it('counts in the memo what the memo holds', () => {
    const all = [...rows.values()]
    const n = (stand: string) => all.filter((r) => r.stand === stand).length
    const text = read('docs/research/vision-bestandsaufnahme.md').replace(/\s+/g, ' ')
    expect(all).toHaveLength(250)
    expect(text).toContain(`${all.length} Prüfungen, keine offen: ${n('ja')} ja, ${n('ja, bis auf Einzelfälle')} ja bis auf Einzelfälle, ${n('ja, an ein bis zwei Fällen gelesen')} ja an ein bis zwei Fällen, ${n('Lücke belegt')} Lücken, ${n('für Programme gesperrt')} gesperrt.`)
  })

  it('names in the evidence of every given answer how many cases it rests on', () => {
    for (const a of answers.filter((a) => a.stand === 'ja')) {
      // Days and years are no count.
      const beleg = a.row!.beleg.replace(/\b\d\d\.\d\d\.\d{4}\b|\b(19|20)\d\d\b/g, '')
      expect(beleg, `${a.name}, ${a.station}, ${a.frage}`).toMatch(/\d/)
    }
  })

  it('says in the words where an answer was read on one or two cases only', () => {
    const thin = answers.filter((a) => a.row!.stand.startsWith('ja, an ein'))
    expect(thin.length).toBeGreaterThan(0)
    for (const a of thin) expect(a.worte, `${a.name}, ${a.station}, ${a.frage}`).toMatch(/gelesen|geöffnet/)
  })

  it('names in the words the slip that makes no gap, and out of how many', () => {
    const slips = answers.filter((a) => a.row!.stand === 'ja, bis auf Einzelfälle')
    expect(slips.map((a) => `${a.name}, ${a.station}, ${a.frage}`)).toEqual(['Bund, entwurf, zusammenhang', 'Oberösterreich, parlament, zusammenhang', 'Steiermark, parlament, text'])
    for (const a of slips) expect(a.worte, a.name).toMatch(/Bei (einem|zwei) von (zwölf|17|155) /)
  })

  it('derives a station\'s state from its answers: one proven gap makes it „teilweise", a closed register alone „gesperrt"', () => {
    for (const { key } of VISION_STELLEN) {
      for (const station of VISION_STATIONEN) {
        const states = new Set(visionAntworten(key, station).map((a) => a.stand))
        const stand = visionStand(key, station)
        if (stand === 'ja') expect([...states]).toEqual(['ja'])
        if (stand === 'teils') expect(states.has('fehlt') && states.size > 1).toBe(true)
        if (stand === 'gesperrt') expect(states.has('gesperrt') && !states.has('fehlt')).toBe(true)
        if (stand === 'fehlt') expect([...states]).toEqual(['fehlt'])
      }
    }
    expect(visionStand('sbg', 'entwurf')).toBe('ja')
    // Two of 155 drafts carry out or accompany a directive and name none: a slip, no gap.
    expect(visionStand('bund', 'entwurf')).toBe('ja')
    expect(visionStand('t', 'vorlage')).toBe('gesperrt')
    expect(visionStand('sbg', 'vorlage')).toBe('teils')
  })

  it('counts per gap how many of the ten have it, most first, and names no Land that has it', () => {
    expect(VISION_HAEUFIG.map((h) => h.stellen)).toEqual([8, 8, 7, 5, 5, 4])
    expect(visionLuecken('vorlage', 'zusammenhang')).toBe(7)
    for (const h of VISION_HAEUFIG) for (const land of Object.values(LAND_NAME)) expect(h.text).not.toContain(land)
    // No gap that more of the ten have is left out of the list.
    const all = VISION_STATIONEN.flatMap((s) => VISION_BETRIFFT[s].map((f) => visionLuecken(s, f)))
    expect(all.filter((n) => n > 4)).toHaveLength(5)
  })

  it('names under a gap everyone proven to have closed it, nobody read on one or two cases only, and apart who is closed to programs', () => {
    for (const h of VISION_HAEUFIG) {
      // The ten, each once: so the meter's empty cells are the names under it, and Tirol's register is no closed gap.
      expect(h.stellen + h.geloest.length + h.gesperrt.length, h.text).toBe(VISION_STELLEN.length)
      const stand = (name: string) => rows.get(`${name}|${STATION_DE[h.station]}|${VISION_FRAGEN[h.frage]}`)!.stand
      for (const s of h.geloest) expect(stand(s.name), `${s.name}: ${h.text}`).toMatch(/^ja(, bis auf Einzelfälle)?$/)
      // „Jede davon ist anderswo schon geschlossen."
      expect(h.geloest.length, h.text).toBeGreaterThan(0)
    }
    expect(VISION_HAEUFIG.map((h) => h.geloest.length)).toEqual([1, 1, 2, 4, 4, 6])
    expect(TEXTE.VISION_UEBERBLICK_DE.haeufigText).toContain('Jede davon ist anderswo schon geschlossen.')
  })

  it('gives every one of the ten a licence of its own, with its words', () => {
    for (const { key } of VISION_STELLEN) expect(VISION_BESTAND[key].lizenz.worte.length, key).toBeGreaterThan(10)
  })
})

describe('the example and what would have to change', () => {
  it('has a change for every gap and a gap for every change', () => {
    expect(visionOffen()).toEqual({ ohneAenderung: [], ohneLuecke: [] })
    for (const feld of VISION_BEISPIEL_LUECKEN) {
      if (VISION_NICHT_HIER.includes(feld)) continue
      expect(visionWer(feld).length, feld).toBeGreaterThan(0)
    }
  })

  it('answers every question at every station, today and in the goal', () => {
    for (const [frage, zeile] of Object.entries(VISION_BEISPIEL)) {
      for (const { key } of VISION_BEISPIEL_STATIONEN) {
        const feld = zeile[key]
        expect(feld.ziel, `${frage}:${key}`).toBeTruthy()
        expect(Boolean(feld.stand), `${frage}:${key}`).toBe(Boolean(feld.heute))
      }
    }
  })

  it('speaks of the Land\'s laws and of no single one, and calls missing only what the overview does', () => {
    expect(JSON.stringify([VISION_BEISPIEL, VISION_BEISPIEL_STATIONEN, VISION_BEISPIEL_DE])).not.toMatch(/LGBl|Nr\. \d|§ \d|\d\d\.\d\d\.\d{4}/)
    expect(JSON.stringify(VISION_AENDERUNGEN)).not.toContain('diesem Gesetz')
    for (const station of VISION_STATIONEN) {
      for (const { frage, stand } of visionAntworten('sbg', station)) {
        const hier = VISION_BEISPIEL[frage][station === 'parlament' ? 'landtag' : station].stand
        if (stand === 'fehlt') expect(hier, `${frage}, ${station}`).not.toBe('ja')
        if (hier === 'fehlt') expect(stand, `${frage}, ${station}`).toBe('fehlt')
      }
    }
  })

  it('numbers the changes through, and a „Nr. 10" in a text links the change, a Vorlage\'s number does not', () => {
    expect(VISION_AENDERUNGEN.map((a) => a.nr)).toEqual(VISION_AENDERUNGEN.map((_, i) => i + 1))
    expect(visionAenderungId(7)).toBe('aenderung-7')
    expect(visionTeile('als Daten zusammen mit Nr. 1 und 13').filter((t) => t.nr).map((t) => t.nr)).toEqual([1, 13])
    expect(visionTeile('Vorlage Nr. 467').some((t) => t.nr)).toBe(false)
    // The link opens the change from any of the three parts.
    expect(visionAenderungTo(7)).toEqual({ path: VISION_CHANGES_PATH, query: { aenderung: '7' }, hash: '#aenderung-7' })
    // Every text comes back whole.
    for (const a of VISION_AENDERUNGEN) expect(visionTeile(a.schon).map((t) => t.text).join('')).toBe(a.schon)
  })

  it('says at a question without a standard what the goal is, and leads to the change that holds it', () => {
    for (const [frage, { standard, ziel }] of Object.entries(TEXTE.VISION_FRAGE_DE)) {
      expect(Boolean(ziel), frage).toBe(standard === 'fehlt')
      if (!ziel) continue
      const change = VISION_AENDERUNGEN.find((a) => a.nr === ziel.aenderung)
      expect(change?.felder.some((f) => f.startsWith(`${frage}:`)), frage).toBe(true)
    }
  })

  it('counts the changes the lead counts, by institution', () => {
    const own = (i: number) => VISION_INSTITUTIONEN[i]!.aenderungen
    expect(VISION_AENDERUNGEN).toHaveLength(13)
    expect(own(0).filter((a) => a.braucht === 'anweisung')).toHaveLength(3)
    expect(own(1).filter((a) => a.braucht === 'entscheidung')).toHaveLength(4)
  })

  it('describes each standard the changes name once, and no other', () => {
    // „neue Regel" is the one that does not exist yet, and has no description to link.
    const named = new Set(VISION_AENDERUNGEN.flatMap((a) => a.standards))
    named.delete('neue Regel')
    expect(ZIEL.VISION_STANDARDS_DE.liste.map((s) => s.name).sort()).toEqual([...named].sort())
  })

  it('names as „Schon heute" at a change who has closed its gap in the inventory', () => {
    const geloest = (station: string, frage: string) => VISION_HAEUFIG.find((h) => h.station === station && h.frage === frage)!.geloest.map((l) => l.name)
    const kurz = (nr: number) => VISION_AENDERUNGEN.find((a) => a.nr === nr)!.kurz
    for (const name of [...geloest('vorlage', 'zusammenhang'), ...geloest('vorlage', 'mitreden')]) expect(kurz(2)).toContain(name)
    for (const name of geloest('parlament', 'text')) expect(kurz(7)).toContain(name)
    for (const name of geloest('parlament', 'mitreden')) expect(kurz(8)).toContain(name)
  })

  it('names at Nr. 5 and 6 only who answers it in the inventory, as many as the line says', () => {
    for (const [nr, station] of [[5, 'vorlage'], [6, 'parlament']] as const) {
      const { kurz, schon } = VISION_AENDERUNGEN.find((a) => a.nr === nr)!
      const genannt = VISION_STELLEN.filter((s) => schon.includes(s.name))
      expect(kurz).toContain('Bund und vier Länder')
      expect(genannt.map((s) => s.key)).toContain('bund')
      expect(genannt).toHaveLength(5)
      for (const s of genannt) expect(VISION_BESTAND[s.key].stationen[station].ereignis?.[0], `Nr. ${nr}: ${s.name}`).toBe('ja')
    }
  })

  it('calls a change independent only where its words name no other and its standard exists', () => {
    expect(VISION_UNABHAENGIG.map((a) => a.nr)).toEqual([4, 6, 9])
    expect(visionTeile(VISION_AENDERN_DE.lead).filter((t) => t.nr).map((t) => t.nr)).toEqual([4, 6, 9])
    for (const a of VISION_UNABHAENGIG) expect(a.standards, a.titel).not.toContain('neue Regel')
  })

  it('places every change on the law\'s way', () => {
    for (const a of VISION_AENDERUNGEN) {
      const { von, bis } = visionStrecke(a)
      expect(von, a.titel).toBeGreaterThanOrEqual(0)
      expect(bis, a.titel).toBeLessThan(VISION_WEG_STATIONEN.length)
      expect(bis, a.titel).toBeGreaterThanOrEqual(von)
    }
  })
})

describe('the figures in the texts', () => {
  const { accounts } = BEDINGUNGEN

  it('hold for the record they come from', () => {
    expect(VISION_BESTAND.bund.stationen.vorlage.mitreden[1]).toContain(`${accounts.classes[3]} von ${accounts.vorlagen} Vorlagen`)
    expect(JSON.stringify(ZIEL.VISION_EINWAENDE_DE)).toContain(`den ${accounts.vorlagen} Regierungsvorlagen dieser Gesetzgebungsperiode, die aus einem begutachteten Entwurf entstanden, sagen ${accounts.classes[3]} nichts`)
  })

  it('mark the end of the Frist on ten sheets, which all ten name while it runs', () => {
    expect(ZIEL.VISION_NUTZEN_DE.aufbau.heute.zahl).toBe(String(VISION_STELLEN.length))
    expect(ZIEL.VISION_NUTZEN_DE.aufbau.heute.marke).toBe('das Ende der Frist')
    for (const { key, name } of VISION_STELLEN) {
      const { ereignis, mitreden } = VISION_BESTAND[key].stationen.begutachtung
      // Published as the day's answer or as the one on taking part; Tirol's second is closed to programs.
      const named = [ereignis, mitreden].some(([mark, words]) => (mark === 'ja' && words.includes('Frist')) || words.startsWith('Das Ende der Frist steht da'))
      expect(named, name).toBe(true)
    }
  })

  it('of the six findings stand three for each side, each with its evidence', () => {
    const { gruppen } = TEXTE.VISION_WARUM_DE
    expect(gruppen.map((g) => g.funde.length)).toEqual([3, 3])
    // The same two sides as in „Wem es nützt", so trouble and gain answer each other.
    expect(ZIEL.VISION_NUTZEN_DE.gruppen.map((g) => g.heading)).toEqual(expect.arrayContaining(gruppen.map((g) => g.heading)))
    const proof = read('docs/research/vision-bestandsaufnahme.md').split(/^## /m).find((s) => s.startsWith('6. '))!
    const [orte, weg, antwort, laender, listed, meldungen] = gruppen.flatMap((g) => g.funde)
    expect(orte!.zahl).toBe(String(VISION_STELLEN.length))
    expect(`${weg!.zahl} ${weg!.von}`).toBe(`${visionLuecken('vorlage', 'zusammenhang')} von ${VISION_STELLEN.length}`)
    expect(`${antwort!.zahl} ${antwort!.von}`).toBe(`${accounts.classes[3]} von ${accounts.vorlagen}`)
    expect(proof).toContain(`| ${antwort!.zahl} ${antwort!.von} Regierungsvorlagen sagen nichts darüber`)
    expect(proof).toContain(`| ${laender!.zahl} Länder mit eigenen Gesetzesentwürfen`)
    expect(proof).toContain(`| ${listed!.zahl} ${listed!.von} überfälligen EU-Richtlinien`)
    expect(proof).toContain(`| ${meldungen!.zahl} Meldungen`)
  })

  it('name the Länder of the overdue directives no more than the official list does', () => {
    for (const f of TEXTE.VISION_WARUM_DE.gruppen.flatMap((g) => g.funde)) {
      for (const land of Object.values(LAND_NAME)) expect(JSON.stringify(f), f.heading).not.toContain(land)
    }
  })

  it('say „meist ohne" of the way over members of parliament, which had one in some cases', () => {
    const { antragLaws, groups } = BEDINGUNGEN_GESETZE.movers
    const kinds = groups.flatMap((g) => g.laws.map((l) => l.kind))
    expect(kinds).toHaveLength(antragLaws)
    const none = kinds.filter((k) => k === 'none').length
    expect(none * 2, '„meist ohne … Begutachtung"').toBeGreaterThan(antragLaws)
    expect(kinds.some((k) => k !== 'none' && k !== 'unknown'), 'or it could say „ohne"').toBe(true)
    expect(TEXTE.VISION_WEGE_DE.abgeordnete.ohne).toMatch(/^meist ohne .*Begutachtung$/)
  })

  it('show the day of the reading, no later one', () => {
    const [d, m, y] = TEXTE.VISION_UEBERBLICK_DE.asOf.split('.')
    // By the calendar in Vienna: after midnight there it is still yesterday in UTC.
    expect(`${y}-${m}-${d}` <= todayIso()).toBe(true)
  })
})

describe('the page\'s rules for its words', () => {
  const texts = ['visionTexte', 'visionZiel', 'visionBeispiel', 'visionAenderungen', 'visionBestand'].map((f) => read(`app/utils/${f}.ts`).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''))
  const all = texts.join('\n')

  it('is a goal and no plan: no step, no date to reach it, no demand on someone', () => {
    expect(PAGE_NAME_DE[VISION_PATH]).toContain('Vision')
    expect(TEXTE.VISION_DE.lead[0]).toContain('sollte')
    expect(ZIEL.VISION_BEGONNEN_DE.lead).toContain('Eine Zusage')
    expect(all).not.toMatch(/Schritt|Fahrplan|Etappe|Roadmap/)
    expect(all).not.toMatch(/fordern|muss endlich|verlangen wir/)
  })

  it('says nothing it has not checked, and keeps the gap words to the monitor\'s own gaps', () => {
    expect(all).not.toMatch(/nicht geprüft|vermutlich|wahrscheinlich/)
    // „Nicht im Monitor" names a gap of ours; this page is about what is published.
    expect(all).not.toContain(GAP_LEAD_DE.outOfScope)
  })

  it('never says that a program could not read a PDF or a website', () => {
    expect(all).not.toMatch(/Programm\b[^.]{0,25}lesen kann[.']|nicht nur ein Mensch/)
  })

  it('has one term for what the ten should share, explained the same way wherever it is asked for', () => {
    // „als Daten" stands once, in the sentence that explains the term.
    expect(all).not.toMatch(/[Aa]ufbereitet|(?:derselben|dieselbe|einheitliche[nr]?) Datenstruktur|Datenschema|als Daten(?!, die Programme direkt abrufen können)/)
    for (const text of [ZIEL.VISION_NUTZEN_DE.lead, ZIEL.VISION_RIS_DE.text, TEXTE.VISION_FRAGEN_DE.lead, VISION_BEISPIEL_DE.erklaerung]) expect(text).toContain('dieselben Angaben in derselben Ordnung')
    expect(VISION_BEISPIEL_DE.tabelle).toContain('gemeinsame Datenstruktur')
  })

  it('keeps the house words and writes no address of the site', () => {
    expect(all).not.toMatch(/Paragraf\b|Ressort|Anordnung/)
    expect(all).not.toMatch(/begutachtungs-monitor\.at/)
  })
})

describe('the three parts', () => {
  it('are pages of the site, each by the name the links between them use', () => {
    expect(TEXTE.VISION_TEILE.map((t) => t.path)).toEqual([VISION_PATH, VISION_GAPS_PATH, VISION_CHANGES_PATH])
    for (const { path, name } of TEXTE.VISION_TEILE.slice(1)) expect(PAGE_NAME_DE[path as keyof typeof PAGE_NAME_DE]).toBe(`Vision: ${name}`)
  })

  it('each have their sources', () => {
    for (const { key } of TEXTE.VISION_TEILE) expect(TEXTE.VISION_QUELLEN[key].length, key).toBeGreaterThan(0)
  })
})

describe('the address', () => {
  it('opens a publisher\'s row by the parameter `/datenlage` had, and nothing for an unknown one', () => {
    expect(visionSourceHref('t')).toBe(`${VISION_GAPS_PATH}?quelle=tirol#tirol`)
    const ids = ['bund', ...LAND_CODES.map((l) => LAND_SLUG[l])]
    const at = (value: unknown) => visionOpenAt(value, ids, VISION_STATIONEN)
    expect(at('tirol')).toEqual({ zeile: 'tirol', spalte: null })
    expect(at('atlantis')).toBeNull()
    expect(at('atlantis.vorlage')).toBeNull()
    expect(at(undefined)).toBeNull()
    expect(at(['tirol', 'wien'])).toEqual({ zeile: 'tirol', spalte: null })
  })

  it('opens one station of a row, and the row whole for a station nobody knows', () => {
    const at = (value: string) => visionOpenAt(value, ['tirol'], VISION_STATIONEN)
    expect(at('tirol.vorlage')).toEqual({ zeile: 'tirol', spalte: 'vorlage' })
    expect(at('tirol.senat')).toEqual({ zeile: 'tirol', spalte: null })
  })

  it('writes the address it reads, closes what is open and leaves the other table alone', () => {
    const query = { frage: 'text', quelle: 'tirol.vorlage' }
    const vorlage = { zeile: 'tirol', spalte: 'vorlage' }
    expect(visionToggleTo(query, 'quelle', { zeile: 'wien', spalte: 'entwurf' }, vorlage)).toEqual({ query: { frage: 'text', quelle: 'wien.entwurf' } })
    expect(visionToggleTo(query, 'quelle', { zeile: 'tirol', spalte: null }, vorlage)).toEqual({ query: { frage: 'text', quelle: 'tirol' } })
    expect(visionToggleTo(query, 'quelle', vorlage, vorlage)).toEqual({ query: { frage: 'text' } })
  })

  it('opens a cell from elsewhere on the page and brings its row into view', () => {
    expect(visionOpenTo({ frage: 'text', quelle: 'tirol' }, 'quelle', { zeile: 'salzburg', spalte: 'vorlage' }))
      .toEqual({ query: { frage: 'text', quelle: 'salzburg.vorlage' }, hash: '#salzburg' })
  })

  it('takes over the old one for good', () => {
    expect(read('nuxt.config.ts')).toMatch(/'\/datenlage': \{[^}]*301/)
  })
})
