import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BEDINGUNGEN } from '../shared/utils/bedingungen'
import { BEDINGUNGEN_GESETZE } from '../shared/utils/bedingungenGesetze'
import { formatDateDe, todayIso } from '../shared/utils/format'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { LAND_CODES, LAND_NAME, LAND_SLUG } from '../shared/utils/laender'
import { PAGE_NAME_DE } from '../shared/utils/pageNames'
import { VISION_CHANGES_PATH, VISION_GAPS_PATH, VISION_PATH, visionSourceHref, visionSourceId, type VisionStelle } from '../shared/utils/visionAddress'
import {
  VISION_BESTAND,
  VISION_FRAGEN,
  VISION_STATIONEN,
  VISION_STELLEN,
  visionAntworten,
  visionLuecken,
  visionStand,
  type VisionFrage,
  type VisionStation,
} from '../app/utils/visionBestand'
import * as VORSCHLAG from '../app/utils/visionDatenstruktur'
import {
  VISION_ANTWORTEN,
  VISION_ANTWORTEN_NAME,
  VISION_DOKUMENTE,
  VISION_EIGENES,
  VISION_GEMEINSAM,
  VISION_LISTE_DE,
  VISION_LISTENZEILEN,
  visionGewaehlt,
  visionGezaehlt,
  visionGezaehltBei,
  visionListe,
  visionListHref,
  visionSchonBei,
  visionWerKann,
  visionZeichen,
  type VisionListengruppe,
} from '../app/utils/visionHaekchen'
import { visionOpenAt, visionToggleTo } from '../app/utils/visionMarks'
import * as MELDEN from '../app/utils/visionMelden'
import * as TEXTE from '../app/utils/visionTexte'
import * as ZIEL from '../app/utils/visionZiel'

