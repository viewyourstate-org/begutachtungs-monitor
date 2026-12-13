/**
 * WHETHER a Land's draft implements EU law — the Länder's counterpart of the
 * Bund's Vorblatt (04.11.2026).
 *
 * PURE MODULE — passages and lines in, a reading out; no Nitro globals,
 * relative imports only. The service (`landEuService.ts`) hands in what the
 * Erläuterungen' reader read (`laender/landExplanationsRead.ts`), the
 * corpus script (`scripts/corpus/euLaender.ts`) the same from its cache.
 *
 * The Länder have no WFA tool, and still most of them answer the question
 * in a place of its own (measured over 489 drafts of GP XXVIII):
 *
 *  1. THE WFA HEADING — the Bund's „Verhältnis zu (den) Rechtsvorschriften
 *     der Europäischen Union", read with the Bund's own reader
 *     (`vorblattEuSection`, `classifyVorblatt`) over the documents' lines:
 *     Steiermark's „Allgemeiner Teil mit wirkungsorientierter
 *     Folgenabschätzung" (36 of 40), Burgenland's and Wien's Vorblatt,
 *     Oberösterreich's fixed section V. Road `vorblatt`.
 *  2. A HEADED EU PASSAGE in the general part — Salzburg's „3.
 *     Übereinstimmung mit dem EU-Recht", „EU-Konformität" (Salzburg,
 *     Niederösterreich), Vorarlberg's „4. EU-Recht", Kärnten's few. One
 *     list for all nine Länder (`LAND_EU_HEADING`), never one per Land: a
 *     Land that changes its template keeps being read. Road
 *     `erlaeuterungen`.
 *
 * Either is a dedicated, headed statement — the Land's Vorblatt in all but
 * name — and decides „whether" with the Vorblatt's weight (rule D1), and,
 * unlike the Bund's D5 road through the prose, may name the act it
 * implements: Oberösterreich's section V lists them („Folgende
 * unionsrechtliche Vorschriften werden unmittelbar durch das vorliegende
 * Landesgesetz umgesetzt: - Richtlinie (EU) 2024/1499 …"). Where neither
 * speaks, the general part's prose decides through
 * `readExplanationsEuSignal`, exactly as the Bund's D5 road (Kärnten and
 * Tirol write their EU sentence into running text), and names an act only
 * from the sentence that says the draft implements it (`proseActSentences`,
 * 13.12.2026).
 *
 * WHAT IS NO HEADING. Salzburg's Erläuterungen reader takes the Ziffern of
 * a quoted Umsetzungshinweis for numbered headings — „12. Richtlinie (EU)
 * 2024/1233 des Europäischen Parlaments und des Rates", about 25 of them —
 * and Oberösterreich's Natura-2000 Verordnungen head „Europaschutzgebiet".
 * The list matches the whole normalised heading, and a heading that cites
 * an act is none.
 */
import { parseEuActCitations, readEuActCitations, type EuAct, uniqueActs } from './actCitations'
import { decideEuMarker, explanationsMarker, type MarkerDecision } from './euMarker'
import { ERL_DURCHFUEHRUNG, readExplanationsEuSignal, withoutForeignSignals, type ExplanationsPassageText, type LawSignal } from './umsetzungshinweis'
import { classifyVorblatt, classifyVorblattSentence, sentencesOf, type VorblattClass } from './vorblatt'

/**
 * The Länder's EU headings, normalised (`normaliseLandHeading`) — every
 * spelling the corpus showed (Länder measurement, 04.11.2026): „Verhältnis
 * zu (den) Rechtsvorschriften der Europäischen Union" (Bgld, OÖ, W), „EU -
 * (EWR-) Konformität" (Bgld), „EU-Konformität" (Sbg, NÖ), „Übereinstimmung
 * mit (dem|den) EU-Recht/Unionsrecht" (Sbg, Ktn), „Vereinbarkeit mit dem
 * Unionsrecht" (Sbg), „EU-Recht" (Vbg) — and the forms of the same idea a
 * Land may yet write: „Unionsrecht", „Europarecht", „Gemeinschaftsrecht",
 * „Verhältnis zum Unionsrecht", „Bezug zum Unionsrecht".
 */
export const LAND_EU_HEADING = new RegExp(`^(?:${[
  String.raw`verhältnis zu (?:den )?rechtsvorschriften der europäischen union`,
  String.raw`verhältnis zum (?:unionsrecht|eu-recht|europarecht|gemeinschaftsrecht)`,
  String.raw`(?:übereinstimmung|vereinbarkeit) mit (?:dem |den )?(?:eu-recht|unionsrecht|europarecht|gemeinschaftsrecht)`,
  String.raw`eu-(?:\(ewr-?\) ?)?konformität`,
  String.raw`bezug zum (?:unionsrecht|eu-recht)`,
  String.raw`eu-recht|unionsrecht|europarecht|gemeinschaftsrecht`,
].join('|')})$`)

