import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BEDINGUNGEN } from '../shared/utils/bedingungen'
import { BEDINGUNGEN_GESETZE } from '../shared/utils/bedingungenGesetze'
import { CLOSED_SOURCES, isClosedUrl } from '../shared/utils/closedSources'
import { formatDateDe, todayIso } from '../shared/utils/format'
import { successorPath } from '../shared/utils/formerPaths'
import { GAP_LEAD_DE } from '../shared/utils/gaps'
import { LAND_CODES, LAND_DRAFTS_CLOSED, LAND_NAME, LAND_SLUG, sourceSlug } from '../shared/utils/laender'
import { PAGE_NAME_DE } from '../shared/utils/pageNames'
import { LAND_ADDRESSES } from '../shared/utils/quellenAdressen'
import { VISION_CHANGES_PATH, VISION_GAPS_PATH, VISION_PATH, visionZeileId, type VisionStelle } from '../shared/utils/visionAddress'
import {
  VISION_BESTAND,
  VISION_FRAGEN,
  VISION_STATIONEN,
  VISION_STELLEN,
  visionAntworten,
  visionLuecken,
  type VisionFrage,
  type VisionStation,
} from '../app/utils/visionBestand'
import { VISION_BROCKEN_DE, visionBrocken } from '../app/utils/visionBrocken'
import * as VORSCHLAG from '../app/utils/visionDatenstruktur'
import {
  VISION_ANTWORTEN,
  VISION_ANTWORTEN_NAME,
  VISION_DOKUMENTE,
  VISION_EIGENES,
  VISION_GEMEINSAM,
  VISION_LISTE_DE,
  VISION_LISTENZEILEN,
  istAelteres,
  visionGewaehlt,
  visionGezaehlt,
  visionListe,
  visionListHref,
  visionSchonBei,
  visionWerKann,
  visionListenzeichen,
  visionZeichen,
  type VisionKaestchen,
  type VisionListengruppe,
} from '../app/utils/visionHaekchen'
import * as MELDEN from '../app/utils/visionMelden'
import { VISION_STATIONEN_DE, VISION_STATIONSFRAGEN, VISION_STRUKTUR_LEGENDE, visionGleicheAntworten, visionStrukturzeilen, visionZuFrage } from '../app/utils/visionStationen'
import * as TEXTE from '../app/utils/visionTexte'
import { promptParagraphs } from '../app/utils/promptText'
import { VISION_MUSTER, visionGemeinsamPrompt, visionKaestchenPrompt } from '../app/utils/visionPrompt'
import { visionOpenAt, visionToggleTo } from '../app/utils/visionZeilen'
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
    visionAntworten(key, station).map((a) => ({ ...a, key, name, station, row: rows.get(`${name}|${STATION_DE[station]}|${VISION_FRAGEN[a.frage]}`) }))))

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

  it('ticks nothing at a Land whose website the monitor may not read: what stands there alone is closed to programs', () => {
    for (const land of LAND_DRAFTS_CLOSED) {
      expect(answers.filter((a) => a.key === land && a.stand === 'ja'), land).toEqual([])
      const da = visionListe(land).flatMap((g) => g.zeilen).flatMap((z) => z.angaben.filter((a) => a.stand === 'ja').map((a) => `${z.key}.${a.key}`))
      // The Gesetzblatt stands in the RIS, the entry on data.gv.at there.
      expect(da.filter((k) => !k.startsWith('gesetzblatt.') && !k.endsWith('.verzeichnis')), land).toEqual([])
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

  it('gives every one of the ten a licence of its own, with its words, and none lets everything be reused', () => {
    for (const { key } of VISION_STELLEN) {
      expect(VISION_BESTAND[key].lizenz[0], key).toBe('fehlt')
      expect(VISION_BESTAND[key].lizenz[1].length, key).toBeGreaterThan(10)
    }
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
  /** The documents of the proposal: what is older has a line of its own and is none of them. */
  const NEUE = VISION_DOKUMENTE.filter((d) => !istAelteres(d.key))
  /** The row a box rests on: the publisher's own, or one for all of them. */
  const beleg = (stelle: string, dok: string, punkt: string) =>
    rows.get(`${stelle}|${dok}|${punkt}`) ??
    (stelle === 'Bund' ? undefined : rows.get(`alle neun Länder|${dok}|${punkt}`)) ??
    rows.get(`alle zehn|${dok}|${punkt}`)

  it('has for every box of its own a row in the memo with the same state', () => {
    for (const { key, name } of VISION_STELLEN) {
      for (const [feld, [stand]] of Object.entries(VISION_EIGENES[key].kaestchen as Record<string, VisionKaestchen>)) {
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
          const eigen = a.key === 'verzeichnis' || (z.key === 'vorlage' && a.key === 'antwort') || z.key === 'antrag'
          if (eigen) expect(beleg(name, z.name, a.name)?.stand, `${name}, ${z.name}: ${a.name}`).toBe(a.stand)
        }
      }
    }
  })

  it('has every document once in the proposal, under the structure its line asks for', () => {
    const gruppen = VORSCHLAG.VISION_VORSCHLAG
    for (const d of NEUE) {
      expect(gruppen.filter((g) => g.dokumente.some((x) => x.key === d.key)).map((g) => g.name), d.name).toEqual([d.struktur.name])
    }
    expect(gruppen.flatMap((g) => g.dokumente)).toHaveLength(NEUE.length + 1)
    // What is in the RIS is in its entry on data.gv.at; the two sources outside it need one each.
    expect(VISION_DOKUMENTE.filter((d) => d.angaben.some((a) => a.key === 'verzeichnis')).map((d) => d.struktur.name)).toEqual(['gemeinsame Felder', 'ELI‑DL'])
    expect(gruppen.at(-1)).toMatchObject({ name: 'DCAT‑AP', wo: 'auf data.gv.at', dokumente: [] })
  })

  it('opens every document of the proposal with what „Tag" and „Station davor" are there, and says the rest of every document once', () => {
    const [kopf, ...dokumente] = VORSCHLAG.VISION_VORSCHLAG.flatMap((g) => g.dokumente)
    const alle = kopf!.felder.map((f) => f.name)
    const je = VORSCHLAG.VISION_JE_DOKUMENT.map((f) => f.name)
    expect(je).toEqual(['Tag', 'Station davor'])
    for (const name of je) expect(alle).not.toContain(name)
    for (const d of dokumente) {
      expect(d.felder.map((f) => f.name).slice(0, 2), d.name).toEqual(je)
      // The licence alone is said again, at the Stellungnahme: each has its own.
      expect(d.felder.filter((f) => alle.includes(f.name)).map((f) => f.name), d.name).toEqual(d.key === 'stellungnahmen' ? ['Lizenz'] : [])
    }
    // No sentence that speaks of an entry by its name from somewhere else.
    expect(JSON.stringify(VORSCHLAG.VISION_VORSCHLAG)).not.toMatch(/„(Tag|Station davor|Lizenz)“/)
  })

  it('says at every entry of what belongs in the RIS whether it is there already', () => {
    const { werte } = VORSCHLAG.VISION_VORSCHLAG_DE.imRis
    for (const g of VORSCHLAG.VISION_VORSCHLAG) {
      for (const d of g.dokumente) {
        const gesagt = d.felder.filter((f) => f.imRis && werte[f.imRis])
        // Of drafts and Vorlagen the RIS holds the Bund's alone, so no row there says „ja".
        if (['entwurf', 'vorlage'].includes(d.key)) expect(gesagt.map((f) => f.imRis), d.name).not.toContain('ja')
        // Not meant for the RIS: no column, the standard's own line says where it belongs.
        expect(gesagt, d.name).toHaveLength(['eli-dl', 'felder'].includes(g.key) ? 0 : d.felder.length)
        // The RIS has neither, so every row says so.
        if (['antrag', 'beschluss'].includes(d.key)) expect(new Set(gesagt.map((f) => f.imRis)), d.name).toEqual(new Set(['nein']))
      }
    }
  })

  it('explains a standard in the same words as the proposal, in every opened line', () => {
    const { VISION_VORSCHLAG, VISION_STANDARD_DE } = VORSCHLAG
    for (const kurz of Object.values(VISION_STANDARD_DE)) expect(VISION_VORSCHLAG.filter((g) => g.text.startsWith(kurz)), kurz).toHaveLength(1)
    for (const { name, zeilen } of listen) {
      for (const z of zeilen) {
        // Carried over as it is: a place in the RIS and no standard.
        if (z.key === 'aeltere-texte') continue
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
      expect(box.zahl, name).toBe(zahl === null ? undefined : `${zahl ? 'teilweise ' : ''}in ${zahl} von 10 Vorlagen`)
      expect(beleg.startsWith(`${zahl} von 10`), name).toBe(zahl !== null)
    }
    // Wien takes the Stellungnahmen offline, and nobody looks into Tirol's register.
    expect(VISION_STELLEN.filter((s) => VISION_ANTWORTEN[s.key] === null).map((s) => s.name)).toEqual(['Tirol', 'Wien'])
    // The worry about the Stellungnahmen gives two of the counts.
    expect(JSON.stringify(ZIEL.VISION_EINWAENDE_DE)).toContain('In Niederösterreich sagen acht der letzten zehn Vorlagen mit Stellungnahmen zu mindestens einer, was daraus wurde, in Salzburg neun.')
    expect([VISION_ANTWORTEN.noe, VISION_ANTWORTEN.sbg]).toEqual([8, 9])
  })

  it('says when the box of the answers is ticked, by the points the proposal lists', () => {
    const feld = VORSCHLAG.VISION_VORSCHLAG.flatMap((g) => g.dokumente).find((d) => d.key === 'vorlage')!.felder.find((f) => f.name === VISION_ANTWORTEN_NAME)!
    expect(feld.punkte!.map((p) => p.name)).toEqual(['Zeitpunkt', 'Herkunft', 'Vollständigkeit', 'Inhalt'])
    for (const { name, zeilen } of listen) {
      const box = zeilen.flatMap((z) => z.angaben).find((a) => a.key === 'antwort')!
      expect(Boolean(box.regel), name).toBe(box.stand !== 'ja')
      if (box.regel) expect(box.regel, name).toMatch(/wenn fünf Vorlagen in Folge eine Liste mit allen Antworten haben/)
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
          // A field in the RIS the Bund adds to its own system: it waits for nobody.
          expect(visionZeichen(p), `${name}, ${z.name}, ${p.name}`).toBe(worauf && worauf !== 'felder' ? 'wartet' : p.stand)
        }
        // A Land's own entries never wait for anyone: only its structure does.
        if (key !== 'bund') expect(z.angaben.some((a) => a.wartetAuf), `${name}, ${z.name}`).toBe(false)
      }
      const { da, von, gesperrt } = visionGezaehlt(...zeilen)
      expect(visionListe(key).reduce((n, g) => n + visionWerKann(g).leer, 0), name).toBe(von - da - gesperrt)
      for (const g of visionListe(key)) expect(VISION_LISTE_DE.werKann(g)?.before ?? '', `${name}, ${g.name}`).not.toMatch(/undefined|\b0\b/)
    }
    expect(visionListe('stmk').map((g) => VISION_LISTE_DE.werKann(g))).toEqual([
      { before: '5 von 9 leeren Kästchen kann sie allein füllen. Der Rest braucht eine ', link: { label: 'Lösung für alle zehn' }, after: ', die sie anstoßen kann' },
      { before: '2 von 6 leeren Kästchen kann er allein füllen. Der Rest braucht eine ', link: { label: 'Lösung für alle zehn' }, after: ', die er anstoßen kann' },
    ])
    // The Bund adds the fields its own drafts lack: „one or the other" would be wrong there.
    expect(VISION_LISTE_DE.werKann(visionListe('bund')[0]!)).toEqual({ before: 'Alle 7 leeren Kästchen kann der Bund selbst füllen, 5 davon mit ', link: { label: 'neuen Feldern im RIS', zeile: 'felder' } })
    // The sign, the legend and the opened line say it in the same words.
    expect(VISION_LISTE_DE.wartetAuf.toLowerCase()).toBe(`${VISION_LISTE_DE.legende.wartet.toLowerCase()}:`)
    expect(VISION_LISTE_DE.werKann(visionListe('t')[1]!)).toEqual({ before: 'Die 4 leeren Kästchen brauchen eine ', link: { label: 'Lösung für alle zehn' }, after: ', die er anstoßen kann' })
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

  it('counts what is online today to the goal, in every list at the end of both groups, and asks no agreement for it', () => {
    // Without the old documents „one search is enough" would hold for new laws alone; each carries over its own (maintainer, 25.12.2026).
    expect(VISION_GEMEINSAM[0]!.zeilen.map((z) => z.key)).toEqual(['regel'])
    for (const { key, name } of VISION_STELLEN) {
      expect(visionListe(key).map((g) => g.zeilen.at(-1)!.key), name).toEqual(['aeltere-texte', 'aeltere-verfahren'])
      for (const g of visionListe(key)) {
        expect(g.zeilen.filter((z) => istAelteres(z.key)), name).toHaveLength(1)
        const { struktur, angaben } = g.zeilen.at(-1)!
        // A web page holds a table too, and that is what does not count.
        for (const a of angaben) expect(`${a.worte} ${a.braucht}`, name).not.toContain('Tabelle')
        // Where it goes may wait for all ten. What each can begin with never does.
        expect(angaben.map((a) => [a.name, a.wartetAuf]), name).toEqual([['Alle auf einmal abrufbar', undefined]])
        expect(struktur!.wartetAuf, name).toBe(g.zeilen.at(-1)!.key === 'aeltere-verfahren' ? 'regel' : key === 'bund' ? undefined : 'ris')
      }
    }
    const frage = ZIEL.VISION_EINWAENDE_DE.liste.find((e) => /ältere/.test(e.frage))!
    expect(frage.kurz).toMatch(/^Ja, alles, was heute online steht\./)
    expect(JSON.stringify(ZIEL)).not.toContain('Stichtag')
    expect(read('app/components/vision/VisionVorschlag.vue')).toContain('{{ DE.aelteres }}')
  })

  it('says how far the older documents go back as the overview does', () => {
    const jahre = (text: string) => new Set(text.match(/\b(?:18|19|20)\d\d\b/g) ?? [])
    for (const { key, name } of VISION_STELLEN) {
      const { entwurf, vorlage, parlament } = VISION_BESTAND[key].stationen
      const dort = { 'aeltere-texte': jahre(`${entwurf.auffindbar[1]} ${vorlage.auffindbar[1]}`), 'aeltere-verfahren': jahre(parlament.auffindbar[1]) }
      for (const zeile of ['aeltere-texte', 'aeltere-verfahren'] as const) {
        // The Parlament's 1979 and Vorarlberg's 1861 the overview does not give: the memo has them.
        for (const jahr of jahre(VISION_EIGENES[key].heute[zeile]!)) if (!['1979', '1861'].includes(jahr)) expect(dort[zeile], `${name}, ${zeile}: ${jahr}`).toContain(jahr)
        // 2025 is the year of an example there.
        for (const jahr of dort[zeile]) if (jahr !== '2025') expect(VISION_EIGENES[key].heute[zeile], `${name}, ${zeile}`).toContain(jahr)
      }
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
          else if (!(VISION_EIGENES[key].kaestchen as Record<string, VisionKaestchen>)[`${z.key}.${a.key}`]) expect(a.worte, `${name}: ${z.key}.${a.key}`).toBe(worte)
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
          else expect(p.braucht, wo).toMatch(p.stand === 'gesperrt' ? /^die Erlaubnis für Programme, die gesperrten Seiten zu lesen\.$/ : /^[a-zäöü].*\.$/)
        }
      }
    }
  })

  it('asks for the entries of our proposal', () => {
    const namen = (key: string) => VORSCHLAG.VISION_VORSCHLAG.flatMap((g) => g.dokumente).find((d) => d.key === key)!
    const kopf = namen('kopf').felder.map((f) => f.name)
    for (const d of NEUE) {
      const felder = [...kopf, ...namen(d.key).felder.map((f) => f.name)]
      for (const name of ['Text', 'Beginn der Frist', 'Ende der Frist', 'Wohin man schreibt', 'EU‑Richtlinie', 'Lizenz', 'Ergebnis der Begutachtung', VISION_ANTWORTEN_NAME, 'Aus welchen Klubs er kommt', 'Was daraus wurde', 'Wer wie gestimmt hat', 'Ausschussbericht und Protokoll', 'Ob man noch mitreden kann']) {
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
    expect(gezaehlt('t', 'entwurf')).toBe('3 von 7, 3 gesperrt')
    // A line without a structure counts its entries alone.
    expect(visionGezaehlt(VISION_GEMEINSAM[0]!.zeilen[0]!)).toEqual({ da: 0, von: 3, gesperrt: 0 })
  })

  it('asks for a licence only where the RIS does not give one to everything in it', () => {
    const mitLizenz = VISION_DOKUMENTE.filter((d) => d.angaben.some((a) => a.key === 'lizenz')).map((d) => d.key)
    // The Gesetzblatt has it for that reason: a ticked box says that the RIS settles it.
    expect(mitLizenz).toEqual(['stellungnahmen', 'gesetzblatt', 'verfahren'])
    for (const d of NEUE) if (d.struktur.name !== 'RIS‑Format') expect(mitLizenz, d.name).toContain(d.key)
  })

  it('says at an empty box of the Bund that the answer is published, and where', () => {
    const punkte = visionListe('bund').flatMap((g) => g.zeilen.flatMap((z) => z.angaben.map((a) => ({ ...a, wo: `${z.key}.${a.key}` }))))
    const wo = punkte.filter((a) => a.zahl && a.key !== 'antwort')
    expect(wo.map((a) => [a.wo, a.stand, a.zahl])).toEqual([
      ['entwurf.an', 'fehlt', 'steht nur beim Parlament'],
      ['entwurf.eu', 'fehlt', 'steht nur im Text'],
      ['vorlage.entwurf', 'fehlt', 'steht meist beim Parlament'],
    ])
    for (const { key, zeilen } of listen) if (key !== 'bund') for (const z of zeilen) for (const a of z.angaben) if (a.key !== 'antwort') expect(a.zahl, `${key}, ${z.name}: ${a.name}`).toBeUndefined()
  })

  it('asks the same of all ten, and prints no sum for one of them', () => {
    for (const { name, zeilen } of listen) expect(visionGezaehlt(...zeilen).von, name).toBe(39)
    const liste = read('app/components/vision/VisionListe.vue')
    expect(liste).toContain('<TokenOption v-for="s in VISION_WAHL" :key="s.id" :value="s.id">{{ s.name }}</TokenOption>')
    expect(liste).not.toContain('gezaehlt')
  })

  it('says whose the boxes closed to programs are to open, wherever there are some and nowhere else', () => {
    for (const { key, name } of VISION_STELLEN) {
      for (const g of visionListe(key)) {
        const { gesperrt } = visionGezaehlt(...g.zeilen)
        expect(g.sperre?.worte, `${name}, ${g.name}`)[gesperrt ? 'toMatch' : 'toBeUndefined'](new RegExp(`^${gesperrt} gesperrte Kästchen öffnet .+ sobald (er|es) Programmen erlaubt, .+\\.$`))
      }
    }
    expect(visionListe('ktn').map((g) => g.sperre)).toEqual([
      { worte: '7 gesperrte Kästchen öffnet das Land, sobald es Programmen erlaubt, seine Website zu lesen.', selbst: true },
      { worte: '8 gesperrte Kästchen öffnet das Land, sobald es Programmen erlaubt, seine Website zu lesen.', selbst: false },
    ])
    // On blue where the one whose boxes they are opens them itself: in Tirol the Landtag, never the Landesregierung.
    expect(visionListe('t').map((g) => g.sperre!.selbst)).toEqual([false, true])
  })

  it('marks what to begin with at the boxes themselves, only at empty ones that can be filled alone', () => {
    const marken = (stelle: Parameters<typeof visionListe>[0]) => visionListe(stelle).map((g) => g.zeilen.flatMap((z) => z.angaben.filter((a) => visionListenzeichen(a) === 'anfang').map((a) => `${z.key}.${a.key}`)))
    const ohne: string[] = []
    for (const { key, name } of VISION_STELLEN) {
      visionListe(key).forEach((g, i) => {
        const wo = `${name}, ${g.name}`
        const dran = marken(key)[i]!
        // One thing can be two boxes (the entry on data.gv.at has the licence in it), and there are three things at most.
        expect(new Set(dran.map((k) => k.replace('verfahren.lizenz', 'verfahren.verzeichnis'))).size, wo).toBeLessThanOrEqual(3)
        if (!dran.length) ohne.push(wo)
        for (const z of g.zeilen) for (const a of z.angaben) if (a.anfang) expect(a.stand === 'fehlt' && !a.wartetAuf, `${wo}: ${a.name}`).toBe(true)
      })
    }
    // Nothing is left there that a sentence, a field or a link would fill: the ministries lack fields in the RIS and the answers, Tirol's Landtag is closed.
    expect(ohne).toEqual(['Bund, Bundesregierung', 'Tirol, Landtag'])
    expect(marken('sbg')).toEqual([
      ['entwurf.bleibt', 'vorlage.entwurf', 'gesetzblatt.eu'],
      ['verfahren.eingang', 'verfahren.mitreden', 'verfahren.verzeichnis', 'verfahren.lizenz'],
    ])
    // The second part shows the same box as empty: „missing" is a state there, and nobody can act.
    expect(visionZeichen(visionListe('sbg')[0]!.zeilen.flatMap((z) => z.angaben).find((a) => a.anfang)!)).toBe('fehlt')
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
    expect(visionGewaehlt('tirol')?.key).toBe('t')
    // Nobody's list is shown for another's: the page asks.
    for (const value of [undefined, 'atlantis']) expect(visionGewaehlt(value)).toBeNull()
    expect(new Set(VISION_LISTENZEILEN).size).toBe(VISION_LISTENZEILEN.length)
    expect(visionOpenAt('vorlage', VISION_LISTENZEILEN)).toBe('vorlage')
    expect(visionOpenAt('unbekannt', VISION_LISTENZEILEN)).toBeNull()
  })

  it('hands an assistant a request in the person\'s own voice that asks first and sends nothing', () => {
    const text = MELDEN.visionAssistentText('https://example.org', 'post@example.org')
    expect(text).toContain('Öffne https://example.org/vision und https://example.org/vision/aenderungen.')
    // The page asks whose list when nobody has chosen, so each one's address has to be in the text.
    expect(text).toContain('https://example.org/vision/aenderungen?quelle=salzburg.')
    for (const { key, name } of VISION_STELLEN) expect(text, name).toContain(sourceSlug(key))
    expect(text.indexOf('Frag mich danach')).toBeLessThan(text.indexOf('Schlag mir dann'))
    for (const regel of MELDEN.VISION_PROMPT_REGELN) expect(text).toContain(`\n- ${regel}`)
    // The address is for questions: what it sets going takes months, so it asks for no report.
    expect(text).toContain('Wenn ich etwas zu seinen Seiten oder zu seinem Vorschlag wissen will, kann ich ihm schreiben: post@example.org.')
    expect(text).toContain('hilf mir, die zuständige Stelle zu fragen')
    expect(text).toContain('Mindestens ein Vorschlag soll dazu beitragen, dass sich Bund und Länder auf die gemeinsame Datenstruktur einigen')
    expect(text).toContain('Eine Meldung an den Gesetzgebungsmonitor zählt nicht als Vorschlag')
    expect(text).not.toContain('Häkchen')
  })

  it('names the list one has open in that request, and the others\' after it', () => {
    const wahl = visionGewaehlt('tirol')
    const text = MELDEN.visionAssistentText('https://example.org', 'post@example.org', wahl)
    expect(text).toContain('Ich habe gerade die von „Tirol“ offen: https://example.org/vision/aenderungen?quelle=tirol. Öffne sie.')
    expect(text).not.toContain('?quelle=salzburg')
    for (const { key, name } of VISION_STELLEN) expect(text, name).toContain(sourceSlug(key))
    // What is chosen is not asked for again.
    expect(text).not.toContain('ob es mir um den Bund oder um ein Land geht')
    expect(MELDEN.visionAssistentText('https://example.org', 'post@example.org')).toContain('ob es mir um den Bund oder um ein Land geht')
  })
})

describe('one thing said the same way in two places', () => {
  it('names as many states with fixed steps at the proposal as in the sources', () => {
    const quelle = read('app/utils/visionTexte.ts').match(/Feste Stufen für die Antwort auf eine Anregung fanden wir in ([^.]+)\./)![1]!
    expect(quelle.split(/, | und /)).toHaveLength(7)
    expect(VORSCHLAG.VISION_VORSCHLAG_DE.recherche.liste.map((r) => r.text).join(' ')).toContain('In sieben Staaten gibt es aber feste Stufen')
  })

  it('names a register once where it says where a document lies today', () => {
    for (const { key, name } of VISION_STELLEN) for (const z of visionListe(key).flatMap((g) => g.zeilen)) {
      if (!z.wo) continue
      const heute = `${z.wo.statt ? '' : z.struktur!.worte} ${z.wo.worte}`
      expect(heute.match(/Register|Infodat|Informationssystem/g)?.length ?? 0, `${name}, ${z.name}: ${heute}`).toBeLessThanOrEqual(1)
    }
  })

  it('leads to the worries from the call to act on every part', () => {
    expect(read('app/components/vision/VisionMitmachen.vue')).toContain('aufTeil3(VISION_EINWAENDE_ID)')
    expect(read('app/pages/vision/aenderungen.vue')).toContain(':id="VISION_EINWAENDE_ID"')
  })
})

describe('the request at a box', () => {
  const an = { siteUrl: 'https://example.org', email: 'post@example.org' }
  const offene = VISION_STELLEN.flatMap(({ key, name }) => visionListe(key).flatMap((g) => g.zeilen.flatMap((z) =>
    [{ key: 'struktur', ...z.struktur! }, ...z.angaben].filter((p) => p.stand !== 'ja').map((p) => ({ key, z, p, wo: `${name}, ${z.name}, ${p.name}`, text: visionKaestchenPrompt(key, z, p, an) })))))

  const gemeinsame = VISION_GEMEINSAM.flatMap((g) => g.zeilen.map((z) => ({ g, z, wo: z.name, text: visionGemeinsamPrompt(g, z, an) })))
  /** The keyword over the publisher's own pages. */
  const AMTLICH = 'Zum Nachlesen auf den amtlichen Seiten'
  /** A paragraph of a request by its keyword, without it. */
  const absatz = (text: string, stichwort: string) => text.split('\n\n').find((a) => a.startsWith(`${stichwort}:`))?.slice(stichwort.length + 1).trim()

  it('says what the list knows of it, and asks before it plans', () => {
    for (const { key, z, p, wo, text } of offene) {
      expect(text, wo).not.toMatch(/undefined|null|\[object|\$\{|\.\.(?!\.)|\?quelle=[a-zäöü-]*[äöü]/)
      // A structure's words are in a sentence of its own there.
      if (p.key !== 'struktur') expect(absatz(text, 'Heute'), wo).toContain(`In der Liste steht zu „${p.name}“: ${p.worte}`)
      expect(absatz(text, 'Es braucht')!.toLowerCase(), wo).toBe(p.braucht!.toLowerCase())
      expect(text, wo).toContain(`https://example.org/vision/aenderungen?quelle=${sourceSlug(key)}&dokument=${z.key}#${visionZeileId(z.key)}`)
      expect(text.indexOf('Frag mich zuerst'), wo).toBeLessThan(text.indexOf('Hilf mir danach so'))
      // Who wrote it and as of when, and a help for each who may ask: who can do it, who has to ask another, who asks from outside.
      expect(text, wo).toContain(`Die Liste hat den Stand vom ${VISION_LISTE_DE.asOf}`)
      const hilfe = absatz(text, 'Hilf mir danach so')!
      expect(hilfe.split('\n').map((h) => h.split(',')[0]), wo).toEqual([expect.stringMatching(/^- Wenn ich /), '- Wenn jemand anderer entscheidet', '- Wenn ich privat oder für eine Organisation frage'])
      // Everyone who has it already, with how they do it.
      if (p.stand === 'fehlt') for (const s of visionSchonBei(z.key, p.key, key) ?? []) expect(absatz(text, 'Wo es das schon gibt'), wo).toContain(`- ${s.name}: `)
      // What waits for all ten sends nobody off alone, and promises nobody that they can do it.
      const wartet = visionZeichen(p) === 'wartet'
      expect(absatz(text, 'Was nur gemeinsam geht') !== undefined, wo).toBe(wartet)
      expect(hilfe.includes('Wenn ich es selbst umsetzen kann'), wo).toBe(!wartet && p.stand === 'fehlt')
    }
  })

  it('holds the same rules in every request, near the top, and forbids no website', () => {
    for (const { wo, text } of [...offene, ...gemeinsame]) {
      const regeln = absatz(text, 'Was dabei gilt')
      for (const regel of MELDEN.VISION_PROMPT_REGELN) expect(regeln, wo).toContain(`- ${regel}`)
      expect(text.indexOf('Was dabei gilt'), wo).toBeLessThan(text.indexOf('Heute:'))
    }
    // What we do not ask ourselves is our rule: a ban read as if nobody should look beyond the monitor (maintainer, 25.12.2026).
    for (const { wo, text } of [...offene, ...gemeinsame, { wo: 'the request for all', text: MELDEN.visionAssistentText(an.siteUrl, an.email) }]) {
      expect(text, wo).not.toMatch(/\bruf\b[^.]*\bnicht\b|darfst du|Nur für mich/i)
      expect(text, wo).toContain('Wenn du etwas im Internet nachliest, nenn mir die Adresse.')
      expect(text, wo).toContain('Wenn du anderswo etwas anderes findest, sag es mir.')
    }
  })

  it('says behind its name which page excludes programs, and of no other', () => {
    const zu = new Set<string>()
    // Of the monitor's own list of what it may not read: the day one of them opens, the note goes by itself.
    const zuSeiten = Object.values(LAND_ADDRESSES).flatMap((a) => [a.drafts, 'landtag' in a ? a.landtag : undefined]).flatMap((a) => (a && isClosedUrl(a.href, CLOSED_SOURCES.filter((s) => s.why === 'refused')) ? [a.href] : []))
    expect(zuSeiten).toEqual([LAND_ADDRESSES.ktn.drafts.href, LAND_ADDRESSES.t.landtag.href])
    for (const { key, wo, text } of offene) {
      const seiten = absatz(text, AMTLICH)?.split('\n') ?? []
      for (const seite of seiten) expect(seite.includes('(schließt Programme aus)'), `${wo}: ${seite}`).toBe(zuSeiten.some((href) => seite.endsWith(href)))
      if (seiten.some((seite) => seite.includes('schließt Programme aus'))) zu.add(key)
    }
    expect(zu).toEqual(new Set(['ktn', 't']))
  })

  it('names the pages a document lies on, and none that show another', () => {
    const fuer = (stelle: string, zeile: string, punkt: string) => absatz(offene.find((o) => o.key === stelle && o.z.key === zeile && o.p.key === punkt)!.text, AMTLICH)
    // The Bund's address list is the drafts': a Vorlage is not there, and the Stellungnahmen are at the Parlament alone.
    expect(fuer('bund', 'vorlage', 'entwurf')).toBeUndefined()
    expect(fuer('bund', 'stellungnahmen', 'struktur')).toContain('parlament.gv.at')
    expect(fuer('bund', 'stellungnahmen', 'struktur')).not.toContain('ris.bka.gv.at')
    // What Tirol's words say stands in the register, so the register is named and not the drafts' list alone.
    expect(fuer('t', 'entwurf', 'text')).toContain(LAND_ADDRESSES.t.landtag.href)
    // The Landesregierung answers for a Vorlage that lies in the Landtag's register: who asks from outside needs the Land's page too. Steiermark has none.
    expect(fuer('noe', 'vorlage', 'antwort')).toContain(`Seite des Landes zu den Entwürfen: ${LAND_ADDRESSES.noe.drafts.href}`)
    expect(fuer('vbg', 'antrag', 'klub')).not.toContain(LAND_ADDRESSES.vbg.drafts.href)
    for (const { key, text } of offene.filter((o) => o.key === 'stmk')) expect(text, key).not.toContain('Seite des Landes zu den Entwürfen')
    expect(fuer('stmk', 'vorlage', 'struktur')).toBeUndefined()
    // Stellungnahmen that lie in the Landtag's register are not on the page of the drafts.
    expect(fuer('noe', 'stellungnahmen', 'struktur')).toContain(LAND_ADDRESSES.noe.landtag.href)
    expect(fuer('sbg', 'stellungnahmen', 'struktur')).not.toContain(LAND_ADDRESSES.sbg.landtag.href)
    // Kärnten has one website for everything, the closed one: every request but those on the RIS alone names it.
    for (const { wo, z, text } of offene.filter((o) => o.key === 'ktn' && o.z.key !== 'gesetzblatt')) expect(absatz(text, AMTLICH), `${wo} ${z.key}`).toContain(LAND_ADDRESSES.ktn.drafts.href)
  })

  it('asks Kärnten\'s Landtag for nothing in a register, since it has none', () => {
    for (const { wo, text } of offene.filter((o) => o.key === 'ktn' && o.p.stand === 'fehlt')) {
      for (const wort of ['Es braucht', 'So könnte es aussehen']) expect(absatz(text, wort), wo).not.toContain('Register')
    }
  })

  it('names every entry at a structure, those every document has too', () => {
    const kopf = VORSCHLAG.VISION_VORSCHLAG.flatMap((s) => s.dokumente).find((d) => d.key === 'kopf')!
    for (const { z, p, wo, text } of offene.filter((o) => o.p.key === 'struktur' && !o.z.key.startsWith('aeltere-'))) {
      const zeilen = absatz(text, 'Vorschlag des Gesetzgebungsmonitors')!.split('\n').slice(1).map((l) => l.slice(2, l.indexOf(':')))
      for (const f of kopf.felder) expect(zeilen.filter((n) => n === f.name), `${wo} ${z.key} ${p.key}: ${f.name}`).toHaveLength(1)
    }
  })

  it('calls another solution enough only as long as the structure is open: after that the right field counts', () => {
    for (const { z, p, wo, text } of offene) {
      if (absatz(text, 'Wo es das schon gibt')) expect(text.includes('Auch eine andere Lösung als die oben beschriebene genügt.'), wo).toBe(p.key !== 'struktur' && z.struktur!.stand !== 'ja')
    }
  })

  it('says how a closed page is closed, as measured, and lets nobody guess', () => {
    const gesperrt = offene.filter(({ p }) => p.stand === 'gesperrt')
    expect(new Set(gesperrt.map((o) => o.key))).toEqual(new Set(['ktn', 't']))
    for (const { wo, text } of gesperrt) {
      expect(absatz(text, 'Zur Sperre'), wo).toMatch(/robots\.txt.*\(gelesen (am|im) [^)]+2026\)/)
      expect(text, wo).not.toContain('undefined')
    }
  })

  it('can be read by who never saw the page', () => {
    const erklaert: [RegExp, string][] = [
      [/\bRIS\b/, 'RIS'], [/RIS‑Format/, 'RIS‑Format'], [/ELI‑DL/, 'ELI‑DL'], [/Akoma Ntoso/, 'Akoma Ntoso'], [/EUREP/, 'EUREP'], [/DCAT‑AP/, 'DCAT‑AP'],
      [/data\.gv\.at/, 'data.gv.at'], [/\bCSV\b/, 'CSV'], [/\bSchnittstelle\b/, 'Schnittstelle'], [/CC.BY.4\.0/, 'CC BY 4.0'], [/„Synopse“/, '„Synopse“'], [/Begutachtung(?!s-Monitor)|Stellungnahme/, 'Begutachtung'], [/Erläuterungen/, 'Erläuterungen'], [/Vorblatt/, 'Vorblatt'], [/\bKlub/, 'Klub'], [/Landtagsevidenz/, 'Landtagsevidenz'], [/Regierungsvorlage|\bVorlage/, 'Regierungsvorlage, kurz Vorlage'],
    ]
    for (const { wo, text } of [...offene, ...gemeinsame]) {
      const woerter = absatz(text, 'Fachwörter in diesem Text') ?? ''
      // The publisher's own name for a page („Landtagsevidenz: https://…") is a name there.
      const uebrig = text.replace(woerter, '').replace(absatz(text, AMTLICH) ?? '', '').replace(/https?:\S+/g, '')
      for (const [vorkommen, wort] of erklaert) expect(woerter.includes(`- ${wort}: `), `${wo}: ${wort}`).toBe(vorkommen.test(uebrig))
      // The page's own words: „Kästchen" and „alle zehn" mean nothing without it, and „Papier" is no German for a text of one page (maintainer, 25.12.2026).
      expect(text, wo).not.toMatch(/Papier|Kästchen|Häkchen|alle zehn|Prompt/)
      // „wir" is explained where it stands.
      const wir = /\b(wir|unser\w*)\b/i.test(['Heute', 'Es braucht', 'Vorschlag des Gesetzgebungsmonitors', 'So könnte es aussehen', 'Wo es das schon gibt'].map((a) => absatz(text, a) ?? '').join(' ').replace(/„[^“]*“/g, ''))
      expect(text.includes('Wo „wir“ oder „unser“ steht, ist er gemeint.'), wo).toBe(wir)
      // Nothing begins in the middle of a sentence, and no phrase of the list stands there without its verb.
      if (absatz(text, 'Heute')!.startsWith('In der Liste')) expect(absatz(text, 'Heute'), wo).toMatch(/^In der Liste steht zu „[^“]+“: /)
      else if (!absatz(text, 'Heute')!.startsWith('- ')) expect(absatz(text, 'Heute'), wo).toMatch(/^(Der|Die|Das|Ob die) .*? (erscheint|erscheinen|steht|stehen|wird)[ ,]/)
      expect(text, wo).not.toMatch(/: : |:\.|\.:|„„/)
    }
  })

  it('has a pattern for every box that can be open, and none for another', () => {
    const gebraucht = new Set(offene.filter(({ p }) => p.stand === 'fehlt').map(({ z, p }) => `${z.key}.${p.key}`))
    for (const { z, p, wo, text } of offene) if (p.stand === 'fehlt') expect(text, `${wo} (${z.key}.${p.key})`).toContain('So könnte es aussehen: ')
    for (const { z, text } of gemeinsame) {
      expect(text, z.name).toContain('So könnte es aussehen: ')
      expect(text, z.name).not.toMatch(/undefined|null|\.\.(?!\.)/)
      expect(text, z.name).toContain(`https://example.org/vision/aenderungen?dokument=${z.key}#${visionZeileId(z.key)}`)
    }
    expect(Object.keys(VISION_MUSTER).sort()).toEqual([...gebraucht, ...gemeinsame.map(({ z }) => z.key)].sort())
  })

  it('keeps the house words and names no Land as the bad example', () => {
    const muster = Object.values(VISION_MUSTER).flatMap((m) => (typeof m === 'string' ? [m] : Object.values(m))).join(' ')
    expect(muster).not.toMatch(/Paragraf|Ressort|Anordnung|Schritt|erledigt/)
    for (const land of Object.values(LAND_NAME)) expect(muster).not.toContain(land)
    // A date in a pattern ends up in somebody's letter: it says „[Tag]".
    expect(muster).not.toMatch(/\d\d\.\d\d\.\d{4}/)
  })

  it('names no private person in the answers, and tells whose leave a closed register takes', () => {
    for (const { key, z, p, wo, text } of offene) {
      if (z.key === 'vorlage' && p.key === 'antwort' && p.stand === 'fehlt') expect(text, wo).toContain('Privatpersonen werden nicht genannt, sondern nur gezählt, außer sie willigen ein')
      if (key === 't' && z.key === 'vorlage' && p.stand === 'gesperrt') expect(text, wo).toContain('Für den Punkt selbst ist die Landesregierung zuständig, erlauben kann das Lesen der Landtag.')
      // Nobody could look there, so nothing is said to be missing, and one leave opens them all.
      expect(/fehlt dafür noch (etwas|ein Punkt)/.test(text), wo).toBe(p.stand === 'fehlt')
      expect(text.includes('Dieselbe Erlaubnis betrifft alle'), wo).toBe(p.stand === 'gesperrt')
    }
    // Who drafts the rule from its request reads the entry „Name" with its limit.
    expect(gemeinsame.find(({ z }) => z.key === 'regel')!.text).toContain('Name (Privatpersonen werden gezählt und nicht genannt, außer sie willigen ein)')
    // The rule is an agreement of all ten: nobody is told to carry it out alone.
    for (const { g, wo, text } of gemeinsame) expect(text.includes('Plan'), wo).toBe(g.name === 'Bundeskanzleramt')
  })

  it('is shown as it is copied: every word, each paragraph after its keyword, each address a link', () => {
    const alle = [
      ...offene,
      ...gemeinsame,
      { wo: 'the request for all', text: MELDEN.visionAssistentText(an.siteUrl, an.email) },
    ]
    for (const { wo, text } of alle) {
      const absaetze = promptParagraphs(text)
      expect(absaetze.map(({ label, lines }) => `${label}:${lines.map((parts) => parts.map((p) => (typeof p === 'string' ? p : p.href)).join('')).join('\n')}`).join('\n\n'), wo).toBe(text)
      for (const { label, lines } of absaetze) {
        expect(label, wo).toMatch(/^[A-ZÄÖÜ][^.„\n]{3,70}$/)
        for (const p of lines.flat()) if (typeof p === 'string') expect(p, wo).not.toContain('://')
        else expect(() => new URL(p.href), `${wo}: ${p.href}`).not.toThrow()
      }
      // A label is the paragraph's key on the page.
      expect(new Set(absaetze.map((a) => a.label)).size, wo).toBe(absaetze.length)
    }
  })

  it('can be read and copied at every open box of an opened line, and says once what it is for', () => {
    const detail = read('app/components/vision/VisionListenDetail.vue')
    for (const text of ['promptFuer(p)', 'promptGemeinsam']) {
      expect(detail).toMatch(new RegExp(`<VisionPromptKnoepfe[^>]*:text="${text.replace(/[()]/g, '\\$&')}"`))
      expect(detail).toContain(`<VisionPromptText :text="${text}" />`)
    }
    // What it is for is said once, over both lists: in an opened line it came after the buttons.
    expect(read('app/pages/vision/aenderungen.vue')).toContain('VISION_LISTE_DE.promptLead')
  })
})

describe('what brings the most', () => {
  const { gruppen, leer, davon } = visionBrocken()
  const zeilen = gruppen.flatMap((g) => g.brocken)

  it('counts the boxes of the ten lists, none of them twice', () => {
    const alle = VISION_STELLEN.map((s) => visionGezaehlt(...visionListe(s.key).flatMap((g) => g.zeilen)))
    expect(leer).toBe(alle.reduce((n, z) => n + z.von - z.da, 0))
    expect(zeilen.reduce((n, b) => n + b.zahl, 0)).toBe(davon)
    // The memo's row on these figures, which the list's credit line leads to: it stood seven boxes behind the page (25.12.2026).
    const row = read('docs/research/vision-bestandsaufnahme.md').split('\n').find((l) => /^\| Die meisten Lücken hängen an sechs Dingen/.test(l))!
    expect(row).toContain(`: ${alle.reduce((n, z) => n + z.von, 0)} Kästchen, ${leer} ohne Häkchen.`)
    expect(row).toContain(`${alle.reduce((n, z) => n + z.gesperrt, 0)} Angaben sind für Programme gesperrt`)
    for (const n of zeilen.map((b) => b.zahl)) expect(row.slice(row.indexOf('Die sechs Dinge:'))).toContain(` ${n}`)
    expect(row).toContain(`zusammen ${davon} |`)
    // „Die meisten", also without the closed ones, behind which something may be missing too.
    const zahl = (key: string) => zeilen.find((b) => b.key === key)!.zahl
    expect((davon - zahl('programme')) / leer).toBeGreaterThan(0.5)
    const lead = VISION_BROCKEN_DE.lead.join(' ')
    expect(lead).toContain('Die meisten Lücken lassen sich mit sechs Änderungen schließen.')
    // The example is the one thing that closes the most.
    expect(lead).toContain(`lassen sich damit ${zahl('ris')}\u00A0Lücken schließen`)
    expect(Math.max(...zeilen.map((b) => b.zahl))).toBe(zahl('ris'))
    expect(row).toContain(` ${VISION_STELLEN.flatMap((s) => visionListe(s.key)).reduce((n, g) => n + visionWerKann(g).allein, 0)} fehlen und lassen sich vom Bund oder einem Land selbst ergänzen`)
    // It opens the page: no word of the list, which explains its boxes only below.
    expect(lead).not.toMatch(/Kästchen|Häkchen/)
    expect(gruppen.map((g) => g.brocken.length)).toEqual([2, 4])
  })

  it('orders the work within a group by how much it would fill, and no publisher', () => {
    for (const g of gruppen) {
      const zahlen = g.brocken.map((b) => b.zahl)
      expect(zahlen, g.name).toEqual([...zahlen].sort((a, b) => b - a))
      expect(zahlen.at(-1), g.name).toBeGreaterThan(0)
    }
    // The two that can open their pages to programs are named for that alone.
    for (const b of zeilen) if (b.key !== 'programme') for (const land of Object.values(LAND_NAME)) expect(JSON.stringify(b), b.key).not.toContain(land)
    const gesperrt = VISION_STELLEN.filter((s) => visionListe(s.key).some((g) => g.sperre)).map((s) => s.name)
    expect(gesperrt).toEqual(['Kärnten', 'Tirol'])
    for (const name of gesperrt) expect(zeilen.find((b) => b.key === 'programme')!.wer).toContain(name)
  })

  it('leads from what takes an agreement to the line that says more', () => {
    for (const b of gruppen[0]!.brocken) expect(VISION_LISTENZEILEN).toContain(b.zeile)
    for (const b of gruppen[1]!.brocken) expect(b.zeile).toBeUndefined()
  })
})

describe('the call to act', () => {
  it('stands at the end of every part, with a link to it under the lead', () => {
    const rahmen = read('app/components/vision/VisionRahmen.vue')
    expect(rahmen.indexOf('DE.wasTun')).toBeGreaterThan(rahmen.indexOf('v-for="(absatz, i) in lead"'))
    expect(rahmen.indexOf('<VisionMitmachen')).toBeGreaterThan(rahmen.indexOf('<slot />'))
    expect(rahmen).toContain(':id="VISION_WAS_TUN_ID"')
    expect(TEXTE.VISION_TEILE_DE.wasTun).toBe(MELDEN.VISION_MITMACHEN_DE.heading)
  })

  it('offers to talk and to write to us on the third part alone, where the proposal and the boxes are', () => {
    const box = read('app/components/vision/VisionMitmachen.vue')
    expect(box).toContain('<section v-if="kontakt" :id="VISION_GESPRAECH_ID"')
    expect(box.match(/v-if="kontakt"/g)).toHaveLength(2)
    expect(read('app/components/vision/VisionRahmen.vue')).toContain(`:kontakt="teil === 'aendern'"`)
    // The proposal leads there.
    expect(read('app/pages/vision/aenderungen.vue')).toContain('visionAbschnittTo(route.query, VISION_GESPRAECH_ID)')
  })

  it('gives a private person sentences to send, with the list they have open', () => {
    const satz = MELDEN.visionAnfrageText('https://example.org/x').join(' ')
    expect(satz).toContain('steht hier: https://example.org/x')
    expect(satz).toMatch(/und bis wann\?/)
    // One question leads to the common structure, one to what can be done before it.
    expect(satz.indexOf('im RIS stehen?')).toBeLessThan(satz.indexOf('ergänzen Sie schon vorher'))
  })
})

describe('the seven questions', () => {
  it('say at each whether there is a standard for it, by the name the proposal has and with a link to it', () => {
    // „gemeinsame Felder" is ours: there is no standard's own description to link.
    for (const g of VORSCHLAG.VISION_VORSCHLAG) expect(g.links.length > 0, g.name).toBe(g.key !== 'felder')
    const zeilen = Object.values(TEXTE.VISION_FRAGE_DE).map((f) => f.standard)
    const links = zeilen.flatMap((z) => z.filter((t) => typeof t !== 'string'))
    for (const { label, href } of links) {
      const s = VORSCHLAG.VISION_VORSCHLAG.find((x) => href === `${VISION_CHANGES_PATH}#standard-${x.key}`)
      // Akoma Ntoso has no heading of its own there: the RIS‑Format's text explains it and links its description.
      if (label === 'Akoma Ntoso') expect([s?.key, s?.text.includes(label), s?.links.some((l) => l.label.includes(label))]).toEqual(['ris', true, true])
      else expect(s?.name, href).toBe(label)
    }
    // Every standard of the proposal answers a question here, and none of the lines is a bare name.
    expect(new Set(links.map((l) => l.label).filter((l) => l !== 'Akoma Ntoso'))).toEqual(new Set(VORSCHLAG.VISION_VORSCHLAG.map((x) => x.name)))
    for (const z of zeilen) expect(z[0]).toMatch(/^Dafür (gibt es schon|braucht es keinen Standard|fehlt noch ein fertiger Standard)/)
    // Whose it is stands before the name, at every one.
    for (const z of zeilen) if (/gibt es schon/.test(z[0] as string)) expect(z[0]).toMatch(/österreichische|europäische/)
  })
})

describe('the questions per station', () => {
  const fragen = VISION_STATIONSFRAGEN.flatMap((g) => g.fragen.map((f) => ({ ...f, station: g.key, antworten: visionZuFrage(f) })))
  const zahl = (station: string, key: string) => Object.values(VISION_STATIONEN_DE.zahl(fragen.find((f) => f.station === station && f.key === key)!.antworten)).join('')

  it('have the ten in the page\'s order, each with its words', () => {
    for (const f of fragen) {
      expect(f.antworten.map((a) => a.name), f.frage).toEqual(VISION_STELLEN.map((s) => s.name))
      for (const a of f.antworten) expect(a.worte, `${f.frage} ${a.name}`).toMatch(/\.$/)
    }
  })

  it('say what the box of the checklist says, and lead to its line', () => {
    for (const f of fragen) {
      for (const a of f.antworten) {
        if (!f.box) {
          // The licence: at all ten it is the Stellungnahmen's that is missing.
          expect(a.href).toBe(`${VISION_CHANGES_PATH}?quelle=${sourceSlug(a.key)}&dokument=stellungnahmen#${visionZeileId('stellungnahmen')}`)
          expect([a.stand, visionListe(a.key).flatMap((g) => g.zeilen).find((z) => z.key === 'stellungnahmen')!.angaben.find((x) => x.key === 'lizenz')!.stand], a.name).toEqual(['fehlt', 'fehlt'])
          continue
        }
        const [dok, punkt] = f.box
        const box = visionListe(a.key).flatMap((g) => g.zeilen).find((z) => z.key === dok)!.angaben.find((x) => x.key === punkt)!
        expect([a.stand, a.worte], `${f.frage} ${a.name}`).toEqual([box.stand, box.worte])
        // The legend there has no „wartet": no entry a question asks about waits for the others.
        expect(visionZeichen(box), `${f.frage} ${a.name}`).toBe(box.stand)
        expect(a.href).toBe(`${VISION_CHANGES_PATH}?quelle=${sourceSlug(a.key)}&dokument=${dok}#${visionZeileId(dok)}`)
      }
    }
    // The anchor the link ends in.
    expect(read('app/components/vision/VisionListenzeilen.vue')).toContain(':id="visionZeileId(z.key)"')
  })

  it('stand under the one who is responsible for the box', () => {
    for (const g of VISION_STATIONSFRAGEN.filter((x) => ['entwurf', 'vorlage', 'parlament'].includes(x.key))) {
      for (const f of g.fragen) {
        const wer = visionListe('sbg').find((x) => x.zeilen.some((z) => z.key === f.box![0]))!.name
        expect(g.wer, `${g.name}: ${f.frage}`).toContain(wer)
      }
    }
  })

  it('are only those that at least one of the ten leaves open', () => {
    for (const f of fragen) expect(f.antworten.some((a) => a.stand === 'fehlt'), f.frage).toBe(true)
  })

  it('count the answers, and name the ones nobody could look at', () => {
    expect(zahl('entwurf', 'beginn')).toBe('6 von 10')
    expect(zahl('vorlage', 'entwurf')).toBe('2 von 10, 1\u00a0gesperrt')
    expect(zahl('gesetzblatt', 'eu')).toBe('7 von 10')
  })

  it('say of what stands under „Überall schon veröffentlicht" that all ten have it', () => {
    const UEBERALL: Record<string, [VisionStation, VisionFrage][]> = {
      entwurf: [['entwurf', 'text'], ['begutachtung', 'mitreden']],
      vorlage: [['vorlage', 'text']],
      parlament: [['parlament', 'zusammenhang']],
    }
    expect(VISION_STATIONSFRAGEN.filter((g) => g.ueberall).map((g) => g.key)).toEqual(Object.keys(UEBERALL))
    for (const [station, fragen] of Object.entries(UEBERALL)) {
      for (const [bei, frage] of fragen) {
        for (const { key, name } of VISION_STELLEN) {
          const { stand, worte } = visionAntworten(key, bei).find((a) => a.frage === frage)!
          // Of a closed register only what was read there before it closed.
          expect(stand === 'ja' || (stand === 'gesperrt' && /^(Steht in der Landtagsevidenz|Steht auf der Website des Landes|Adresse und Frist stehen auf der Website|Die Adresse steht auf der Website)/.test(worte)), `${station}, ${frage}: ${name}`).toBe(true)
        }
      }
    }
  })

  it('are led by a sentence that names every register closed to programs, and no other', () => {
    const zu = VISION_STELLEN.filter(({ key }) => fragen.some((f) => f.antworten.some((a) => a.key === key && a.stand === 'gesperrt')))
    // „Tiroler Landtag", „Kärntner Landtag": the name without its ending, where enough is left of it („Wir" is no Wien).
    expect(VISION_STELLEN.filter(({ name }) => VISION_STATIONEN_DE.lead[1]!.includes(name.replace(/(?<=.{3})en$/, '')))).toEqual(zu)
  })

  it('join who says it in the same words, and lose nobody', () => {
    for (const f of fragen) {
      const gruppen = visionGleicheAntworten(f.antworten)
      expect(gruppen.flatMap((g) => g.stellen.map((s) => s.key)).sort(), f.frage).toEqual(VISION_STELLEN.map((s) => s.key).sort())
      expect(new Set(gruppen.map((g) => `${g.stand}|${g.worte}`)).size, f.frage).toBe(gruppen.length)
    }
  })

  it('draw a station as in the common data structure only where every document of it is', () => {
    expect(visionStrukturzeilen().map((z) => [z.name, z.wer])).toEqual([
      ['Entwurf', 'nur der Bund'],
      ['Stellungnahmen', 'noch niemand'],
      ['Regierungsvorlage', 'nur der Bund'],
      ['Landtag und Parlament', 'noch niemand'],
      ['Gesetzblatt', 'alle zehn'],
    ])
  })

  it('draw what is missing there as the checklist does: nobody can fill it alone', () => {
    const STRUKTUR: Record<string, string[]> = { Entwurf: ['entwurf'], Stellungnahmen: ['stellungnahmen'], Regierungsvorlage: ['vorlage'], 'Landtag und Parlament': ['antrag', 'verfahren', 'beschluss'], Gesetzblatt: ['gesetzblatt'] }
    for (const z of visionStrukturzeilen()) {
      VISION_STELLEN.forEach(({ key, name }, i) => {
        const boxen = visionListe(key).flatMap((g) => g.zeilen).filter((x) => STRUKTUR[z.name]!.includes(x.key)).map((x) => visionZeichen(x.struktur!)).filter((x) => x !== 'ja')
        expect(new Set(boxen), `${z.name}: ${name}`).toEqual(new Set(z.marks[i] === 'ja' ? [] : [z.marks[i]]))
      })
    }
    // The legend explains the marks that are drawn, and no other.
    expect(new Set(visionStrukturzeilen().flatMap((z) => z.marks))).toEqual(new Set(VISION_STRUKTUR_LEGENDE.map((l) => l.mark)))
  })
})

describe('what the inventory knows', () => {
  it('stands somewhere on the third part, every answer of it', () => {
    // The Bund and Oberösterreich have words of their own there, because the box asks more strictly.
    const STRENGER = ['Bund, entwurf, zusammenhang', 'Bund, begutachtung, mitreden', 'Bund, vorlage, zusammenhang', 'Oberösterreich, parlament, ereignis']
    const fehlen: string[] = []
    for (const { key, name } of VISION_STELLEN) {
      const worte = visionListe(key).flatMap((g) => g.zeilen).flatMap((z) => [z.wo?.worte ?? '', ...z.angaben.map((a) => a.worte)]).join('\n')
      for (const station of VISION_STATIONEN) {
        for (const a of visionAntworten(key, station)) {
          // The draft's day and whether it stays are said once with the Frist; a closed register once per line.
          if (a.frage === 'auffindbar' && station !== 'vorlage' && station !== 'parlament') continue
          if (station === 'entwurf' && a.frage === 'ereignis') continue
          // Where the Vorlage lies says what it is in („Register des Landtags und PDF"), right before since when.
          if (station === 'vorlage' && a.frage === 'dokumente') continue
          if (a.stand === 'gesperrt') continue
          if (!worte.includes(a.worte)) fehlen.push(`${name}, ${station}, ${a.frage}`)
        }
      }
    }
    expect(fehlen).toEqual(STRENGER)
  })

  it('says where a document lies today, with the publisher\'s own page', () => {
    for (const { key, name } of VISION_STELLEN) {
      const zeilen = visionListe(key).flatMap((g) => g.zeilen)
      expect(zeilen.filter((z) => z.wo).map((z) => z.key), name).toEqual(['entwurf', 'vorlage', 'aeltere-texte', 'verfahren', 'aeltere-verfahren'])
      // An older document's own words say where it lies, so its pages follow them alone.
      for (const z of zeilen) if (z.wo) expect(z.wo.worte, `${name}, ${z.name}`).toMatch(istAelteres(z.key) ? /^$/ : /^[A-ZÄÖÜ].*\.$/)
      expect(zeilen.find((z) => z.key === 'entwurf')!.wo!.links.length, name).toBeGreaterThan(0)
    }
  })
})

describe('the figures in the texts', () => {
  const { accounts } = BEDINGUNGEN

  it('hold for the record they come from', () => {
    expect(VISION_BESTAND.bund.stationen.vorlage.mitreden[1]).toContain(`${accounts.classes[2]! + accounts.classes[3]!} von ${accounts.vorlagen} Vorlagen`)
    // „bis 28.11.2026 zwölf von 119 Vorlagen, jeweils zu einzelnen Bestimmungen“.
    expect([accounts.classes[0], accounts.classes[1]]).toEqual([0, 12])
    expect(VISION_EIGENES.bund.kaestchen['vorlage.antwort']![1]).toContain(`bis ${formatDateDe(accounts.readOn)} zwölf von ${accounts.vorlagen} Vorlagen, jeweils zu einzelnen Bestimmungen`)
    // Both classes say nothing of what was taken over: those that do not mention the Begutachtung, and those that only name it.
    expect(JSON.stringify(ZIEL.VISION_EINWAENDE_DE)).toContain(`den ${accounts.vorlagen} Regierungsvorlagen dieser Gesetzgebungsperiode, die aus einem begutachteten Entwurf entstanden, sagen ${accounts.classes[2]! + accounts.classes[3]!} nicht, was sie aus der Begutachtung übernommen haben`)
  })

  it('mark the end of the Frist on ten sheets, which all ten name while it runs', () => {
    expect(ZIEL.VISION_NUTZEN_DE.aufbau.heute.zahl).toBe(String(VISION_STELLEN.length))
    expect(ZIEL.VISION_NUTZEN_DE.aufbau.heute.marke).toBe('das Ende der Frist')
    for (const { key, name } of VISION_STELLEN) {
      const { ereignis, mitreden } = VISION_BESTAND[key].stationen.begutachtung
      // Published as the day's answer or as the one on taking part; Tirol's second is closed to programs, and Kärnten's was read before it was.
      const named = [ereignis, mitreden].some(([mark, words]) => (mark !== 'fehlt' && words.includes('Frist')) || words.startsWith('Das Ende der Frist steht da'))
      expect(named, name).toBe(true)
    }
  })

  it('of the example and the five findings have each their evidence', () => {
    const { gruppen } = TEXTE.VISION_WARUM_DE
    expect(gruppen.map((g) => g.funde.length)).toEqual([3, 2])
    // The same two sides as in „Wem es nützt", so trouble and gain answer each other.
    expect(ZIEL.VISION_NUTZEN_DE.gruppen.map((g) => g.heading)).toEqual(expect.arrayContaining(gruppen.map((g) => g.heading)))
    const proof = read('docs/research/vision-bestandsaufnahme.md').split(/^## /m).find((s) => s.startsWith('6. '))!
    const [orte, weg, antwort, laender, listed] = gruppen.flatMap((g) => g.funde)
    expect(orte!.zahl).toBe(String(VISION_STELLEN.length))
    // „Zwei tun es, und bei einer dürfen Programme nicht nachsehen.
    expect(VISION_STELLEN.map((s) => VISION_BESTAND[s.key].stationen.vorlage.zusammenhang[0]).filter((x) => x !== 'fehlt').sort()).toEqual(['gesperrt', 'ja', 'ja'])
    expect(JSON.stringify(weg)).toContain('Zwei tun es, und bei einer dürfen Programme nicht nachsehen.')
    expect(`${weg!.zahl} ${weg!.von}`).toBe(`${visionLuecken('vorlage', 'zusammenhang')} von ${VISION_STELLEN.length}`)
    expect(`${antwort!.zahl} ${antwort!.von}`).toBe(`${accounts.classes[2]! + accounts.classes[3]!} von ${accounts.vorlagen}`)
    expect(proof).toContain(`| ${antwort!.zahl} ${antwort!.von} Regierungsvorlagen sagen nicht, was sie übernommen haben: ${accounts.classes[3]} erwähnen die Begutachtung gar nicht, ${accounts.classes[2]} nur dem Namen nach`)
    expect(proof).toContain(`| ${laender!.zahl} Länder mit eigenen Gesetzesentwürfen`)
    expect(proof).toContain(`| ${listed!.zahl} ${listed!.von} überfälligen EU-Richtlinien`)
    expect(proof).toContain(`| ${TEXTE.VISION_BEISPIEL_DE.fund.zahl} Meldungen`)
  })

  it('name the Länder of the overdue directives no more than the official list does', () => {
    for (const f of [TEXTE.VISION_BEISPIEL_DE.fund, ...TEXTE.VISION_WARUM_DE.gruppen.flatMap((g) => g.funde)]) {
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
    const [d, m, y] = VISION_STATIONEN_DE.asOf.split('.')
    // By the calendar in Vienna: after midnight there it is still yesterday in UTC.
    expect(`${y}-${m}-${d}` <= todayIso()).toBe(true)
  })
})

describe('the page\'s rules for its words', () => {
  const texts = ['visionTexte', 'visionZiel', 'visionBestand', 'visionStationen', 'visionHaekchen', 'visionBrocken', 'visionDatenstruktur', 'visionMelden'].map((f) => read(`app/utils/${f}.ts`).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''))
  const all = texts.join('\n')

  it('is a goal and no plan: no step, no date to reach it, no demand on someone', () => {
    expect(PAGE_NAME_DE[VISION_PATH]).toContain('Vision')
    expect(TEXTE.VISION_DE.lead[1]).toContain('Darum sollte man den Weg jedes Gesetzes verfolgen können')
    expect(ZIEL.VISION_BEGONNEN_DE.lead).toContain('Eine Zusage')
    expect(all).not.toMatch(/Schritt|Fahrplan|Etappe|Roadmap/)
    expect(all).not.toMatch(/fordern|muss endlich|verlangen wir/)
  })

  it('says what the RIS is where the first part first names it', () => {
    // In the page's order (`app/pages/vision/index.vue`), up to the section that names it.
    const ersterTeil = JSON.stringify([TEXTE.VISION_DE.lead, TEXTE.VISION_BEISPIEL_DE, TEXTE.VISION_WARUM_DE])
    expect(ersterTeil.slice(ersterTeil.search(/\bRIS\b/))).toMatch(/^RIS, dem Rechtsinformationssystem des Bundes/)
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
    for (const text of [ZIEL.VISION_NUTZEN_DE.lead, ZIEL.VISION_RIS_DE.text]) expect(text).toContain('dieselben Angaben in derselben Ordnung')
  })

  it('keeps the house words and writes no address of the site', () => {
    expect(all).not.toMatch(/Paragraf\b|Ressort|Anordnung/)
    expect(all).not.toMatch(/(?:begutachtungs-|gesetzgebungs)monitor\.at/)
  })
})

describe('the three parts', () => {
  it('are pages of the site, each by the name the links between them use', () => {
    expect(TEXTE.VISION_TEILE.map((t) => t.path)).toEqual([VISION_PATH, VISION_GAPS_PATH, VISION_CHANGES_PATH])
    for (const { path, name } of TEXTE.VISION_TEILE.slice(1)) expect(PAGE_NAME_DE[path as keyof typeof PAGE_NAME_DE]).toBe(`Vision: ${name}`)
  })

  it('lead on to each other and back', () => {
    const nachbarn = read('app/components/vision/VisionNachbarn.vue')
    expect(nachbarn).toContain('VISION_TEILE[at - 1]')
    expect(nachbarn).toContain('VISION_TEILE[at + 1]')
    for (const t of TEXTE.VISION_TEILE.slice(1)) expect(t.tuer, t.name).toMatch(/\.$/)
  })

  it('put the way on before what one can do, and on the last part what one can do before the way back', () => {
    const rahmen = read('app/components/vision/VisionRahmen.vue')
    const at = (s: string) => rahmen.indexOf(s)
    expect(at('<VisionNachbarn v-if="weiter"')).toBeGreaterThan(at('<slot />'))
    expect(at('<ProseSection :id="VISION_WAS_TUN_ID"')).toBeGreaterThan(at('<VisionNachbarn v-if="weiter"'))
    expect(at('<VisionNachbarn v-if="!weiter"')).toBeGreaterThan(at('<ProseSection :id="VISION_WAS_TUN_ID"'))
    // The third part's worries stand behind what one can do, before the way back.
    expect(at('<slot name="danach"')).toBeGreaterThan(at('<ProseSection :id="VISION_WAS_TUN_ID"'))
    expect(at('<slot name="danach"')).toBeLessThan(at('<VisionNachbarn v-if="!weiter"'))
    const teil3 = read('app/pages/vision/aenderungen.vue')
    expect(teil3.indexOf(':id="VISION_EINWAENDE_ID"')).toBeGreaterThan(teil3.indexOf('<template #danach>'))
  })

  it('each have their sources', () => {
    for (const { key } of TEXTE.VISION_TEILE) expect(TEXTE.VISION_QUELLEN[key].length, key).toBeGreaterThan(0)
  })
})

describe('the address', () => {
  it('chooses a publisher\'s checklist by the parameter `/datenlage` had, and nothing for an unknown one', () => {
    const ids = ['bund', ...LAND_CODES.map((l) => LAND_SLUG[l])]
    expect(visionOpenAt('tirol', ids)).toBe('tirol')
    expect(visionOpenAt(['tirol', 'wien'], ids)).toBe('tirol')
    for (const value of ['atlantis', '', undefined]) expect(visionOpenAt(value, ids)).toBeNull()
  })

  it('writes the address it reads, closes what is open and leaves the rest of it alone', () => {
    const query = { quelle: 'tirol', dokument: 'vorlage' }
    expect(visionToggleTo(query, 'dokument', 'entwurf', 'vorlage')).toEqual({ query: { quelle: 'tirol', dokument: 'entwurf' } })
    expect(visionToggleTo(query, 'dokument', 'vorlage', 'vorlage')).toEqual({ query: { quelle: 'tirol' } })
    expect(visionToggleTo({ quelle: 'tirol' }, 'dokument', 'vorlage', null)).toEqual({ query })
  })

  it('takes over the old one for good', () => {
    expect(successorPath('/datenlage')).toBe(VISION_CHANGES_PATH)
    // `/datenlage?quelle=tirol#tirol`: the chosen checklist has the publisher's anchor.
    expect(read('app/components/vision/VisionListe.vue')).toContain('<TableFrame :id="stelle?.id"')
  })
})