/* `/vision` (23.12.2026): the one page that states a goal. What the
 * inventory and the checklist say is held against its evidence, the list
 * against our proposal, and the texts against the page's rules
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

  it('marks the Gesetzblatt „teilweise" exactly where it names its Vorlage nowhere', () => {
    const ohne = VISION_STELLEN.filter(({ key }) => /nennt die Vorlage nicht/.test(VISION_EIGENES[key].kaestchen['gesetzblatt.vorlage']![1]))
    expect(ohne.map((s) => s.key)).toEqual(['ktn'])
    expect(VISION_STELLEN.filter(({ key }) => VISION_BESTAND[key].gesetzblatt)).toEqual(ohne)
  })

  it('gives every one of the ten a licence of its own, with its words', () => {
    for (const { key } of VISION_STELLEN) expect(VISION_BESTAND[key].lizenz.worte.length, key).toBeGreaterThan(10)
  })
})

/** The memo's rows on the boxes the overview does not decide. */
function boxEvidence(): Map<string, { stand: string; beleg: string }> {
  const STAND: Record<string, string> = { vorhanden: 'ja', 'fehlt ganz oder teils': 'fehlt', 'nicht einsehbar': 'gesperrt' }
  const rows = new Map<string, { stand: string; beleg: string }>()
  const section = read('docs/research/vision-bestandsaufnahme.md').split(/^## /m).find((s) => s.startsWith('5. '))!
  for (const line of section.split('\n')) {
    const [, wer, dokument, kaestchen, stand, beleg] = line.split('|').map((c) => c.trim())
    const haken = STAND[stand ?? '']
    if (beleg && haken) rows.set(`${wer}|${dokument}|${kaestchen}`, { stand: haken, beleg })
  }
  return rows
}

describe('the checklist', () => {
  const rows = boxEvidence()
  const listen = VISION_STELLEN.map((s) => ({ ...s, zeilen: visionListe(s.key).flatMap((g) => g.zeilen) }))
  const dokument = (key: string) => VISION_DOKUMENTE.find((d) => d.key === key)!
  /** The row a box rests on: the publisher's own, or one for all of them. */
  const beleg = (stelle: string, dok: string, punkt: string) =>
    rows.get(`${stelle}|${dok}|${punkt}`) ??
    (stelle === 'Bund' ? undefined : rows.get(`alle neun Länder|${dok}|${punkt}`)) ??
    rows.get(`alle zehn|${dok}|${punkt}`)

  it('has for every box of its own a row in the memo with the same state', () => {
    for (const { key, name } of VISION_STELLEN) {
      for (const [feld, [stand]] of Object.entries(VISION_EIGENES[key].kaestchen)) {
        const [dok, punkt] = feld.split('.') as [string, string]
        const angabe = dokument(dok).angaben.find((a) => a.key === punkt)
        expect(angabe, `${name}: ${feld}`).toBeDefined()
        expect(beleg(name, dokument(dok).name, angabe!.name)?.stand, `${name}: ${feld}`).toBe(stand)
      }
    }
  })

  it('has one for every box the overview does not ask about: an Antrag\'s, the answers and the entries on data.gv.at', () => {
    for (const { name, zeilen } of listen) {
      for (const z of zeilen) {
        for (const a of z.angaben) {
          const eigen = a.key === 'verzeichnis' || (z.key === 'vorlage' && a.key === 'antwort') || (z.key === 'antrag' && a.key !== 'lizenz')
          if (eigen) expect(beleg(name, z.name, a.name)?.stand, `${name}, ${z.name}: ${a.name}`).toBe(a.stand)
        }
      }
    }
  })

  it('has every document once in the proposal, under the structure its line asks for', () => {
    const gruppen = VORSCHLAG.VISION_VORSCHLAG
    for (const d of VISION_DOKUMENTE) {
      expect(gruppen.filter((g) => g.dokumente.some((x) => x.key === d.key)).map((g) => g.name), d.name).toEqual([d.struktur.name])
    }
    expect(gruppen.flatMap((g) => g.dokumente)).toHaveLength(VISION_DOKUMENTE.length + 1)
    // What is in the RIS is in its entry on data.gv.at; the two sources outside it need one each.
    expect(VISION_DOKUMENTE.filter((d) => d.angaben.some((a) => a.key === 'verzeichnis')).map((d) => d.struktur.name)).toEqual(['gemeinsame Felder', 'ELI‑DL'])
    expect(gruppen.at(-1)).toMatchObject({ name: 'DCAT‑AP', wo: 'auf data.gv.at', dokumente: [] })
  })

  it('says at every document of the proposal what „Tag" and „Station davor" are there, as rows', () => {
    const [kopf, ...dokumente] = VORSCHLAG.VISION_VORSCHLAG.flatMap((g) => g.dokumente)
    const alle = kopf!.felder.map((f) => f.name)
    expect(kopf!.hier).toBeUndefined()
    for (const d of dokumente) {
      expect(d.hier!.map((f) => f.name).slice(0, 2), d.name).toEqual(['Tag', 'Station davor'])
      for (const f of d.hier!) expect(alle, `${d.name}: ${f.name}`).toContain(f.name)
      for (const f of d.felder) expect(alle, `${d.name}: ${f.name}`).not.toContain(f.name)
    }
    // No sentence that speaks of an entry by its name from somewhere else.
    expect(JSON.stringify(VORSCHLAG.VISION_VORSCHLAG)).not.toMatch(/„(Tag|Station davor|Lizenz)“/)
  })

  it('explains a standard in the same words as the proposal, in every opened line', () => {
    const { VISION_VORSCHLAG, VISION_STANDARD_DE } = VORSCHLAG
    for (const kurz of Object.values(VISION_STANDARD_DE)) expect(VISION_VORSCHLAG.filter((g) => g.text.startsWith(kurz)), kurz).toHaveLength(1)
    for (const { name, zeilen } of listen) {
      for (const z of zeilen) {
        const kurz = Object.values(VISION_STANDARD_DE).find((k) => VISION_VORSCHLAG.find((g) => g.name === z.struktur!.name)!.text.startsWith(k))!
        expect(z.struktur!.was, `${name}: ${z.name}`).toBe(kurz)
      }
    }
  })

  it('says of the answers how often they are there today, the same in the line, its words and the memo', () => {
    const ZAHLWORT: Record<string, number> = { Keine: 0, Eine: 1, Drei: 3, Acht: 8, Neun: 9 }
    for (const { key, name, zeilen } of listen) {
      const box = zeilen.flatMap((z) => z.angaben).find((a) => a.key === 'antwort')!
      const zahl = VISION_ANTWORTEN[key]
      const { beleg } = rows.get(`${name}|Regierungsvorlage|${VISION_ANTWORTEN_NAME}`)!
      const [, wort] = /^(\S+) der letzten zehn Vorlagen mit Stellungnahmen /.exec(box.worte) ?? []
      expect(wort === undefined ? null : ZAHLWORT[wort], name).toBe(zahl)
      expect(box.zahl, name).toBe(zahl === null ? undefined : `in ${zahl} von 10 Vorlagen`)
      expect(beleg.startsWith(`${zahl} von 10`), name).toBe(zahl !== null)
    }
    // Wien takes the Stellungnahmen offline, and nobody looks into Tirol's register.
    expect(VISION_STELLEN.filter((s) => VISION_ANTWORTEN[s.key] === null).map((s) => s.name)).toEqual(['Tirol', 'Wien'])
    // The worry about the Stellungnahmen gives two of the counts.
    expect(JSON.stringify(ZIEL.VISION_EINWAENDE_DE)).toContain('In Niederösterreich sagen acht der letzten zehn Vorlagen mit Stellungnahmen von mindestens einer, was daraus wurde, in Salzburg neun.')
    expect([VISION_ANTWORTEN.noe, VISION_ANTWORTEN.sbg]).toEqual([8, 9])
  })

  it('says when the box of the answers is ticked, by the points the proposal lists', () => {
    const feld = VORSCHLAG.VISION_VORSCHLAG.flatMap((g) => g.dokumente).find((d) => d.key === 'vorlage')!.felder.find((f) => f.name === VISION_ANTWORTEN_NAME)!
    expect(feld.punkte!.map((p) => p.name)).toEqual(['Zeitpunkt', 'Herkunft', 'Vollständigkeit', 'Inhalt'])
    for (const { name, zeilen } of listen) {
      const box = zeilen.flatMap((z) => z.angaben).find((a) => a.key === 'antwort')!
      expect(Boolean(box.regel), name).toBe(box.stand !== 'ja')
      if (box.regel) expect(box.regel, name).toMatch(/wenn fünf Vorlagen in Folge so eine Liste haben/)
    }
  })

  it('says what an empty box waits for, as its own words do, and counts the rest for who is responsible', () => {
    for (const { key, name, zeilen } of listen) {
      for (const z of zeilen) {
        for (const p of [z.struktur!, ...z.angaben]) {
          const braucht = p.braucht ?? ''
          const worauf = /Feld im RIS|im RIS ein Feld/.test(braucht) ? 'felder' : /Vereinbarung mit dem Bundeskanzleramt/.test(braucht) ? 'ris' : /gemeinsame Regel von Bund und Ländern/.test(braucht) ? 'regel' : undefined
          expect(p.wartetAuf, `${name}, ${z.name}, ${p.name}`).toBe(worauf)
          if (worauf) expect(VISION_LISTENZEILEN).toContain(worauf)
          expect(visionZeichen(p), `${name}, ${z.name}, ${p.name}`).toBe(worauf ? 'wartet' : p.stand)
        }
        // A Land's own entries never wait for anyone: only its structure does.
        if (key !== 'bund') expect(z.angaben.some((a) => a.wartetAuf), `${name}, ${z.name}`).toBe(false)
      }
      const { da, von, gesperrt } = visionGezaehltBei(key)
      expect(visionListe(key).reduce((n, g) => n + visionWerKann(g).leer, 0), name).toBe(von - da - gesperrt)
      for (const g of visionListe(key)) expect(VISION_LISTE_DE.werKann(g)?.before ?? '', `${name}, ${g.name}`).not.toMatch(/undefined|\b0\b/)
    }
    expect(visionListe('stmk').map((g) => VISION_LISTE_DE.werKann(g))).toEqual([
      { before: '6 von 9 leeren Kästchen kann sie allein füllen, den Rest erst nach einer ', link: 'Lösung für alle zehn' },
      { before: '2 von 5 leeren Kästchen kann er allein füllen, den Rest erst nach einer ', link: 'Lösung für alle zehn' },
    ])
    // The sign, the legend and the opened line say it in the same words.
    expect(VISION_LISTE_DE.wartetAuf.toLowerCase()).toBe(`${VISION_LISTE_DE.legende.wartet.toLowerCase()}:`)
    expect(VISION_LISTE_DE.werKann(visionListe('t')[1]!)).toEqual({ before: 'Für die leeren Kästchen braucht er zuerst eine ', link: 'Lösung für alle zehn' })
  })

  it('has one for every first box, on the structure', () => {
    for (const { name, zeilen } of listen) {
      for (const z of zeilen) expect(beleg(name, z.name, z.struktur!.name)?.stand, `${name}: ${z.name}`).toBe(z.struktur!.stand)
    }
  })

  it('has one for every box of what is done once for all', () => {
    for (const g of VISION_GEMEINSAM) {
      for (const z of g.zeilen) for (const a of z.angaben) expect(rows.get(`${g.name}|${z.name}|${a.name}`)?.stand, `${g.name}: ${a.name}`).toBe(a.stand)
    }
  })

  it('leaves no row of the memo without its box', () => {
    const boxes = new Set([
      ...listen.flatMap(({ name, zeilen }) => zeilen.flatMap((z) => [z.struktur!.name, ...z.angaben.map((a) => a.name)].map((p) => `${name}|${z.name}|${p}`))),
      ...VISION_GEMEINSAM.flatMap((g) => g.zeilen.flatMap((z) => z.angaben.map((a) => `${g.name}|${z.name}|${a.name}`))),
    ])
    for (const key of rows.keys()) if (!key.startsWith('alle ')) expect(boxes.has(key), key).toBe(true)
  })

  it('says of an answer what the overview says, but for the boxes that ask more strictly', () => {
    const FRAGE: Record<string, [VisionStation, VisionFrage]> = {
      'entwurf.text': ['entwurf', 'text'], 'entwurf.beginn': ['begutachtung', 'ereignis'], 'entwurf.an': ['begutachtung', 'mitreden'], 'entwurf.eu': ['entwurf', 'zusammenhang'],
      'stellungnahmen.beim-entwurf': ['begutachtung', 'zusammenhang'],
      'vorlage.text': ['vorlage', 'text'], 'vorlage.entwurf': ['vorlage', 'zusammenhang'], 'vorlage.ergebnis': ['vorlage', 'mitreden'],
      'verfahren.eingang': ['vorlage', 'ereignis'], 'verfahren.abstimmung': ['parlament', 'ereignis'], 'verfahren.bericht': ['parlament', 'dokumente'], 'verfahren.mitreden': ['parlament', 'mitreden'],
      'beschluss.text': ['parlament', 'text'],
    }
    const anders: string[] = []
    for (const { key, name, zeilen } of listen) {
      for (const z of zeilen) {
        for (const a of z.angaben) {
          const frage = FRAGE[`${z.key}.${a.key}`]
          if (!frage) continue
          const [stand, worte] = (VISION_BESTAND[key].stationen[frage[0]] as Record<string, readonly [string, string]>)[frage[1]]!
          if (a.stand !== stand) anders.push(`${name}: ${z.key}.${a.key}`)
          else if (!VISION_EIGENES[key].kaestchen[`${z.key}.${a.key}`]) expect(a.worte, `${name}: ${z.key}.${a.key}`).toBe(worte)
        }
      }
    }
    // The RIS has no field for the first two; a day of another meeting is no arrival; „mehrstimmig" names nobody; Tirol's address stands outside its register.
    expect(anders).toEqual(['Bund: entwurf.an', 'Bund: entwurf.eu', 'Kärnten: verfahren.eingang', 'Oberösterreich: verfahren.abstimmung', 'Tirol: entwurf.an'])
  })

  it('has words behind every box, whole sentences without a claim about others', () => {
    const alle: VisionListengruppe[] = [...VISION_STELLEN.flatMap((s) => visionListe(s.key)), ...VISION_GEMEINSAM]
    for (const g of alle) {
      for (const z of g.zeilen) {
        for (const p of [...(z.struktur ? [z.struktur] : []), ...z.angaben]) expect(p.worte, `${g.name}, ${z.name}, ${p.name}`).toMatch(/^[A-ZÄÖÜ„\d].*\.\)?$/)
        // What is done once for all has its need at the line; the rest at each open box.
        if (VISION_GEMEINSAM.includes(g)) expect(z.braucht, z.name).toMatch(/^[a-zäöü].*\.$/)
        else expect(z.braucht, z.name).toBeUndefined()
        expect(z.wie, z.name).toMatch(/\.$/)
      }
    }
  })

  it('names every law that left the EU\'s directive out, as the memo does, and counts them the same', () => {
    const ZAHL: Record<string, number> = { eines: 1, drei: 3 }
    for (const { key, name } of VISION_STELLEN) {
      const [stand, worte] = VISION_EIGENES[key].kaestchen['gesetzblatt.eu']!
      const { beleg } = rows.get(`${name}|Gesetzblatt|EU‑Richtlinie`)!
      // „70 und 71/2026" is two laws of one year.
      for (const [nummer] of worte.matchAll(/\d+(?: und \d+)?\/20\d\d/g)) expect(beleg, `${name}: ${nummer}`).toContain(nummer)
      const wieViele = Object.keys(ZAHL).find((z) => new RegExp(`bis auf ${z}\\b|Bei ${z}\\b`).test(worte))
      if (wieViele) expect(beleg, name).toContain(wieViele === 'eines' ? 'leer trotz Umsetzung nur' : `leer trotz Umsetzung ${wieViele}`)
      // A closed gap says since when, and never that it is there still.
      if (/^Seit /.test(worte)) expect([stand, /Leer trotz Umsetzung (drei|vier)/.test(beleg)], name).toEqual(['ja', true])
    }
  })

  it('says at every box without a tick what it takes, and at no other', () => {
    for (const { name, zeilen } of listen) {
      for (const z of zeilen) {
        for (const p of [z.struktur!, ...z.angaben]) {
          const wo = `${name}, ${z.name}, ${p.name}`
          if (p.stand === 'ja') expect(p.braucht, wo).toBeUndefined()
          else expect(p.braucht, wo).toMatch(p.stand === 'gesperrt' ? /^die Erlaubnis, dass Programme dort lesen\.$/ : /^[a-zäöü].*\.$/)
        }
      }
    }
  })

  it('asks for the entries of our proposal', () => {
    const namen = (key: string) => VORSCHLAG.VISION_VORSCHLAG.flatMap((g) => g.dokumente).find((d) => d.key === key)!
    const kopf = namen('kopf').felder.map((f) => f.name)
    for (const d of VISION_DOKUMENTE) {
      const felder = [...kopf, ...namen(d.key).felder.map((f) => f.name)]
      for (const name of ['Text', 'Beginn der Frist', 'Ende der Frist', 'Stellungnahme an', 'EU‑Richtlinie', 'Lizenz', 'Ergebnis der Begutachtung', VISION_ANTWORTEN_NAME, 'Welche Klubs ihn einbringen', 'Was daraus wurde', 'Wer wie gestimmt hat', 'Ausschussbericht und Protokoll', 'Ob man noch mitreden kann']) {
        if (d.angaben.some((a) => a.name === name)) expect(felder, `${d.name}: ${name}`).toContain(name)
      }
    }
  })

  it('names who has a box ticked already in the order of the page, never the reader\'s own', () => {
    expect(visionSchonBei('gesetzblatt', 'vorlage', 'bund')!.map((s) => s.name)).toEqual(['Niederösterreich', 'Salzburg', 'Steiermark', 'Tirol', 'Wien'])
    expect(visionSchonBei('gesetzblatt', 'vorlage', 'w')!.map((s) => s.key)).not.toContain('w')
    expect(visionSchonBei('entwurf', 'struktur', 'sbg')!.map((s) => s.name)).toEqual(['Bund'])
    expect(visionSchonBei('verfahren', 'struktur', 'bund')).toEqual([])
    expect(visionSchonBei('regel', 'pflicht', 'bund')).toBeNull()
  })

  it('counts the boxes of one line, and says how many nobody could look at', () => {
    const gezaehlt = (stelle: VisionStelle, dok: string) => VISION_LISTE_DE.gezaehlt(visionGezaehlt(visionListe(stelle).flatMap((g) => g.zeilen).find((z) => z.key === dok)!))
    expect(gezaehlt('w', 'gesetzblatt')).toBe('5 von 5')
    expect(gezaehlt('t', 'entwurf')).toBe('3 von 8, 3 gesperrt')
    // A line without a structure counts its entries alone.
    expect(visionGezaehlt(VISION_GEMEINSAM[0]!.zeilen[0]!)).toEqual({ da: 0, von: 3, gesperrt: 0 })
  })

  it('counts at a publisher\'s name what its lines count, out of the same number for all ten', () => {
    for (const { key, name } of VISION_STELLEN) {
      const summe = { da: 0, von: 0, gesperrt: 0 }
      for (const z of visionListe(key).flatMap((g) => g.zeilen)) {
        const zeile = visionGezaehlt(z)
        summe.da += zeile.da
        summe.von += zeile.von
        summe.gesperrt += zeile.gesperrt
      }
      expect(visionGezaehltBei(key), name).toEqual(summe)
      expect(summe.von, name).toBe(visionGezaehltBei('bund').von)
    }
    // Where nobody could look, the name says so too.
    expect(VISION_LISTE_DE.gezaehlt(visionGezaehltBei('t'))).toMatch(/, \d+ gesperrt$/)
  })

  it('compares an entry of a document in the structure only with others that are in it too', () => {
    // The nine name the address on their websites; the RIS field the Bund lacks nobody has.
    expect(visionSchonBei('entwurf', 'an', 'bund')).toBeNull()
    expect(visionSchonBei('entwurf', 'beginn', 'bgld')!.map((s) => s.key)).toContain('bund')
  })

  it('ranks nothing: the ten stand in the page\'s order, whatever they count', () => {
    const code = ['app/utils/visionHaekchen.ts', 'app/components/vision/VisionListe.vue', 'app/components/vision/VisionListenDetail.vue'].map(read).join('\n')
    expect(code).not.toMatch(/\.sort\(|toSorted|reduce\(|%|Punkte\b.*Summe/)
    expect(listen.map((l) => l.name)).toEqual(['Bund', ...LAND_CODES.map((l) => LAND_NAME[l])])
  })

  it('stands under one address per publisher, and opens a line by its document', () => {
    expect(visionListHref('t')).toBe(`${VISION_CHANGES_PATH}?quelle=tirol#liste`)
    expect(visionGewaehlt('tirol').key).toBe('t')
    for (const value of [undefined, 'atlantis']) expect(visionGewaehlt(value).key).toBe('bund')
    expect(new Set(VISION_LISTENZEILEN).size).toBe(VISION_LISTENZEILEN.length)
    expect(visionOpenAt('vorlage', VISION_LISTENZEILEN, [])).toEqual({ zeile: 'vorlage', spalte: null })
    expect(visionOpenAt('unbekannt', VISION_LISTENZEILEN, [])).toBeNull()
  })

  it('hands an assistant a request in the person\'s own voice that asks first and sends nothing', () => {
    const text = MELDEN.visionAssistentText('https://example.org', 'post@example.org')
    expect(text).toContain('Öffne https://example.org/vision und https://example.org/vision/aenderungen.')
    // The page shows the Bund's list when nobody has chosen, so each Land's address has to be in the text.
    expect(text).toContain('https://example.org/vision/aenderungen?quelle=salzburg.')
    for (const { key, name } of VISION_STELLEN) if (key !== 'bund') expect(text, name).toContain(visionSourceId(key))
    expect(text.indexOf('Frag mich')).toBeLessThan(text.indexOf('Nenne mir'))
    expect(text).toContain('Verschicke nichts, bevor ich zugestimmt habe')
    // The address is for questions: what it sets going takes months, so it asks for no report.
    expect(text).toContain('Nur bei Fragen zur Vision selbst schreibe ich an post@example.org.')
    expect(text).toContain('hilf mir, die zuständige Stelle zu fragen')
    expect(text).toContain('Eine Meldung an den Begutachtungs-Monitor zählt nicht dazu')
    expect(text).not.toContain('Häkchen')
  })

  it('copies the request as it is read: each paragraph after its keyword, each address written out', () => {
    const absaetze = MELDEN.visionAssistentAbsaetze('post@example.org')
    const kopiert = MELDEN.visionAssistentText('https://example.org', 'post@example.org').split('\n\n')
    expect(kopiert).toHaveLength(absaetze.length)
    for (const [i, { stichwort }] of absaetze.entries()) expect(kopiert[i]!.startsWith(`${stichwort}: `), stichwort).toBe(true)
    expect(new Set(absaetze.map((a) => a.stichwort)).size).toBe(absaetze.length)
    // Every address of ours is a link on the page, none is left in the words.
    const teile = absaetze.flatMap((a) => a.teile)
    expect(teile.filter((t) => typeof t !== 'string')).toEqual([{ pfad: '/vision' }, { pfad: '/vision/aenderungen' }, { pfad: '/vision/aenderungen?quelle=salzburg' }])
    for (const teil of teile) if (typeof teil === 'string') expect(teil).not.toMatch(/https?:|\/vision/)
  })
})

describe('the seven questions', () => {
  it('says at the one without a standard what the goal is', () => {
    for (const [frage, { standard, ziel }] of Object.entries(TEXTE.VISION_FRAGE_DE)) expect(Boolean(ziel), frage).toBe(standard === 'fehlt')
  })

  it('names a standard only if the proposal explains it, with a link to its own description', () => {
    const gruppen = VORSCHLAG.VISION_VORSCHLAG
    for (const { standard, standardName } of Object.values(TEXTE.VISION_FRAGE_DE)) {
      if (standard !== 'vorhanden') continue
      for (const name of standardName.split(' und ')) expect(gruppen.some((g) => g.name === name || g.text.includes(name)), name).toBe(true)
    }
    // „gemeinsame Felder" is ours: there is no standard to link.
    for (const g of gruppen) expect(g.links.length > 0, g.name).toBe(g.key !== 'felder')
  })
})

describe('the figures in the texts', () => {
  const { accounts } = BEDINGUNGEN

  it('hold for the record they come from', () => {
    expect(VISION_BESTAND.bund.stationen.vorlage.mitreden[1]).toContain(`${accounts.classes[3]} von ${accounts.vorlagen} Vorlagen`)
    // „bis 28.11.2026 zwölf von 119, jeweils bei einzelnen Bestimmungen“.
    expect([accounts.classes[0], accounts.classes[1]]).toEqual([0, 12])
    expect(VISION_EIGENES.bund.kaestchen['vorlage.antwort']![1]).toContain(`bis ${formatDateDe(accounts.readOn)} zwölf von ${accounts.vorlagen}, jeweils bei einzelnen Bestimmungen`)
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
  const texts = ['visionTexte', 'visionZiel', 'visionBestand', 'visionHaekchen', 'visionDatenstruktur', 'visionMelden'].map((f) => read(`app/utils/${f}.ts`).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''))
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
    for (const text of [ZIEL.VISION_NUTZEN_DE.lead, ZIEL.VISION_RIS_DE.text, TEXTE.VISION_FRAGEN_DE.lead, VISION_LISTE_DE.einzelnLead]) expect(text).toContain('dieselben Angaben in derselben Ordnung')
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

  it('lead on to each other and back', () => {
    const rahmen = read('app/components/vision/VisionRahmen.vue')
    expect(rahmen).toContain('VISION_TEILE[at - 1]')
    expect(rahmen).toContain('VISION_TEILE[at + 1]')
    for (const t of TEXTE.VISION_TEILE) expect(t.tuer, t.name).toMatch(/\.$/)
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

  it('writes the address it reads, closes what is open and leaves the rest of it alone', () => {
    const query = { dokument: 'vorlage', quelle: 'tirol.vorlage' }
    const vorlage = { zeile: 'tirol', spalte: 'vorlage' }
    expect(visionToggleTo(query, 'quelle', { zeile: 'wien', spalte: 'entwurf' }, vorlage)).toEqual({ query: { dokument: 'vorlage', quelle: 'wien.entwurf' } })
    expect(visionToggleTo(query, 'quelle', { zeile: 'tirol', spalte: null }, vorlage)).toEqual({ query: { dokument: 'vorlage', quelle: 'tirol' } })
    expect(visionToggleTo(query, 'quelle', vorlage, vorlage)).toEqual({ query: { dokument: 'vorlage' } })
  })

  it('takes over the old one for good', () => {
    expect(read('nuxt.config.ts')).toMatch(/'\/datenlage': \{[^}]*301/)
  })
})