/**
 * A heading as the list reads it: its numbering („3.", „III.", „c)", „V.",
 * „B.") off, spaces collapsed, a hyphen's spaces gone („EU - (EWR-)"),
 * the colon off, lower case.
 */
export function normaliseLandHeading(heading: string): string {
  return heading
    .trim()
    .replace(/^(?:(?:[IVXLC]+|\d+(?:\.\d+)*|[A-Za-z])[.)]\s*)+/, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s*:$/, '')
    .trim()
    .toLowerCase()
}

/** Whether a general-part heading is the Land's EU statement — never one that cites an act. */
export function isLandEuHeading(heading: string | null | undefined): boolean {
  if (!heading) return false
  if (parseEuActCitations(heading).length) return false
  return LAND_EU_HEADING.test(normaliseLandHeading(heading))
}

/** Which road gave the statement. */
export type LandEuRoad = 'vorblatt' | 'erlaeuterungen'

/** The Land's EU statement, read: its text, its class, and where it stood. */
export interface LandEuStatement {
  road: LandEuRoad
  /** The heading as printed, for the `erlaeuterungen` road; null for the WFA heading. */
  heading: string | null
  /** The statement's text, whitespace normalised. */
  sentence: string
  cls: VorblattClass
}

/**
 * The Land's EU statement: the WFA heading in the documents' `lines` first
 * (pages one after the other, as `linesOfPages` gives them), then a headed
 * EU passage of the general part. Null where neither exists — then the
 * prose decides (`decideLandEuMarker`).
 */
export function readLandEuStatement(general: readonly ExplanationsPassageText[], lines: readonly string[] | null): LandEuStatement | null {
  if (lines?.length) {
    const wfa = classifyVorblatt(lines)
    if (wfa.sentence && wfa.cls) return { road: 'vorblatt', heading: null, sentence: wfa.sentence, cls: wfa.cls }
  }
  const passages = general.filter((p) => isLandEuHeading(p.heading))
  const sentence = passages.flatMap((p) => p.text).join(' ').replace(/\s+/g, ' ').trim()
  if (!passages.length || !sentence) return null
  return { road: 'erlaeuterungen', heading: passages[0]!.heading, sentence, cls: classifyVorblattSentence(sentence) }
}

/**
 * The lead of an enumeration: „dient der Umsetzung folgender Rechtsakte der
 * Europäischen Union:", „Folgende unionsrechtliche Vorschriften werden …
 * umgesetzt:" — not „(im Folgenden: EPBD)", which names a short form.
 */
const ENUMERATION_LEAD = /(?<!\bim\s)\b[Ff]olgende[rnsm]?\b[^:;]{0,200}:/g
/** The enumeration's first act stands at most this far after its lead („1. Umsetzung von Bestimmungen der Richtlinie …"). */
const FIRST_ITEM_REACH = 80
/**
 * Where an enumeration ends: the first sentence end after its lead — a
 * point after anything but an abbreviation of a citation („ABl.", „Nr.",
 * „S.", „Art.") or an item's number („1. Richtlinie …"), and before a
 * capitalised word that is no month („vom 7. Mai 2024"). Items run on in „;", „, -", „S. 115. 2. Richtlinie …", none of
 * which ends a sentence so.
 */
