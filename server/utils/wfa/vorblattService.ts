/**
 * What a federal draft's Vorblatt says, read twice from one text: about
 * significant effects — the row „Wesentliche Auswirkungen" of „Der Entwurf"
 * (`reading`, with `gap` saying why there is none) — and, for a RIS record,
 * its „Ziele" for the lead under the title (`ziele`, 05.12.2026; null where
 * no Vorblatt carries them in the form read, which is no gap: the lead is
 * not a step of the procedure).
 *
 * Nuxt-aware glue around the pure reader (`wirkungsdimensionen.ts`). The
 * draft's RIS record is resolved exactly as for the EU fact
 * (`eu/euService.ts`, `readEuRecht` and `readRisEuRecht`): a
 * Ministerialentwurf through the RIS↔ME join, a Begutachtung without a
 * Gegenstand from its own record. Each Vorblatt's text comes from the EU
 * fact's cached `vorblattPages`, so a PDF both read is fetched once.
 *
 * Its own endpoint and its own answer (`VorblattResponse`), asked after
 * first paint like the EU fact's: the EU fact, its store and its reader
 * version stay as they are, and nothing here changes what a stored EU fact
 * says. No list reads a PDF: only the draft's own page asks.
 *
 * **A failure is not an answer**, as for the EU fact: a Vorblatt that
 * cannot be fetched throws, nothing is stored, and the page says „gerade
 * nicht abrufbar". A PDF that pdf.js cannot open is a property of the
 * document and reads as one without text.
 */
import type { TraceLink, VorblattResponse, VorblattZiele } from '#shared/types'
import { hasTextLayer, isVorblattDocument, linesOfPages } from '../eu/vorblatt'
import { vorblattPages } from '../eu/euService'
import { combineVorblaetter, wirkungsdimensionenParts, type WfaDocumentReading } from './wirkungsdimensionen'
import { vorblattZiele } from './vorblattZiele'
import { DERIVED_CACHE } from '../cache/base'
import { DERIVED_ANALYSIS_TTL_S } from '../cache/ttl'
import { getRisMapForGp, getRisBegutRecord } from '../ris/begutCorpus'
import type { RisBegutFlat } from '../ris/risRecord'

const NO_RIS_RECORD: VorblattResponse = { reading: null, gap: 'no-ris-record', sources: [], ziele: null }

/**
 * The record's Vorblätter, each read. A Vorblatt listed without a PDF counts
 * as one without text: its RIS XML and HTML are page images
 * (`docs/api-exploration.md`, „The Vorblatt and the WFA"). `sources` are the PDFs read, unreadable
 * ones included, so a reader can open what the monitor could not read.
 */
async function readVorblatt(record: RisBegutFlat): Promise<VorblattResponse> {
  const docs = record.otherDocuments.filter((d) => isVorblattDocument(d.name))
  const readings: (WfaDocumentReading[] | null)[] = []
  const sources: TraceLink[] = []
  // The goals of every Vorblatt that carries them in the form read (`vorblattZiele.ts`).
  const goals: VorblattZiele[] = []
  for (const d of docs) {
    const url = d.urls.pdf
    if (!url) {
      readings.push(null)
      continue
    }
    sources.push({ label: 'Vorblatt', url })
    const pages = await vorblattPages(url)
    const lines = pages ? linesOfPages(pages) : []
    const readable = Boolean(pages) && hasTextLayer(lines)
    readings.push(readable ? wirkungsdimensionenParts(lines) : null)
    const read = readable ? vorblattZiele(lines) : null
    if (read) goals.push({ ...read, url })
  }
  // Only where one Vorblatt carries goals (05.12.2026, maintainer): with two,
  // the first one's goals would stand as the whole draft's. Of the 281
  // records with goals in the cached corpus, one has two Vorblätter.
  const ziele = goals.length === 1 ? goals[0]! : null
  return { ...combineVorblaetter(readings), sources, ziele }
}

/** The cached half of `getVorblatt`. */
export const readMeVorblatt = defineCachedFunction(
  async (gp: string, inr: number): Promise<VorblattResponse> => {
    // Ambiguous or unmatched alike: only through the record is there a Vorblatt.
    const row = (await getRisMapForGp(gp)).rows.find((r) => r.inr === inr) ?? null
    if (!row?.risId) return NO_RIS_RECORD
    const record = await getRisBegutRecord(row.risId)
    if (!record) return NO_RIS_RECORD
    // No `ziele` for a Ministerialentwurf: its page takes the lead from
    // Parliament's Kurzinformation, which shows the same goals.
    return { ...(await readVorblatt(record)), ziele: null }
  },
  {
    // -v2 since 05.12.2026: the answer carries `ziele`.
    name: 'vorblatt-me-v2',
    base: DERIVED_CACHE,
    getKey: (gp: string, inr: number) => `${gp}-${inr}`,
    maxAge: DERIVED_ANALYSIS_TTL_S,
    swr: false,
  },
)

/** For a Ministerialentwurf: through the RIS↔ME join, like the EU fact. */
export async function getVorblatt(gp: string, inr: number): Promise<VorblattResponse> {
  return readMeVorblatt(gp, inr)
}

/** The cached half of `getRisVorblatt`. */
export const readRisVorblatt = defineCachedFunction(
  async (id: string): Promise<VorblattResponse> => {
    const record = await getRisBegutRecord(id)
    if (!record) throw createError({ statusCode: 404, statusMessage: 'Begutachtung nicht gefunden' })
    return readVorblatt(record)
  },
  {
    // -v2 since 05.12.2026: the answer carries `ziele`.
    name: 'vorblatt-ris-v2',
    base: DERIVED_CACHE,
    getKey: (id: string) => id,
    maxAge: DERIVED_ANALYSIS_TTL_S,
    swr: false,
  },
)

/** For a Begutachtung without a parliamentary Gegenstand: straight from its own record. */
export async function getRisVorblatt(id: string): Promise<VorblattResponse> {
  return readRisVorblatt(id)
}