const SENTENCE_END = /(?<!\b(?:ABl|Nr|S|Art|Abs|lit|Z|vgl|bzw|idF|Pkt|Anh|iVm)|(?:^|\s)\d{1,3}[a-z]?)\.\s+(?!(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\b)(?=[A-ZÄÖÜ][a-zäöüß])/g

/**
 * The enumerations of a statement, as text: each from its lead's colon to
 * the end of its last item (`SENTENCE_END`) — only where the first act
 * follows the lead directly, so a lead that introduces anything else is
 * none. Empty where the statement enumerates no acts.
 */
export function enumerationsOf(text: string): string[] {
  const out: string[] = []
  for (const lead of text.matchAll(ENUMERATION_LEAD)) {
    const from = lead.index! + lead[0].length
    const rest = text.slice(from)
    const first = readEuActCitations(rest).occurrences[0]
    if (!first || first.at > FIRST_ITEM_REACH) continue
    SENTENCE_END.lastIndex = 0
    const end = SENTENCE_END.exec(rest)
    out.push(rest.slice(0, end ? end.index + 1 : rest.length))
  }
  return out
}

/**
 * The acts a statement names as implemented — acts in another act's title
 * left out. Where the statement enumerates them („dient der Umsetzung
 * folgender Rechtsakte …: - Richtlinie … - Richtlinie …", „1. … 2. …"),
 * only the enumerated items count (05.11.2026): Burgenland's GADG (c372)
 * goes on after its list „Die Durchführung einer Verhältnismäßigkeitsprüfung
 * gemäß den Vorgaben … bzw. der Richtlinie 2018/958/EU … war nicht
 * erforderlich", and 2018/958 stood on the page as an act of the draft.
 * An item keeps its amendment („…, in der Fassung der Richtlinie (EU)
 * 2023/2413"), which is usually the act the draft adds (D4a).
 */
export function statementActs(statement: LandEuStatement | null): EuAct[] {
  if (!statement) return []
  const enumerations = enumerationsOf(statement.sentence)
  if (!enumerations.length) return parseEuActCitations(statement.sentence, { implemented: true })
  return uniqueActs(enumerations.map((e) => parseEuActCitations(e, { implemented: true })))
}

/** The fact for a Land's draft, and whether the statement's and the law text's acts may be named. */
export interface LandMarkerDecision extends MarkerDecision {
  /** False on the prose road (D5): there the statement's and the law text's acts are not named; the prose's own sentence may name one (`proseActSentences`). */
  actsAllowed: boolean
}

/**
 * The page's decision for a Land: the statement with the Vorblatt's weight
 * where the Land wrote one (D1, D2); where it did not, the law text's own
 * hint where it names an act (05.11.2026: Tirol's „§ 13b Durchführung von
 * Unionsrecht" in t-2026-588 named Verordnung (EU) 2024/1028, and the page
 * printed the prose's fact without it); then the prose of the general part
 * (D5). `law` is what the draft's law text says — its `signal` the strongest
 * of a window or quoted hint that names an act (`actSignal`).
 *
 * A STATEMENT IN WORDS THE CLASSIFIER DOES NOT KNOW (`freitext`) is not a
 * „no" (04.11.2026). The Bund's Vorblatt prints one of a few fixed
 * sentences, so there an unknown one says nothing; a Land writes its own,
 * and Salzburg's „Die vorgeschlagenen Regelungen dienen der Umsetzung von
 * Unionsrecht" (34443) or „… dient der Durchführung der Verordnung (EU)
 * 2016/2031" are yes in words of their own. Read so, 15 Salzburg drafts
 * lost a fact the general part's prose had given them. So an unknown
 * statement is read with the prose reader (`readExplanationsEuSignal`):
 * first itself — then it still speaks as the headed statement and may name
 * acts —, then the whole general part (D5), whose acts the page names only from
 * the sentence that says the draft implements them (`proseActSentences`). A
 * statement the classifier reads as a no (`frei-nein`, `nicht-eu`) stays
 * one, whatever the prose around it says.
 */
export function decideLandEuMarker(
  statement: LandEuStatement | null,
  general: readonly ExplanationsPassageText[],
  law: { signal: LawSignal | null; acts: readonly EuAct[] },
): LandMarkerDecision {
  if (statement && statement.cls !== 'freitext') {
    const d = decideEuMarker({ vorblatt: [statement.cls], law, explanations: null })
    return { ...d, source: d.source === 'vorblatt' ? statement.road : d.source, actsAllowed: true }
  }
  if (statement) {
    // The statement in words of its own still speaks before the law text.
    const own = readExplanationsEuSignal([{ heading: statement.heading, text: [statement.sentence] }]).signal
    if (own) return { marker: explanationsMarker(own), source: statement.road, contradicting: false, actsAllowed: true }
  }
  const signal = readExplanationsEuSignal(general).signal
  const d = decideEuMarker({ vorblatt: [], law, explanations: signal })
  return { ...d, actsAllowed: d.source === 'gesetzestext' }
}

// ---------------------------------------------------------------------------
// Oberösterreich's Umsetzungshinweis per provision, in the Besonderer Teil
// ---------------------------------------------------------------------------

/** The fixed label: „Umsetzungshinweis:", „Umsetzungshinweise:", „Umsetzungshinweis zu Abs. 4:" — alone on its line, or opening the paragraph. */
const HINWEIS_LABEL = /^Umsetzungshinweise?(?:\s+zu\s+[^:]{1,40})?:\s*/

/** One „Umsetzungshinweis:" of the particular part: the entry it stands in, its text, its acts. */
export interface EntryHinweis {
  heading: string
  text: string
  acts: EuAct[]
}

/**
 * The Umsetzungshinweise of the particular part (04.11.2026). Oberösterreich
 * writes the hint per provision into its Erläuterungen, in a fixed form
 * with the § it concerns: „Zu Art. II Z 11 (§ 14 Abs. 1): Umsetzungshinweis:
 * Durch § 14 Abs. 1 Oö. ADG und § 27 Abs. 1 Oö. GBG 2021 werden Art. 4 der
 * Richtlinie (EU) 2024/1499 sowie der gleichlautende Art. 4 der Richtlinie
 * (EU) 2024/1500 umgesetzt." (ooe-2026-16120) — a labelled statement tied to
 * a provision, so it names acts as the law text's hint does, and not as the
 * prose of the general part (D5). The reader takes the paragraph after the
 * label where the label stands alone, as the Erläuterungen' reader splits
 * it.
 */
export function entryHinweise(particular: readonly { heading: string; text: readonly string[] }[]): EntryHinweis[] {
  const out: EntryHinweis[] = []
  for (const entry of particular) {
    entry.text.forEach((paragraph, i) => {
      if (!HINWEIS_LABEL.test(paragraph)) return
      const rest = paragraph.replace(HINWEIS_LABEL, '').trim()
      const text = (rest || entry.text[i + 1] || '').replace(/\s+/g, ' ').trim()
      const acts = uniqueActs(sentencesOf(text).filter((sentence) => IMPLEMENTING.test(sentence)).map((sentence) => parseEuActCitations(sentence, { implemented: true })))
      if (acts.length) out.push({ heading: entry.heading, text, acts })
    })
  }
  return out
}

/**
 * The sentences of a hint that say what is implemented. A hint also
 * describes what the directives demand, and such a sentence may list other
 * acts as the scope of a measure: „Art. 5 Abs. 2 der Richtlinie (EU)
 * 2024/1499 … sehen vor, dass Gleichbehandlungsstellen befugt sind,
 * Maßnahmen … im Sinn der Richtlinien 79/7/EWG, 2000/43/EG, … und 2010/41/EU
 * durchzuführen" named six directives the draft does not implement, and the
 * one the Land never transposed put a deadline of 2012 on the bar
 * (ooe-2026-16120, 04.11.2026). Only a sentence with the implementing verb
 * names acts: „werden … umgesetzt", „dient der Umsetzung von", „setzt … um",
 * „wird … entsprochen", „Rechnung tragen", „erfüllen die Vorgaben des",
 * „resultiert aus".
 */
const IMPLEMENTING_VERBS = [
  String.raw`umgesetzt|umzusetzen|\bUmsetzung\s+(?:der|des|von|einer)\b|\bsetz(?:t|en)\b[^;]{0,160}?\bum\b`,
  String.raw`entsprochen|Rechnung\s+(?:zu\s+)?tragen|resultiert\s+aus`,
]
const IMPLEMENTING = new RegExp([...IMPLEMENTING_VERBS, String.raw`\bVorgaben\s+(?:des|der|gemäß)(?![\wäöüß])`].join('|'))

// ---------------------------------------------------------------------------
// The prose road: which act, from the sentence in which the draft says it
// ---------------------------------------------------------------------------

/**
 * The draft speaking of itself: „Durch den vorliegenden Gesetzesentwurf",
 * „Art. II des Entwurfs", „Mit dieser Novelle", „die vorgeschlagenen
 * Regelungen", „Mit der nunmehr vorliegenden Novelle". A bare „Novelle" is
 * none: „gemeinsam mit der nachfolgenden Novelle zur Bgld. Bauverordnung,
 * mit der die Richtlinie (EU) 2024/1275 … umgesetzt werden soll" is another
 * draft (bgld-7652ffc5…, 13.12.2026). Nor is an EU act: „gemäß Art. 5
 * dieser Verordnung (EU) 2023/1115", „der Entwurf einer Richtlinie".
 */
const NO_EU_ACT = String.raw`(?!\s*\((?:EU|EG|EWG)\))`
const DRAFT_SELF = new RegExp([
  String.raw`\b(?:vorliegende|vorgeschlagene|gegenständliche)[nrsm]?\s+(?:[\wäöüß-]+\s+)?(?:Landes)?(?:[Gg]esetz|[Vv]erordnung|[\wäöüß-]*[Nn]ovelle|[Ee]ntwurf|Regelung|Bestimmung|Änderung|[\wäöüß-]*[Vv]orhaben)${NO_EU_ACT}`,
  String.raw`\bdiese[mrsn]?\s+(?:Landes)?(?:[Gg]esetz|[Vv]erordnung|[Nn]ovelle|[Ee]ntwurf)${NO_EU_ACT}`,
  String.raw`\b(?:Gesetz(?:es)?|Verordnungs)?[Ee]ntwurf(?:e?s)?\b(?!\s+(?:einer|eines)\s+(?:Richtlinie|Beschlusses|Verordnung\s*\((?:EU|EG)\)|[Dd]elegierten|Durchführungs))`,
].join('|'))

/**
 * The verbs that say the draft implements, in prose: the hint's
 * (`IMPLEMENTING`) without „Vorgaben des" — „Die Durchführung einer
 * Verhältnismäßigkeitsprüfung gemäß den Vorgaben … der Richtlinie
 * 2018/958/EU … war nicht erforderlich, da die vorgeschlagene Regelung …"
 * (bgld-c372…) is no implementation —, and a Verordnung's „Durchführung".
 */
const PROSE_IMPLEMENTING = new RegExp(IMPLEMENTING_VERBS.join('|'))
/** The past: „Inhalt dieses Gesetzes war die Umsetzung der Richtlinie 2005/36/EG" (bgld-d6036…) — what an earlier law did. */
const PAST = /\b(?:war|waren)\b/
/**
 * The law in force: „… da die Richtlinie (EU) 2018/2001 im K-EG bereits
 * umgesetzt ist" — coverage that already exists, one of D5's three wrong
 * classes. „bereits … umgesetzt" and the state passive „umgesetzt ist/sind".
 */
const IN_FORCE = /\bbereits\b[^.;]{0,160}?\b(?:umgesetzt|entsprochen)\b|\b(?:umgesetzt|entsprochen)\s+(?:ist|sind)\b/

/** One sentence of the general part that names, for the draft itself, the act it implements. */
export interface ProseActSentence {
  text: string
  acts: EuAct[]
}

/**
 * Which act a draft implements, read from the prose of its general part
 * where the Land writes no EU section and the law text names none — the
 * Länder's exception to rule D5 (13.12.2026). Kärnten and Tirol write their
 * EU sentence into running text: „Durch den vorliegenden Gesetzesentwurf
 * sollen … die aus unionsrechtlichen Gründen zwingenden Bestimmungen der
 * Richtlinie (EU) 2018/2001 idF der Richtlinie (EU) 2023/2413 und der
 * Richtlinie (EU) 2023/1791 umgesetzt werden." (ktn-35244-2025-21), „Der
 * vorgeschlagene Art. I … sowie Art. II des Entwurfs dienen der Umsetzung
 * von Art. 8 Abs. 3 der Richtlinie (EU) 2018/844 …" (ktn-37870-2025-7).
 *
 * D5 named no act because a paragraph's acts were the wrong ones three
 * times in seven (04.11.2026): past implementation, coverage that already
 * exists, the base directive instead of the amending one. So an act is
 * named only from ONE SENTENCE that says all three things at once: it
 * implements (`PROSE_IMPLEMENTING`, or a Verordnung's „Durchführung",
 * `ERL_DURCHFUEHRUNG`), it speaks of the draft itself (`DRAFT_SELF`), and
 * it cites the act by its number. Past tense and sentences about other
 * laws are blanked first (`withoutForeignSignals`), a sentence in „war"
 * (`PAST`) or about the law in force (`IN_FORCE`) is skipped, an EU act is
 * never the draft speaking of itself, an act in another act's title is
 * left out (`implemented`), and a base act cited „idF" keeps no deadline
 * (D4a, `baseActsOf` over these sentences).
 * A short name („Whistleblowing-Richtlinie", ktn-37305-2025-1) or a
 * sentence about the law in force („In Umsetzung von Art. 19 … besteht in
 * § 17 K-HSchG …") names nothing: the act stays unnamed, never guessed.
 */
export function proseActSentences(general: readonly ExplanationsPassageText[]): ProseActSentence[] {
  const out: ProseActSentence[] = []
  for (const passage of general) {
    for (const paragraph of [...(passage.heading ? [passage.heading] : []), ...passage.text]) {
      for (const sentence of sentencesOf(withoutForeignSignals(paragraph).replace(/\s+/g, ' ').trim())) {
        if (!PROSE_IMPLEMENTING.test(sentence) && !ERL_DURCHFUEHRUNG.test(sentence)) continue
        if (!DRAFT_SELF.test(sentence) || PAST.test(sentence) || IN_FORCE.test(sentence)) continue
        const acts = parseEuActCitations(sentence, { implemented: true })
        if (acts.length) out.push({ text: sentence, acts })
      }
    }
  }
  return out
}
