/**
 * GDPR enforcement: classification of submitter names from the
 * Parliament API (list 142 — SNME on a Ministerialentwurf, SN on a
 * Regierungsvorlage; the strings have the same shapes).
 *
 * PURE MODULE — no Nuxt auto-imports, only relative imports,
 * so vitest can execute the module directly.
 *
 * Hard invariant: the name of a private person
 * must NEVER leave the server. The safe default is therefore `person` with
 * `name: null` — an organisation misclassified as a person is a cosmetic
 * bug, the opposite direction would publish a name.
 *
 * The cosmetic bug is not rare and not evenly spread. Measured on every
 * GP-XXVIII Stellungnahme on 2026-09-15 (`scripts/audit/classifier.ts`): at
 * least 334 of the 2,996 rows filed as "person" were institutions — 221 of
 * them federal ministries in their own short form ("BM f. Finanzen"), then
 * courts, the Datenschutzbehörde, the FMA, the Umweltanwaltschaften and a
 * handful of brand-style NGOs. Every pattern added that day was held against
 * the comma-form person names of the same corpus and matched none of them.
 * Refused on the same evidence: a bare semicolon rule (persons file as
 * "Mustermann, Florian; Dr. med. dent."), all-caps ("MUSTERMANN, PETER")
 * and digits ("Muster, Ma8").
 *
 * The audit also found the opposite error, which is the one that matters:
 * "Lastname, Firstname; Universität Salzburg" — a person filing with an
 * affiliation — was published whole, name included, because the affiliation
 * carried the keyword. 239 rows in GP XXVII, 2 in GP XXVIII.
 * `leadsWithPersonName` closes that: the segment that names the submitter
 * decides, and it is checked before any organisation signal.
 */
import type { SubmitterKind } from '../../../shared/types'
import { ORG_ALLOWLIST, ORG_OPENINGS } from './orgAllowlist'

interface SubmitterClassification {
  kind: SubmitterKind
  name: string | null
}

const PERSON: SubmitterClassification = { kind: 'person', name: null }
const NONPUBLIC: SubmitterClassification = { kind: 'nonpublic', name: null }

/** The API's placeholder for non-public submissions. */
const NONPUBLIC_RE = /nicht-?\s*öffentliche?\s+stellungnahme/i

/**
 * The segment separator of GP XXVI and earlier: „Organisation*Funktion*Name"
 * where later periods write a semicolon — 1.519 rows of GP XXVI/ME carry
 * it. Read as one, every rule that splits at the semicolon saw a single
 * segment there. Not the gender star, which is always „*in" or „*innen…"
 * with no further letter („Richter*innen", „Hochschüler*innenschaft",
 * „Pflegeanwält*innen"); „*institut" and „*international" are separators.
 * And only where a word follows: „(VkA*)" and a trailing „Frauen*" are not.
 */
const STAR_SEPARATOR_RE = /\s*\*(?!in(?:nen\p{Ll}*)?(?!\p{L}))(?=\s*\p{L})\s*/gu

/**
 * The whole string, or its naming segment: "Vier Pfoten; Stiftung für
 * Tierschutz" is allowlisted by its first segment, the department after the
 * semicolon varies from filing to filing.
 *
 * A head match therefore prints the HEAD only — the display name if the
 * entry carries one, otherwise the head as it stands upstream, never the
 * tail. What follows the semicolon is unverified, and "Org; <Vorname
 * Nachname>" is a measured class of this data: printing the full string
 * published the person standing behind the allowlisted organisation, and
 * because the allowlist outranks the upstream `P` flag
 * (`classifySubmitter`) nothing downstream could take that back.
 *
 * Returns the name to print, or null when the string is not allowlisted —
 * so "not listed" and "listed, print as it stands" stay distinguishable.
 */
function allowlistedName(s: string): string | null {
  const full = ALLOWLIST.get(allowlistKey(s))
  if (full !== undefined) return full ?? s
  // The longest listed run of leading segments, not only the first: with the
  // star read as a separator, „ÖSKOR * Radiologietechnologie; …" is a
  // verified name of two segments followed by an unverified third.
  const segments = s.split(';').map((t) => t.trim())
  for (let n = segments.length - 1; n >= 1; n--) {
    const head = segments.slice(0, n).join('; ')
    const listed = ALLOWLIST.get(allowlistKey(head))
    if (listed !== undefined) return listed ?? head
  }
  return null
}

/** Case and the spacing around a semicolon do not distinguish two entries. */
function allowlistKey(s: string): string {
  return s.toLowerCase().replace(/\s*;\s*/g, '; ')
}

const ALLOWLIST = new Map([...ORG_ALLOWLIST].map(([k, v]) => [allowlistKey(k), v]))

/**
 * "(4880 St. Georgen im Attergau)" suffix — only ever appears on private
 * persons. It ends the naming segment, not necessarily the string: a
 * semicolon may follow it ("… (1010 Wien); Universität Wien"), and anchoring
 * on the string's end alone threw away the API's strongest person signal
 * exactly where an affiliation came after it.
 */
const PLZ_SUFFIX_RE = /\s*\(\d{4,5}\s+[^)]+\)\s*(?=;|$)/

/** The legal forms of a firm, which may carry its owner's name (docs/decisions/legal.md). */
const FIRM_FORM_PATTERNS: RegExp[] = [
  /\bGmbH\b/i,
  /\bGesmbH\b/i,
  /\bGes\.\s?m\.\s?b\.\s?H\.?/i,
  /\bm\.\s?b\.\s?H\.?/i,
  /\bmbH\b/,
  /\bAG\b/,
  /\bOG\b/,
  /\bKG\b/,
  /\bKEG\b/,
  /\bSE\b/,
  /\be\.\s?U\.?(?=\s|$)/,
  /&\s?Co\b/i,
]

/**
 * Legal forms — never occur in personal names and therefore beat every
 * person pattern. Short forms (AG, OG, KG, SE) are case-sensitive so they
 * don't match initials/names.
 */
const LEGAL_FORM_PATTERNS: RegExp[] = [...FIRM_FORM_PATTERNS, /\beGen\b/, /\be\.\s?V\.?(?=\s|$)/]

/**
 * The chambers a row is printed by, by the word before „-kammer". A closed
 * list, because surnames end that way too: with any „…kammer", and
 * „Landkammer" among these, „Bgm. <Vorname Vorname> Landkammer" was the
 * organisation „Landkammer". A word is added where a row read needs it.
 */
const CHAMBER =
  '(?:wirtschafts|arbeiter|arbeits|bundes|landes|landwirtschafts|[äa]rzte|apotheker|notariats?|rechtsanwalts|ziviltechniker|patentanwalts|ingenieur)kammer'

/**
 * Strong org signals: tokens that are practically never part of a personal
 * name. They also overrule the "Lastname, Firstname" pattern
 * (e.g. "Wirtschaftskammer Österreich, Abteilung Sozialpolitik").
 * Risky standalone words (Kammer, Amt, Land, Bund …) are deliberately NOT
 * listed bare here — only in compounds or with context.
 */
const STRONG_ORG_PATTERNS: RegExp[] = [
  /ministerium/i,
  // The ministries' own short form in list 142 ("BM f. Finanzen", "BM f.
  // Arbeit, Soziales, …") — 221 rows of GP XXVIII read as "Privatperson".
  // Written out as "BM für …" too (GP XXVII, 2026-09-28).
  /^BM\s?(?:f\.|für)\s/i,
  /kanzleramt/i,
  new RegExp(CHAMBER, 'i'),
  /(?<!\p{L})kammer\s+(?:für|der|des)\b/iu,
  /gewerkschaft/i,
  /gesellschaft\b/i,
  /universität/i,
  /(?:fach)?hochschule/i,
  /gerichtshof|rechnungshof|volksanwaltschaft/i,
  // Oberlandesgericht Wien, Landesgericht Korneuburg, Verwaltungsgericht Wien;
  // Staatsanwaltschaft, Umweltanwaltschaft, Kinder- und Jugendanwaltschaft
  // (never "Anwalt" alone — that is a profession, and persons file as
  // "Huber, Anna; Rechtsanwältin"); Datenschutzbehörde; Finanzmarktaufsicht.
  // Strong, because these file in comma form too ("Staatsanwaltschaft
  // Innsbruck, Staatsanwaltschaft Feldkirch").
  /gericht(?:e|s|es|en)?\b/i,
  /anwaltschaft(?:en)?\b/i,
  /behörden?\b/i,
  /aufsicht\b/i,
  /bundesamt|landesamt|gemeindeamt|\bamt\s+der\b/i,
  /landesregierung|landtag\b|magistrat|bezirkshauptmannschaft/i,
  /sozialversicherung|gesundheitskasse|krankenkasse|pensionsversicherung|unfallversicherung/i,
  /genossenschaft/i,
  /bischofskonferenz|erzdiözese|diözese/i,
  /stiftung\b/i,
  // Städtebund and Gemeindebund file with their Landesgruppe behind a comma
  // („Österreichischer Städtebund, Landesgruppe Kärnten", Kärnten's
  // Stellungnahmen, 23.10.2026), which the person comma form took. Neither
  // is part of a name.
  /städtebund|gemeindebund/i,
]

/**
 * Bundesländer as they appear behind "AK"/"BAK" (Arbeiterkammer,
 * Bundesarbeitskammer) — the chambers file under their initials.
 */
const LAENDER =
  'Wien|Niederösterreich|Oberösterreich|Salzburg|Steiermark|Kärnten|Tirol|Vorarlberg|Burgenland|Österreich'

/** Further org indicators — checked only AFTER the person patterns. */
const ORG_PATTERNS: RegExp[] = [
  ...STRONG_ORG_PATTERNS,
  /\bverein\b|vereinigung/i,
  /verband/i,
  /institut/i,
  /\bbundes[a-zäöüß]/i,
  // The genitive too (2026-09-27): "Österreichs E-Wirtschaft", "Oesterreichs
  // Energie", "Arbeiter-Samariter-Bund Österreichs" — two capitalized words,
  // so without the signal the head read as a bare "Vorname Nachname".
  /österreichs?\b|oesterreichs?\b|\baustria\b/i,
  /\bgemeinde\b|marktgemeinde|stadtgemeinde|gemeindebund/i,
  /\bstadt\b/i,
  /\bland\s+(?:tirol|salzburg|steiermark|kärnten|oberösterreich|niederösterreich|burgenland|vorarlberg|wien)\b/i,
  /[a-zäöüß]bund\b/i,
  /versicherung\b/i,
  /kommission\b|konferenz\b|beirat\b/i,
  /initiative\b|plattform\b|netzwerk\b|\bforum\b|zentrum\b|akademie\b/i,
  /klinik|krankenhaus|krankenanstalt/i,
  /caritas|diakonie|hilfswerk|rotes\s+kreuz|feuerwehr/i,
  /kirche\b/i,
  /holding\b|verlag\b|agentur\b/i,
  /interessenvertretung|arbeitsgemeinschaft|dachorganisation|berufsvereinigung/i,
  // JS `\b` is ASCII-only: before "Ö" there is no word boundary, so the old
  // `\b(?:ÖGB|…)\b` never matched ÖGB, ÖAMTC, SPÖ or ARBÖ at all — only WKO
  // and NEOS. Letter/digit lookarounds do what the boundary was meant to.
  /(?<![\p{L}\d])(?:ÖGB|WKÖ|WKO|ÖH|ÖAMTC|ARBÖ|SPÖ|ÖVP|FPÖ|NEOS|KPÖ)(?![\p{L}\d])/u,
  /partei\b/i,
  // Added 2026-09-15 from the corpus audit; each one zero hits among the
  // comma-form persons of GP XXVIII.
  /österreichisch/i, // "Österreichische Kinderfreunde", "Österreichischer Werberat" — `österreich\b` above misses the adjective
  /hochschüler/i, // ÖH in words: "Österreichische HochschülerInnenschaft"
  /[a-zäöüß]vereine?\b/i, // "Bund Österreichischer Frauenvereine", "Sportverein" — `\bverein\b` above needs the bare word
  /vertretung\b/i, // Studienvertretung, Bundesvertretung, Erwachsenenvertretung
  /presseclub|\bclub\b/i,
  /\bnationalbank\b|\bbank\b/i, // a surname ending in "-bank" has no boundary before the keyword
  /allianz\b/i,
  /\bliga\b/i, // a surname can end in "-liga"
  /föderation/i,
  /kuratorium|fachstelle|\bsektion\b/i,
  /organisation\b/i,
  /greenpeace|global\s?2000/i,
  /gleichbehandlung/i,
  /\bNGO\b/,
  /personalvertretung|betriebsrat/i,
  /(?:interventions|beratungs|service|ombuds|koordinations|anlauf|geschäfts)stelle/i,
  new RegExp(`^(?:AK|BAK)\\s+(?:${LAENDER})\\b`),
  /^(?:ÖHGB|ÖVI|VCÖ)(?=[\s;,]|$)/,
  // Added 2026-09-23 so the affiliation guard in `classifyByName` costs no
  // visible row: these six naming segments carry no other org signal, and
  // without one the guard would read them as a person before an institution.
  /fonds\b/i, // "Fonds Soziales Wien", and "Klima- und Energiefonds" needs the compound
  /gemeinschaft\b/i, // "AktionsGemeinschaft"; also the `arbeitsgemeinschaft` above
  /^Fa\.\s/, // the Firma abbreviation, case-sensitive like `^BM f.` — "Fa. Softec, www.softec.at"
  /:innen\b/i, // the gender colon never occurs in a name — "Pflichtschullehrer:innen"
  // Added 2026-09-27 from the rows list 142 flags `I` and this module filed
  // as "person" (313 d.B.: 3 of 21). The flag found them; it does not
  // publish them — these patterns do, and each was held against every row
  // of GP XXVIII/XXVII (ME and RV) before it went in.
  /kom{1,2}itee\b/i, // "Parlamentarisches Datenschutzkomitee" — upstream spells it with "mm" too
  /\b(?:energie|e)-control\b/i, // the regulator E-Control: "Energie-Control ; Recht"

  // Added 2026-09-28 from the whole review queue of list 142 (flag `I`, filed
  // as "person": 558 distinct strings over GP XXVIII/XXVII, ME and RV). Each
  // was held against every row of that snapshot, both flags, and every string
  // it newly published was read; none names a person. What is NOT here, and
  // why: bare `rat\b` (the first name Murat, surnames ending in -rat, the
  // surname Rat itself), `\bhub\b` and `wende\b` without a compound (both
  // surnames in this data), `stelle\b` (the first name Estelle),
  // `\bsociety\b` and `\bUC\b` (each would have published the person named in
  // the segment after an org head — "Org; DI <Vorname Nachname>"), `Kanzlei`,
  // `Rechtsanwälte`, `Büro`, `Consulting` (firms named after their owners).
  /(?:datenschutz|fiskal|ernährungs|redaktions|fakultäts)rat(?:es)?\b/i, // the compounds only
  /^Rat\s+(?:der|des|für)\s/, // "Rat für Forschung …", "Rat der Kärntner Slowenen"
  /[a-zäöüß]ausschuss(?:es)?\b/i, // Monitoring-, Zentral-, Dienststellenausschuss — not "Ausschuss der … und Mag. <Name>"
  /prokuratur\b/i, // Finanzprokuratur, Generalprokuratur
  /bildungsdirektion|generaldirektion\b/i,
  /präsidentschaftskanzlei|hochkommissariat/i,
  /^(?:FH|TU|PH|KPH)(?=[\s;,-]|$)/, // "FH Campus Wien", "TU Wien; Senat" — case-sensitive
  /senat(?:e|s)?\b/i, // "TU Graz Senat", "Begutachtungssenat des OLG Linz"
  /universit|universtität/i, // "Danube Private University", "Privatuniverstität" as upstream spells it
  /kollegium|gremium|seminar\b/i,
  /arbeitskreis/i,
  /^(?:ARGE|Arge|IG)\s/, // Arbeits- and Interessengemeinschaft by their short forms — case-sensitive
  /\binternational\b/i,
  /\b(?:association|foundation|council|federation|confederation|alliance|agency|chapter|cent(?:er|re)|network|bureau)\b/i,
  /gmbh\b|\b(?:ltd|limited|plc)\b/i, // "gGmbH", "BetriebsgmbH" have no boundary before GmbH
  /\b(?:Inc|FlexCo|GbR|eG)\b/, // case-sensitive: "eG" is not "EG", "Inc" not "inc"
  /bündnis|bewegung\b|lobby\b|volksbegehren/i,
  /\bunion\b|demokratische?\b|demokratie\b/i,
  /(?:^|\s)Bund\s+(?:der|des)\s/, // "Bund der Steuerzahler" — case-sensitive, and never "Bund, Anna"
  /hilfe\b/i, // Volkshilfe, Suchthilfe, Lebenshilfe, Aids Hilfe, Bewährungshilfe
  /(?:antidiskriminierungs|doku|stabs|fachausbildungs|ombud)stelle\b/i, // extends the -stelle list above
  /museum\b|kultusgemeinde|kinderdorf|kinderschutz|schulamt\b/i,
  /klub\b|gruppe\b|\bgroup\b/i,
  /magazin\b|zeitung\b|rundschau\b|\bjournal\b/i,
  /^ORF\b/,
  /umweltanwalt\b/i, // Landesumweltanwalt — the office, like the Umweltanwaltschaft above
  /landesvolksanwält(?:in)?\b|landesvolksanwalt\b/i, // Tirol's Landesvolksanwältin: the office, as above (23.10.2026)
  /\bUN-|\bUNHCR\b|\bOSCE\b/,
  /einrichtung(?:en)?\b|anstalt\b/i,
  /[a-zäöüß](?:freunde|wende|forum)\b/i, // compounds only: "Naturschutzfreunde", "Verkehrswende", "Aktienforum"
  /vereins\b/i, // the genitive, which `[a-zäöüß]vereine?\b` above misses: "NÖ Landesvereins für …"
]

/**
 * Academic titles (leading and trailing), and „jun.", „sen.", which stand
 * beside a person's name as they do. Case-sensitive so that
 * name parts ("Di Marco", "Ma") are not matched. The degree abbreviations
 * take an optional dot: "Musterfrau BEd., Renate" is how the form is filled
 * in, and a title left half-stripped breaks the comma form that would have
 * protected the name.
 */
const TITLE_RE =
  /(?:^|[\s,]|(?<=\b(?:Doz|Prof|Ing|Mag|Dr)\.))(?:(?:o\.|ao\.|em\.)\s?)?(?:Univ\.-?\s?Prof\.|(?:Univ|Priv)\.-?\s?Doz\.|Doz\.|ADir\.|KommR\.|Dkfm\.|Dipl\.-?\s?Ing\.|Dipl\.-?\s?Kfm\.|Dipl\.-?\s?Päd\.|MMag\.a?|Mag\.a?|DDr\.|Dr\.in|Dr\.|Ing\.|Prof\.|DI(?=[\s,]|$)|LL\.\s?M\.|LL\.\s?B\.|MSc\.?|BSc\.?|MBA\.?|MPA\.?|MAS\.?|MEd\.?|BEd\.?|MA\.?(?=[\s,]|$)|BA\.?(?=[\s,]|$)|PhD\.?|Bakk\.|iur\.|jur\.|phil\.|rer\.\s?nat\.|rer\.\s?soc\.\s?oec\.|med\.|techn\.|h\.c\.|jun\.|sen\.)/g

/** "Lastname, Firstname [middle name]" — nobility particles on the left allowed. */
const PERSON_COMMA_FORM_RE =
  /^\p{Lu}[\p{L}'’.-]*(?:\s+(?:\p{Lu}[\p{L}'’.-]*|van|von|der|de|den|zu|ter|le|la))?\s*,\s*\p{Lu}[\p{L}'’.-]*(?:[\s-]\p{Lu}[\p{L}'’.-]*){0,2}$/u

/** One word of a name, and what may stand before the next one: an initial
 *  (never „St.", which opens a place), „von", „van der". */
const NAME_WORD = "\\p{Lu}[\\p{L}'’-]+"
const NEXT_NAME_WORD = `\\s+(?:(?!St\\.)\\p{Lu}\\p{Ll}?\\.\\s+)?(?:(?:von|van|de|di|du|zu)\\s+(?:(?:der|den|dem)\\s+)?)?${NAME_WORD}`
/** Initials at the front: one letter each, or the three first names begin with
 *  („Ch."). Never any two letters: „Wr. Neustadt", „Nö. Landtag" are places.
 *  And never before an acronym: „V.EFB" is one word. */
const LEADING_INITIALS = '(?:(?:\\p{Lu}|Ch|Ph|Th)\\.\\s?)+(?!\\p{Lu}+(?:\\s|$))'
/** A name that needs no title to be read as one: „Max Mustermann", „M. Mustermann". */
const FULL_NAME = `(?:${NAME_WORD}(?:${NEXT_NAME_WORD}){1,2}|${LEADING_INITIALS}${NAME_WORD}(?:${NEXT_NAME_WORD})?)`

/** 1–3 capitalized name tokens (only relevant when a title was present). */
const SIMPLE_NAME_RE = new RegExp(`^${NAME_WORD}(?:${NEXT_NAME_WORD}){0,2}$`, 'u')

function matchesAny(patterns: RegExp[], s: string): boolean {
  return patterns.some((re) => re.test(s))
}

function stripTitles(s: string): { core: string; hadTitle: boolean } {
  const stripped = s.replace(TITLE_RE, ' ')
  const hadTitle = stripped !== s
  const core = stripped
    .replace(/\s*,\s*(?=,|$)/g, '')
    .replace(/^[\s,]+|[\s,]+$/g, '')
    .replace(/\s{2,}/g, ' ')
  return { core, hadTitle }
}

/** Any organisation signal at all — legal form, strong or weak keyword. */
function carriesOrgSignal(s: string): boolean {
  return matchesAny(LEGAL_FORM_PATTERNS, s) || matchesAny(ORG_PATTERNS, s)
}

/** A bare "Firstname Lastname", with nothing else in the segment. */
const BARE_NAME_RE = new RegExp(`^${FULL_NAME}$`, 'u')
/** An acronym ("WU Wien", "ÖH BOKU"), a split compound ("Mieter-, Siedler …")
 *  or an article ("Die Österreichischen Rechtsanwälte") — none of which
 *  opens a personal name. */
const NOT_A_NAME_RE = /(?:^|\s)\p{Lu}{2,}(?:\s|$)|-\s*$|-\s|^(?:Die|Der|Das|Den|Dem|Des)\s/u
/** A name typed in capitals, whole („MAX MUSTERMANN") or its surname alone
 *  („Max MUSTERMANN", „M. MUSTERMANN"): words too long for an acronym beside
 *  a place („TU Wien", „BOKU Wien"), and none that joins others („OMAS GEGEN
 *  RECHTS"). An organisation of that shape without an organisation word
 *  („PRO VITA") is for `ORG_ALLOWLIST`. */
const MIXED_CASE_WORD = '\\p{Lu}\\p{Ll}+(?:-\\p{Lu}\\p{Ll}+)*'
const CAPITALS_NAME_RE = new RegExp(
  '^(?!(?:.*\\s)?(?:DIE|DER|DAS|UND|FÜR|GEGEN|AND|FOR)\\s)' +
  `(?:[\\p{Lu}'’-]{3,}(?:\\s+[\\p{Lu}'’-]{3,}){1,2}|[\\p{Lu}'’-]{5,}\\s+${MIXED_CASE_WORD}|(?:${MIXED_CASE_WORD}|\\p{Lu}\\.)\\s+[\\p{Lu}'’-]{5,})$`,
  'u',
)
/** Words that join other words and never stand in a name, except behind
 *  „von" („von der"): „für öffentliches" is not a name typed in lower case. */
const JOINING_WORD_RE = /(?:^|(?<!\bvon|\bvan|\bzu)\s)(?:für|der|die|das|des|dem|den|zur|zum|im|am|an|in|und|vom|bei|beim|mit|f\.|u\.|d\.)(?=\s|$)/

/** A text typed without the shift key, with the capitals a name has; any other as it is. */
function withCapitals(text: string): string {
  if (/\p{Lu}/u.test(text)) return text
  return text.replace(/(^|[\s,/-])(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toUpperCase())
}

/**
 * Whether a segment on its own reads as a person: "Lastname, Firstname", or
 * a title with one to three name tokens ("Mustermann Gregor, Dr."). With
 * `bare`, also two or three capitalized mixed-case tokens without any title
 * ("Huber Anna") — used only where the rest of the string supplies the
 * doubt, and never for a single token, an acronym or a hyphen-split word:
 * "Neustart, gemeinnütziger Verein", "WU Wien, Institut für …" and
 * "Österreichischer Mieter-, Siedler und Wohnungseigentümerbund" are
 * organisations, and the corpus comparison of 2026-09-15 is where each of
 * those shapes was caught.
 */
function isPersonShaped(segment: string, bare = false): boolean {
  if (!segment || /\d/.test(segment) || carriesOrgSignal(segment)) return false
  const { core: raw, hadTitle } = stripTitles(segment)
  if (!raw) return false
  // "mustermann, roland" is a person who did not reach for the shift key; the
  // shapes below want capitals, so an all-lowercase segment is given them.
  // Only then: in "Ärzte ohne Grenzen" the lowercase word is the signal
  // that this is not a name. And only where no word joins others: what is
  // left of „Institut für öffentliches Recht" is „für öffentliches".
  const core = JOINING_WORD_RE.test(raw) ? raw : withCapitals(raw)
  if (PERSON_COMMA_FORM_RE.test(core)) return true
  if (hadTitle && SIMPLE_NAME_RE.test(core)) return true
  return bare && ((BARE_NAME_RE.test(core) && !NOT_A_NAME_RE.test(core)) || CAPITALS_NAME_RE.test(core))
}

/**
 * Several persons filing together: "Anna Huber/Max Mayer, Studienvertretung
 * X; …", „<Verein …> - <Vorname Nachname> und <Vorname Nachname>". Every
 * half has to read as a bare name; one organisation among them ("Vier
 * Pfoten/Tierschutz Austria") and the string is not this shape.
 */
const JOINT_SPLIT_RE = /\/|\s(?:und|&|u\.)\s/

function namesJointPersons(text: string): boolean {
  const halves = text.split(JOINT_SPLIT_RE).map((half) => half.trim())
  return halves.length >= 2 && halves.every((half) => isPersonShaped(half, true))
}

/** „Anna und Max Mustermann": read at the start of a string only, because
 *  „Klimaresilienz und One Health" has the same shape further on. */
function leadsWithCouple(text: string): boolean {
  const [first, second, ...more] = text.split(JOINT_SPLIT_RE).map((half) => half.trim())
  return second !== undefined && more.length === 0 && isLoneWord(first!) && isPersonShaped(second, true)
}

/**
 * A person first, an institution after: "Lastname, Firstname; Universität
 * Salzburg", "Mustermann Gregor, Dr.; Rechtsanwalt; … Rechtsanwälte GesbR",
 * "Huber, Anna, Universität Wien", "Huber Anna, Richterin am Landesgericht
 * Wien". The institution's keyword used to decide, and the row was published
 * whole. Here the segment that names the submitter decides instead — before
 * the legal forms, because "Huber, Anna; Raubal GmbH" names the person first.
 *
 * Deliberately narrow about what counts as the naming segment: the text
 * before the first semicolon, or the first two comma parts, or — with a
 * single comma — the left part when the right one carries the org signal.
 * An organisation whose own name is comma-shaped keeps its keyword in that
 * segment ("Land Tirol, Abteilung Verfassungsdienst; …") and is left alone.
 * The price is a brand-style organisation filing as "Name Name; Abteilung",
 * which now stays hidden like every other name the heuristic cannot place.
 */
function leadsWithPersonName(s: string): boolean {
  const semicolon = s.indexOf(';')
  if (semicolon >= 0) return isPersonShaped(s.slice(0, semicolon).trim(), true)
  const parts = s.split(',')
  if (parts.length >= 3) return isPersonShaped(`${parts[0]},${parts[1]}`.trim())
  if (parts.length === 2) {
    const [left, right] = parts as [string, string]
    return carriesOrgSignal(right) && isPersonShaped(left.trim(), true)
  }
  return false
}

/**
 * "<no organisation word at all>; <institution>" — the affiliation shape
 * read off the org signals alone, as the backstop for every head spelling
 * `isPersonShaped` cannot parse. An organisation's own naming segment names
 * the organisation, so it carries the signal itself ("Land Tirol,
 * Abteilung …; Verfassungsdienst"); a brand-style one that does not is what
 * `ORG_ALLOWLIST` is for.
 */
function leadsWithUnsignedSegment(s: string): boolean {
  const semicolon = s.indexOf(';')
  if (semicolon < 0) return false
  const head = s.slice(0, semicolon).trim()
  const tail = s.slice(semicolon + 1).trim()
  if (!head || !tail) return false
  return !carriesOrgSignal(head) && carriesOrgSignal(tail)
}

/**
 * The segments of an organisation's string that go on the page: the head,
 * and after it only segments that are themselves organisational — up to the
 * first that carries a title, reads as a person, or names no organisation.
 *
 * The same rule `allowlistedName` applies to its heads, for the strings the
 * patterns publish. They matched the whole string, and printed it whole:
 * „Verbund AG; Mag. <Vorname Nachname>", „Universität Wien; Institut für
 * Zivilrecht; Univ.-Ass. Mag. <Vorname Nachname>" were on the site (GP XXVI
 * 18 strings, GP XXVII 14, measured 2026-09-28), because both guards above
 * read the HEAD for a person and this shape has the person behind it, where
 * the `I` flag does not veto. A department survives („TU Wien; Senat",
 * „Die Tagespresse Medien FlexCo; FlexCo"); a function does not
 * („Demokratische Alternative; Vorsitzender") — it names no organisation,
 * and it is the segment a name follows.
 *
 * Null where a cut leaves no organisation in the head: in „<Nachname> - Mag.
 * <Vorname>, <…kammer>" and „<Nachname>, vertreten durch <Rechtsanwälte …>"
 * what is left is the surname (25.12.2026).
 */
function printedName(full: string): string | null {
  const marker = personMarkerAt(full)
  // With the word that joined the person cut off: „…, <Vorname Nachname> und" no longer reads as a name.
  const s = marker > 0 ? full.slice(0, marker).replace(/(?:[\s,;:–—+&/-]|\s(?:und|u\.)(?=\s*$))+$/, '') : full
  const segments = s.split(';').map((t) => t.trim())
  const kept = [withoutPersonPart(segments[0]!)]
  const headCut = kept[0] !== segments[0]
  if ((headCut || marker > 0) && !carriesOrgSignal(kept[0]!) && allowlistedName(kept[0]!) === null) return null
  if (!headCut) {
    for (const segment of segments.slice(1)) {
      if (!(carriesOrgSignal(segment) || DEPARTMENT_RE.test(segment)) || namesPerson(segment)) break
      const part = withoutPersonPart(segment)
      if (!part) break
      kept.push(part)
      if (part !== segment) break
    }
  }
  // Nothing cut: the string as it stands, spacing included.
  return s === full && kept.length === segments.length && kept.every((k, i) => k === segments[i]) ? s : kept.join('; ')
}

/**
 * The words a department, office or body of an organisation is named by —
 * evidence for a segment AFTER the head only, never a head of its own:
 * „Rechtsabteilung", „Rektorat", „Verfassungsdienst", „Geschäftsführung".
 * Not „Albrecht", „Ruprecht": no field of law ends that way.
 */
const DEPARTMENT_RE =
  /abteilung|rektorat|dekanat|fakultät|institut|hauptstelle|arbeit\b|dienst\b|geschäftsf(?:ü|ue)hrung|geschäftsfeld|geschäftsstelle|sekretariat|vorstand\b|präsidi|referat\b|bereich\b|sektion\b|direktion\b|leitung\b|legistik|(?<![bp])recht\b|politik\b|angelegenheiten|affairs\b|strategie\b|stellungnahme\b|bibliothek\b|department\b/i

/**
 * What a department is about, beside the words above: „Zentrale Dienste -
 * Rechtsangelegenheiten", „Abteilung 4 - Soziale Sicherheit" are two
 * capitalised words, as a name is, and since a dash ends a part (25.12.2026)
 * they stand alone. Only ever says that a word is no name, never that a
 * segment may be printed: that is `DEPARTMENT_RE`. Words measured in list
 * 142, not endings like „-ung" or „-ischer": Jung, Hartung and Fischer are
 * surnames.
 */
const SUBJECT_RE =
  /dienste$|verwaltung$|koordination$|sicherheit$|(?:umwelt|natur)schutz$|landesstelle$|bildung$|chemie$|theologie$|dogmatik$|geschichte$|patriarchat$|austausch$|^studentische$/i

/** The text without its brackets, which hold where a name is placed and no
 *  part of it: „LandesrätInnen <Vorname Nachname> (Oberösterreich)". One a
 *  semicolon inside it left open counts too. */
function withoutBrackets(text: string): string {
  return text.replace(/\s*\([^()]*(?:\)|$)/g, '')
}

/** The words that are no department's: what may be a name in „Rechtsabteilung <Vorname Nachname>". */
function withoutDepartmentWords(text: string): string {
  return text.split(/\s+/).filter((token) => !DEPARTMENT_RE.test(token) && !SUBJECT_RE.test(token)).join(' ')
}

/** „Frau <Vorname Nachname>", „Familie <Nachname>": no part of the name. */
const FORM_OF_ADDRESS_RE = /^(?:Frau|Fr\.|Herrn?|Hrn?\.|Familie|Fam\.)\s+/i

/**
 * A title anywhere, or what is left once the department words are gone
 * reads as a person: „Abteilung Sozialpolitik" and „Public Affairs" are two
 * capitalised words and no name, „Rechtsabteilung Anna Huber" is a name.
 */
function namesPerson(segment: string): boolean {
  // „MA 62" is the Magistratsabteilung, not the degree.
  if (stripTitles(segment.replace(/\bMA\s?\d+\b/g, '')).hadTitle) return true
  const rest = withoutDepartmentWords(withoutBrackets(segment))
  // „Frau Muster" is two words as a name is; „Frau Ada Maria Muster" is one too many.
  return isPersonShaped(rest, true) || isPersonShaped(rest.replace(FORM_OF_ADDRESS_RE, ''), true) || namesJointPersons(rest) || namesOfficeHolder(rest) || namesPersonBeforeBody(segment)
}

/**
 * A bare name with an organisation right behind it: „<Vorname Nachname>
 * Marktgemeinde Musterdorf", „<Vorname Nachname> aus dem Verein …"
 * (26.12.2026). „Freie Evangelikale Gemeinde Feldkirch" has the same shape,
 * so the openings read in the lists and found to be an organisation's own are
 * data (`ORG_OPENINGS`), and any other is a person until someone has read it.
 * Not where a firm's legal form stands: it keeps its owner's name.
 */
function namesPersonBeforeBody(segment: string): boolean {
  if (matchesAny(FIRM_FORM_PATTERNS, segment)) return false
  const words = spacedWords(withCapitals(segment))
  const bodyAt = words.findIndex((_, i) => i > 1 && opensBody(words.slice(i).join(' ')))
  if (bodyAt < 0) return false
  // Twice: „… der Johannes Kepler Universität" and „Refugee Law Clinic der Universität".
  const outsideTheBody = withoutOrgOpening(words.slice(0, bodyAt).join(' '))
  return withAndWithoutJoiningWords(outsideTheBody).some((text) => {
    const before = withoutOrgOpening(withoutDepartmentWords(text))
    return !OPENS_WITH_ADJECTIVE_RE.test(`${before} `) && (opensWithName(before) || namesJointPersons(before) || leadsWithCouple(before))
  })
}

/**
 * Whether the text is a name, or opens with one of three words and more and
 * ends in the body's own: „<Vorname Vorname Nachname> Technische" of
 * „… Technische Universität Wien". Two words out of three are none:
 * „CONCORDIA Sozialprojekte Gemeinnützige", „Fachschaft Physik der Technischen".
 */
function opensWithName(text: string): boolean {
  const words = text.split(' ')
  const endsInBodyWord = /^\p{Lu}/u.test(words.at(-1)!)
  return isPersonShaped(text, true) ||
    (endsInBodyWord && words.some((_, i) => i > 1 && isPersonShaped(words.slice(0, i + 1).join(' '), true)))
}

/** The words before a body, without those that are its own name's: „Johannes Kepler" of „Johannes Kepler Universität". */
function withoutOrgOpening(before: string): string {
  const words = before.split(' ')
  const own = words.findIndex((_, i) => ORG_OPENINGS.has(words.slice(i).join(' ').toLowerCase()))
  return own < 0 ? before : words.slice(0, own).join(' ')
}

/**
 * The words before a body in both readings. „<Vorname Nachname> aus dem",
 * „<Vorname Nachname> &" are a name once the words that join it to the body
 * are gone; „Obmann ada muster" is one only while they stay. The capitals are
 * those `withCapitals` gives a text typed without any.
 */
function withAndWithoutJoiningWords(text: string): string[] {
  return [text, text.replace(/(?: (?:\p{Ll}[\p{L}.]*|&|Aus|Bei|Beim|An|Am|In|Im|Von|Vom|Zu|Zum|Zur|Für|Pro|Mit|Und|Der|Die|Das|Den|Dem|Des))+$/u, '')]
}

/** The words of a text, with a slash, a bracket, a quotation mark and a dash behind a space read as the space between two. */
function spacedWords(text: string): string[] {
  return text.replace(/[/()[\]|+"„“”»«]/g, ' ').replace(/ [–—-]/g, ' ').trim().split(/ +/)
}

/**
 * An office one person holds, by the word that names the office: „Umweltanwalt",
 * „Landesvolksanwältin", „Ombudsfrau". Some of them are organisation signals
 * here („Landesumweltanwalt Tirol" is the office), so a bare name in the same
 * segment rode on them: „Landesvolksanwältin <Vorname Nachname>" and „<Vorname
 * Nachname> Landesumweltanwalt" were published whole (checked 25.11.2026). The
 * maintainer's decision: the office beside a bare name is a person, whatever
 * order they stand in.
 *
 * The word that names the holder only, never the authority: with
 * „-anwaltschaft" a two-word place reads as a name, and „Staatsanwaltschaft
 * Wiener Neustadt", „Anwaltschaft für Menschen mit Behinderung" went hidden
 * (old against new over list 142, 27.11.2026).
 */
const OFFICE_HOLDER_RE = /anw[aä]lt(?:in|innen)?$|ombuds(?:mann|frau|person)$/i

/** What names the office's place, not its holder: „Tirol", „OÖ", „NÖ", „Vbg." */
const OFFICE_PLACE_RE = new RegExp(
  `^(?:${LAENDER}|Oö\\.?|OÖ|Nö\\.?|NÖ|Stmk\\.?|Vbg\\.?|Vlbg\\.?|Sbg\\.?|Slbg\\.?|Ktn\\.?|Bgld\\.?|Tir\\.?)$`,
)

/**
 * Whether, once the office word, its place, the lowercase words between them
 * („für", „des Landes") and a split compound's first half („Kinder-") are
 * gone, a name is left. Only ever withholds: a segment without an office word
 * is not read here at all.
 */
function namesOfficeHolder(segment: string): boolean {
  const tokens = segment.split(/\s+/)
  const isOffice = (t: string) => OFFICE_HOLDER_RE.test(t.replace(/[.,:]+$/, ''))
  if (!tokens.some(isOffice)) return false
  const rest = tokens
    .filter((t) => !isOffice(t) && !OFFICE_PLACE_RE.test(t) && !/^\p{Ll}/u.test(t) && !/-$/.test(t) && t !== 'Landes')
    .join(' ')
  return isPersonShaped(rest, true)
}

/**
 * Who files ON BEHALF of the organisation: „…; Vorstand, vertreten durch
 * <Vorname Nachname> & <Vorname Nachname>", „i.A. <Nachname>, <Verband>".
 * What follows is a person however it is spelled, so the printed name ends
 * before it — and a string that opens with it is a person's.
 */
const ON_BEHALF_RE = /(?:^|\s*\(|[\s,;])(?:vertreten\s+durch|im\s+Auftrag|i\.\s?A\.|z\.\s?H\.)/i

/**
 * The functions one person holds, as the end of a word: „Pressesprecher",
 * „Vizepräsidentin", „Obmannstellvertreter". One list for the two places a
 * function gives a person away, before the name and behind it. Not
 * „Rechtsanwälte": the plural is what a firm calls itself.
 */
const FUNCTIONS = [
  'landesrat', 'rätin', 'abgeordnete', 'minister', 'staatssekretär', 'bürgermeister', 'obmann', 'obfrau',
  'vorsitzende', 'sprecher', 'leiter', 'präsident', 'geschäftsführer', 'direktor', 'rektor', 'dekan', 'bischof',
  'mitglied', 'stellvertreter', 'richter', 'rechtsanwalt', 'rechtsanwältin',
]
/** Words that name the body as well as its member: „Stadt Beispiel, Gemeinderat". */
const FUNCTIONS_OR_BODIES = ['stadtr[aä]t', 'bundesr[aä]t', 'nationalr[aä]t', 'gemeinder[aä]t', 'landesrät', 'vorstand']
const FUNCTION_ENDING = '(?:in|innen|Innen|en|e|s|r|n)?'
/** „stv.", „geschäftsführende": what may stand before the function. */
const FUNCTION_ATTRIBUTE = '(?:(?:geschäftsführende|stellvertretende|ehemalige)[rn]?|stv\\.|stellv\\.|ehem\\.)'

/** A function in front of a name, with its article and what may stand between. The short forms count here only. */
const LEADING_FUNCTION =
  `(?:[Dd](?:er|ie)\\s+)?(?:${FUNCTION_ATTRIBUTE}\\s+)?` +
  // The first letter in either case, not the flag `i`: the name needs capitals.
  `(?:\\S*?(?:${[...FUNCTIONS, ...FUNCTIONS_OR_BODIES].map((w) => `[${w[0]!.toUpperCase()}${w[0]!}]${w.slice(1)}`).join('|')})${FUNCTION_ENDING}` +
  '|BR|NR|LR|HR|GF|KR|MR|LAbg\\.?|Abg\\.|Bgm\\.|Vbgm\\.|Vzbgm\\.|Vizebgm\\.)\\s+'

/**
 * A function followed by a name: „Die Grünen UmweltlandesrätInnen <Vorname
 * Nachname> (Vorarlberg), …", „…; Obmann <Vorname Nachname>". Also inside a
 * compound, and wherever it stands — in the head, where no comma split
 * reaches it. Only with a name after it, so „Leiterin Konzernrecht" is a
 * function, not a name. Nothing but a name makes
 * „HR" the Hofrat.
 */
const FUNCTION_BEFORE_NAME_RE = new RegExp(
  `(?:^|[\\s,;])${LEADING_FUNCTION}` +
  `(${FULL_NAME}|${NAME_WORD},\\s+${NAME_WORD}(?![\\p{L}.-])|${NAME_WORD}(?=\\s*(?:$|[,;:()])|\\s[-–—]\\s))`,
  'gu',
)

/**
 * A person named NEXT TO an organisation in its own head, joined by „und"
 * or „&" and placed by an affiliation in brackets: „<Verein …> und <Vorname
 * Nachname> (TU Graz)". No title, no function word, no comma or semicolon
 * of its own — no other rule reads that position (measured 30.09.2026: one
 * string over GP XXVI–XXVIII, published whole).
 *
 * The bracket is what makes it decidable, and the rule needs it. Two
 * capitalised words after „und" are, in this data, overwhelmingly an
 * organisation's own words: read without the bracket, the same test cut 70
 * published names over the three periods to catch this one among them —
 * „Bereich Bildung und Gesellschaft", „Klinische Chemie", „Globale
 * Gerechtigkeit" — and hid five. An untitled name there without a bracket
 * stays a shape no rule reads; `scripts/audit/classifier.ts` looks for it
 * with first names.
 */
const JOINT_PERSON_WITH_AFFILIATION_RE =
  /\s+(?:und|&)\s+(\p{Lu}[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]+){1,2})\s*\(([^)]+)\)/gu

function jointPersonAt(s: string): number {
  for (const m of s.matchAll(JOINT_PERSON_WITH_AFFILIATION_RE)) {
    if (isPersonShaped(m[1]!, true) && carriesOrgSignal(m[2]!)) return m.index
  }
  return -1
}

/**
 * A person in brackets behind an organisation: „<Firma> (<Vorname Nachname>)",
 * „<Verein …> (Obmann <Vorname Nachname>)". What stands in a bracket is read
 * as the string around it is, but for an organisation's short name that
 * would pass for one: a capital follows a small letter in it („StV Physik").
 */
function bracketedPersonAt(s: string): number {
  for (const m of s.matchAll(/\s*\(([^()]+)/g)) {
    const inside = m[1]!.trim()
    if (functionBeforeNameAt(inside) >= 0) return m.index
    const { core, hadTitle } = stripTitles(inside)
    if (core && (hadTitle || !/\p{Ll}\p{Lu}/u.test(inside)) && personPartIndex(partsOf(inside)) >= 0) return m.index
  }
  return -1
}

/**
 * Where a function followed by a name begins: „Obmann <Vorname Nachname>",
 * „HR <Nachname>, <Vorname>", „Obfrau <Nachname>". A surname alone counts
 * behind one holder only: „ARGE der SchuldirektorInnen Tirols".
 */
function functionBeforeNameAt(s: string): number {
  // The words after the function must read as a person: „Der Vizepräsident,
  // Landesgericht Innsbruck" names a court, not a judge.
  for (const m of s.matchAll(FUNCTION_BEFORE_NAME_RE)) {
    const name = m[1]!
    if (isPersonShaped(name, true) && !(name.includes(',') && NOT_A_NAME_RE.test(name))) return m.index
    if (isLoneWord(name) && !/en\s+\S+$/.test(m[0])) return m.index
  }
  return -1
}

/** Where the part of the string that names a person begins; -1 when nowhere. */
function personMarkerAt(s: string): number {
  const at = [s.search(ON_BEHALF_RE), jointPersonAt(s), bracketedPersonAt(s), functionBeforeNameAt(s)]
  const found = at.filter((i) => i >= 0)
  return found.length ? Math.min(...found) : -1
}

/**
 * What separates the parts of a segment: a comma, a colon, or a dash with a
 * space on both sides. Periods before XXVI write the dash where later ones
 * write the semicolon: „<Vorname Nachname> - <Verein …>", „<Partei …> -
 * <Nachname Vorname>" were published whole until 25.12.2026, because no rule
 * read a dash as the end of a part.
 */
const PART_SEPARATOR_RE = /,|:(?=\s)|\s[-–—](?=\s)/g

interface Part {
  text: string
  /** Where the part before it ends: the string cut there no longer holds this one. */
  before: number
  separator: string
}

function partsOf(segment: string): Part[] {
  const parts: Part[] = []
  let start = 0
  let before = 0
  let separator = ''
  for (const m of segment.matchAll(PART_SEPARATOR_RE)) {
    // „<Vorname Nachname> (<Kammer …>, Abteilung …)" is one part.
    if (segment.lastIndexOf('(', m.index) > segment.lastIndexOf(')', m.index)) continue
    parts.push({ text: segment.slice(start, m.index).trim(), before, separator })
    before = m.index
    separator = m[0].trim()
    start = m.index + m[0].length
  }
  parts.push({ text: segment.slice(start).trim(), before, separator })
  return parts
}

/**
 * A part that opens with the function one person holds: „Vorsitzender des
 * Senats …", „Ausschussmitglied des …", „ÖH-Vorsitzender". What stands before
 * it is that person, whether or not it reads like a name, unless it is the
 * organisation whose function it is („Universität Graz, stellv. Vorsitzender
 * der Wahlkommission").
 */
const FUNCTION_PART_RE = new RegExp(
  `^(?:(?:der|die|${FUNCTION_ATTRIBUTE})\\s+)*(?:leitung|\\S*(?:${FUNCTIONS.join('|')})${FUNCTION_ENDING})(?=\\s|$)`,
  'i',
)

/** One capitalised word that nothing here knows: a surname, or a place. */
function isLoneWord(text: string): boolean {
  return /^\p{Lu}[\p{L}'’-]*\p{L}$/u.test(text) && !carriesOrgSignal(text) && !DEPARTMENT_RE.test(text) && !OFFICE_PLACE_RE.test(text)
}

/** Whether part `i` names a person: by itself, by the function that follows it or stands in its brackets, or alone behind a colon („<Firma>: <Nachname>"). */
function partNamesPerson(parts: Part[], i: number): boolean {
  const { text, separator } = parts[i]!
  if (namesPerson(text) || isSoleTraderName(text)) return true
  const next = parts[i + 1]?.text
  const functionOf = [next, text.match(/\(([^()]+)\)$/)?.[1]].some((t) => t !== undefined && FUNCTION_PART_RE.test(t))
  if (functionOf) return !carriesOrgSignal(text) && !DEPARTMENT_RE.test(text)
  return next === undefined && separator === ':' && isLoneWord(text)
}

/**
 * „<Nachname>, <Vorname>" as two parts of its own, neither of which reads as
 * a name: „<Nachname>, <Vorname> - <Verein …>", „<Verein …> - <Nachname>,
 * <Vorname>". Only where the segment's start or a dash opens the pair, and
 * behind a dash only where another, a Land („…, Wien") or the segment's end
 * closes it: „Gemeinde A, B, C" lists places.
 */
function isCommaFormPair(parts: Part[], i: number): boolean {
  const [part, next, after] = [parts[i]!, parts[i + 1], parts[i + 2]]
  if (next?.separator !== ',' || part.separator === ',') return false
  if (i > 0 && after?.separator === ',' && !OFFICE_PLACE_RE.test(after.text)) return false
  const [surname, firstName] = [withCapitals(withoutBrackets(part.text)), withCapitals(withoutBrackets(next.text))]
  return (
    !carriesOrgSignal(surname) && isLoneWord(withoutDepartmentWords(surname)) &&
    !DEPARTMENT_RE.test(firstName) && namesPerson(`${surname}, ${firstName}`)
  )
}

/**
 * Whether the part before one that names a person can hold the rest of the
 * name: it names no organisation, no department and no Land, whatever stands
 * in its brackets („<Nachname> (Universität Wien) - Mag. <Vorname>").
 */
function canHoldName({ text }: Part): boolean {
  const bare = withoutBrackets(text)
  return !carriesOrgSignal(bare) && !DEPARTMENT_RE.test(bare) && !OFFICE_PLACE_RE.test(bare)
}

/**
 * The first part that names a person, -1 where none does. A title or a
 * function can stand in a part of its own or with the first name alone:
 * „<Firma>: <Nachname>, <Vorname> DI", „<Firma> - <Nachname>, <Vorname>, DI",
 * „<Universität …>, <Nachname> - Mag. <Vorname>". The rest of the name is
 * then the part before it, and it was printed (25.12.2026).
 */
function personPartIndex(parts: Part[]): number {
  let at = parts.findIndex((_, i) => partNamesPerson(parts, i) || isCommaFormPair(parts, i))
  while (at > 0 && !/\S\s+\S/.test(stripTitles(withoutBrackets(parts[at]!.text)).core) && canHoldName(parts[at - 1]!)) at--
  return at
}

/**
 * „Verein Erneuerbare Energie Bregenzerwald, Max Mustermann": a separator
 * inside a segment is how organisations name themselves („Universität Wien,
 * Institut für …") and how a person is appended. So the cut there is at the
 * first part that carries a title or reads as a person, not at the first
 * without an organisation word. Empty where the segment opens with the
 * person („<Studienvertretung …>; <Vorname Nachname>, ÖH-Vorsitzender, …").
 */
function withoutPersonPart(segment: string): string {
  const parts = partsOf(segment)
  const at = personPartIndex(parts)
  return at < 0 ? segment : segment.slice(0, parts[at]!.before).trim()
}

/**
 * „<Vorname Nachname> e.U.": the eingetragene Unternehmer is a natural person
 * trading under a registered firm name, and the firm name of one is very
 * often the owner's own. The legal form beats every person pattern
 * elsewhere, because no person is called „GmbH" — but this one names the
 * person it belongs to, so what stands before it decides (measured
 * 30.09.2026, one string in GP XXVII): the name it ends in, also where the
 * trade comes first („Tabak Trafik <Vorname Nachname> e.U.", 25.12.2026).
 * „Fa. <Vorname Nachname>" is the same trader without the legal form.
 */
const SOLE_TRADER_RE = /\s*\be\.\s?U\.?(?=\s|$)/
const ENDS_IN_NAME_RE = new RegExp(`(?:^|\\s)(${FULL_NAME})$`, 'u')

function isSoleTraderName(part: string): boolean {
  const firm = part.match(SOLE_TRADER_RE)
  if (!firm) return /^Fa\.\s/.test(part) && isPersonShaped(part.replace(/^Fa\.\s+/, ''), true)
  const owner = part.slice(0, firm.index).trim()
  const name = owner.match(ENDS_IN_NAME_RE)
  if (name) return isPersonShaped(name[1]!, true)
  // In lower case two words are a name, three the trade: „information
  // security consulting e.U.".
  return isPersonShaped(owner, true) && (/\p{Lu}/u.test(owner) || !/\s\S+\s/.test(owner))
}

/**
 * What list 142 column 19 says about the submitter: `I` for an institution,
 * `P` for a person, null when the column is missing or holds anything else.
 *
 * It records how the submitter REGISTERED, not what their name denotes —
 * which is exactly why it sees what a name cannot. Measured 2026-09-16 over
 * 106,626 rows (GP XXVIII/ME, GP XXVII/ME, GP XXVIII RV; present on 100 %
 * of them), it agrees with the name heuristic on 96.8–99.7 %.
 */
type UpstreamSubmitterFlag = 'I' | 'P' | null

/** Anything but the two documented values is "no answer", never a guess. */
export function readUpstreamFlag(value: unknown): UpstreamSubmitterFlag {
  return value === 'I' || value === 'P' ? value : null
}

function organisationOrPerson(name: string | null): SubmitterClassification {
  return name === null ? PERSON : { kind: 'organisation', name }
}

/** Words of an organisation's own name, never a first name: „Technisches Büro für …", „Katholische Aktion". Without „-er": Fischer. */
const OPENS_WITH_ADJECTIVE_RE = /^\p{Lu}[\p{L}-]*(?:isch|lich|[^w]ig|ial|ional)es?\s/u
const LEADING_FUNCTION_RE = new RegExp(`^${LEADING_FUNCTION}`, 'u')
/** „Vorstand Haus Musterheim Verein Beispiel": the first word may name a body, and what follows it no person. */
const OPENS_WITH_COUNCIL_RE = new RegExp(`^\\S*(?:${FUNCTIONS_OR_BODIES.join('|')})\\s`, 'i')

/** The person or persons a text consists of, and what leads them: a function, or a title or form of address. Null where it is anything else. */
function writerIn(text: string): { name: string; led: boolean; inFunction: boolean } | null {
  const { core, hadTitle } = stripTitles(text)
  const behindFunction = core.replace(LEADING_FUNCTION_RE, '')
  const name = behindFunction.replace(FORM_OF_ADDRESS_RE, '')
  const led = hadTitle || name !== core
  const isPerson = isPersonShaped(name, true) || namesJointPersons(name) || leadsWithCouple(name) || (led && isLoneWord(name))
  return isPerson && !OPENS_WITH_ADJECTIVE_RE.test(name) ? { name, led, inFunction: behindFunction !== core } : null
}

const inAnyCase = (words: string[]) => words.flatMap((w) => [w, w[0]!.toUpperCase() + w.slice(1), w.toUpperCase()]).join('|')
/** „<Vorname Nachname> für die Wirtschaftskammer Steiermark": for whom somebody writes. */
const ON_BEHALF_OF = `f\\. ?(?:d\\.)?|i\\. ?V\\.|iV|${inAnyCase(['für', 'fuer', 'namens', 'im Namen', 'in Vertretung', 'als Vertreter', 'als Vertreterin'])}`
/** „<Vorname Nachname> vom Verein …", „… pro Gemeinde Musterdorf": where somebody belongs, or whose side they take. */
const BELONGS_TO = `c/o|p\\. ?A\\.|${inAnyCase(['vom', 'von der', 'von den', 'pro'])}`
const WRITES_FOR_RE = new RegExp(
  `^([^;]+?) (?:(${ON_BEHALF_OF})|${BELONGS_TO}) (?:vo[nm] )?(?:(?:${inAnyCase(['die', 'der', 'das', 'des', 'den', 'dem'])}) )?(.+)$`,
)

/** Bodies known by one word, alone or with their Land. */
const KNOWN_BODY = `WKO|WKÖ|ÖGB|ÖH|AK|ÖAMTC|ARBÖ|SPÖ|ÖVP|FPÖ|KPÖ|NEOS|Caritas|\\p{L}*(?:${CHAMBER}|(?:handels|dentisten)kammer)`
/** The word for a kind of body, as the end of a word. */
const KIND_OF_BODY =
  '\\p{L}*(?:gemeinde|verein|verband|vereinigung|universität|hochschule|institut|gewerkschaft|gesellschaft|genossenschaft|stiftung|ministerium|behörde|gericht|anwaltschaft|partei|feuerwehr)'

/**
 * Whether an organisation's name begins here, behind a person's
 * (`namesPersonBeforeBody`). More kinds than `PLAIN_BODY_RE` prints, because
 * this only withholds. Not „Club", „Bund", „Akademie", „Gruppe": in list 142
 * two capitalised words before them are nearly always the body's own.
 */
const BODY_OPENS_RE = new RegExp(
  `^(?:(?:Stadt|Land|Amt|Bund) \\p{L}|(?:${KNOWN_BODY}|(?!Aktien)${KIND_OF_BODY}|Kammer` +
  '|\\p{L}*(?:initiative|plattform|netzwerk|forum|zentrum|klinik|krankenhaus|gemeinschaft|kommission|beirat' +
  '|(?:gemeinde|stadt|bezirks|landes|bundes|kanzler|finanz)amt|bezirkshauptmannschaft|magistrat|landesregierung|landtag' +
  '|rechnungshof|gerichtshof|gemeindebund|städtebund|gesundheitskasse|krankenkasse|versicherungsanstalt|diözese))(?!\\p{L}))',
  'iu',
)
const opensBody = (text: string) => BODY_OPENS_RE.test(text) || /^Österreichische[nrs]? /.test(text)

/**
 * An organisation's name in its plainest form: the word for a kind of body
 * and one more („Gemeinde Musterdorf"), or a body known by one word, alone
 * or with its Land. What is longer can hold a second person („WKO Steiermark
 * und <Vorname Nachname>") or open with something else („Strafrecht
 * Universität Wien"); any other word behind „Caritas" can be a surname.
 */
const PLAIN_BODY_RE = new RegExp(
  `^(?:(?:${KNOWN_BODY})(?: (?:${LAENDER}))?` +
  `|(?:Österreichische[rs]? )(?:\\p{L}*${CHAMBER}|\\p{L}+(?:bund|verband|verein|vereinigung|gesellschaft))` +
  `|(?:Stadt|Land|${KIND_OF_BODY}) (?:St\\. )?\\p{Lu}[\\p{L}-]+)$`,
  'iu',
)
const isPlainBody = (text: string) => PLAIN_BODY_RE.test(text) && !/(?:^| )\p{Ll}/u.test(text)

/**
 * What a string says that opens with a person and names, with no separator
 * between the two, the organisation they write for: „<Vorname Nachname> für
 * WKO Steiermark", „Bgm. <Vorname Nachname> Gemeinde Musterdorf"
 * (26.12.2026). No rule read that, and both were published whole. Such a row
 * is the organisation's, unlike an affiliation („<Nachname>, <Vorname>;
 * Universität Salzburg"), and its name alone is given back.
 *
 * Empty where the string opens that way and no organisation is certain: the
 * row is a person's then. Null where it does not open that way.
 */
function writtenFor(s: string): string | null {
  const [, before, onBehalf, behind] = s.match(WRITES_FOR_RE) ?? []
  if (before && behind && writerIn(before)) {
    // Behind a comma „für" may belong to a function: „…, Beauftragte für …".
    return onBehalf && !before.includes(',') && isPlainBody(behind) ? behind : ''
  }

  // With no word between the two, a function has to lead: „Ada Muster ÖGB" and
  // „Aktion Beispiel ÖGB" have one shape, which names nobody (`namesPersonBeforeBody`).
  const words = s.split(' ')
  const bodyAt = words.findIndex((_, i) => i > 0 && isPlainBody(words.slice(i).join(' ')))
  const writer = bodyAt > 0 ? writerBefore(words.slice(0, bodyAt).join(' ')) : null
  if (writer?.inFunction && writer.name.split(' ').length <= 2) {
    // One word may be half a name („<Vorname> Landkammer") or the organisation's
    // own („Gemeinderat Musterdorf ÖVP"), and so may a third: „Rektorin
    // <Vorname Nachname> Technische Universität Wien".
    return writer.name.includes(' ') && !OPENS_WITH_COUNCIL_RE.test(s) ? words.slice(bodyAt).join(' ') : ''
  }

  const spaced = spacedWords(s)
  const signalAt = spaced.findIndex((word) => carriesOrgSignal(`${word} `))
  const isLedPerson = signalAt > 0 && withAndWithoutJoiningWords(spaced.slice(0, signalAt).join(' ')).some((text) => {
    const person = writerBefore(text)
    // One word behind a function can be a firm's: „Richter Pharma AG".
    return person?.led && person.name.includes(' ')
  })
  return isLedPerson ? '' : null
}

/** The writer whom these words name; none where a separator ends them, which the rules below read. */
function writerBefore(words: string): ReturnType<typeof writerIn> {
  const text = words.replace(/ (?:(?:von )?de[rsn]|vo[nm])$/, '')
  return /[,;:]| [–—-]$/.test(text) ? null : writerIn(text)
}

/**
 * The name half of the decision: everything that can be read off the string
 * itself. The rule order is GDPR-driven — do not reorder: person patterns
 * win against weak org indicators; only legal forms and strong org signals
 * win against person patterns — and the segment that names the submitter
 * wins against both.
 */
function classifyByName(s: string): SubmitterClassification {
  // The API delivers the "(postal code town)" suffix only for private persons.
  const withoutPlz = s.replace(PLZ_SUFFIX_RE, '').trim()
  if (withoutPlz !== s) return PERSON
  if (!withoutPlz) return PERSON

  // A person who writes for an organisation: its name alone, or a person's row.
  const organisation = writtenFor(withoutPlz)
  if (organisation !== null) return organisation ? classifyByName(organisation) : PERSON

  // A person with an affiliation is a person, whatever the affiliation is.
  if (leadsWithPersonName(withoutPlz)) return PERSON

  // The same shape, decided without reading a name. `leadsWithPersonName`
  // has to RECOGNISE the head as a person, and an adversarial probe of
  // 2026-09-23 showed how cheaply that fails: all caps ("MUSTERMANN ANNA"
  // reads as an acronym), a digit anywhere, a zero-width space inside the
  // comma form, a title the list does not know ("Dr. med. univ."). Each
  // time the affiliation's keyword then published the whole row. What the
  // head does NOT carry is an organisation word, and that is decidable
  // without a name: a naming segment with no org signal, followed by one
  // that has it, is the affiliation shape however the head is spelled.
  // Allowlisted heads never reach this — `classifySubmitter` returns first.
  if (leadsWithUnsignedSegment(withoutPlz)) return PERSON

  // „Univ.-Prof. Dr. <Vorname Nachname>, Universität Wien, …": a title in
  // the first comma part of the head is a person leading the string. The
  // comma form above reads the first TWO parts together, and the second
  // carries the organisation word that clears them (measured 2026-09-28,
  // three strings in GP XXVI/XXVII published that way).
  // With a dash the same: „<Vorname Nachname> - <Verein …>" (25.12.2026).
  const headParts = partsOf(withoutPlz.split(';')[0]!)
  if (personPartIndex(headParts) === 0 || leadsWithCouple(headParts[0]!.text)) return PERSON
  if (personMarkerAt(withoutPlz) === 0) return PERSON

  // Legal forms are unambiguous — no person is called "GmbH".
  if (matchesAny(LEGAL_FORM_PATTERNS, withoutPlz)) {
    return organisationOrPerson(printedName(withoutPlz))
  }

  const { core, hadTitle } = stripTitles(withoutPlz)
  const strongOrg = matchesAny(STRONG_ORG_PATTERNS, withoutPlz)

  if (!strongOrg && core && !/\d/.test(core)) {
    if (PERSON_COMMA_FORM_RE.test(core)) return PERSON
    if (hadTitle && SIMPLE_NAME_RE.test(core)) return PERSON
  }

  if (matchesAny(ORG_PATTERNS, withoutPlz)) {
    return organisationOrPerson(printedName(withoutPlz))
  }

  // Safe default: when in doubt, private person with the name suppressed.
  return PERSON
}

/**
 * Classifies a raw submitter string from the Parliament API, with the
 * upstream flag as a second opinion.
 *
 * The flag may only ever VETO publication, never authorise it. Both
 * directions of disagreement were measured on 2026-09-16
 * (`scripts/audit/classifier.ts`), and they are not symmetric:
 *
 *  - Flag `P`, name reads as an organisation (29 rows across the corpora).
 *    Hand-checked, roughly sixteen of them name a real person the site
 *    publishes today — "Windland Energieerzeugungs GmbH; <Vorname Nachname>",
 *    "i.A. <Nachname>, <Verband>", "<Nachname> (für <AG>), <Vorname>". The
 *    name heuristic cannot reach these: the segment that names the submitter
 *    is org-shaped and the person stands behind it. The flag does not read
 *    the name at all, so it sees them. → the name is suppressed.
 *
 *  - Flag `I`, name reads as a person (176 / 287 / 30 rows). Mostly real
 *    institutions rendered as "Privatperson" (Datenschutzrat, KommAustria,
 *    Amnesty International, Naturhistorisches Museum Wien). Publishing on
 *    the flag alone would put the hard invariant in the hands of an
 *    undocumented upstream column: one silent flip and the site republishes
 *    names. → nothing changes here; `scripts/audit/classifier.ts` lists them
 *    and `ORG_ALLOWLIST` is where a verified one is published, by hand.
 *
 * The allowlist therefore outranks the flag: it is a human statement that
 * this name is an organisation, and it is the escape hatch for the roughly
 * eleven organisations per GP whose staff registered privately
 * ("Bundestheater Holding GmbH, BTH", "Patentanwaltskammer, Österr.").
 * It can outrank it because `allowlistedName` prints the verified head
 * alone — there is no tail left for the flag to veto.
 */
export function classifySubmitter(
  raw: string | null | undefined,
  upstreamFlag: UpstreamSubmitterFlag = null,
): SubmitterClassification {
  // Zero-width characters go before the whitespace collapse: `\s` does not
  // match U+200B, so one of them inside "Nachname, Vorname" breaks the comma
  // form while the string still reads as a name to anyone looking at it.
  // NFC first, for the same reason one level down: list 142 carries decomposed
  // umlauts ("O" + U+0308, 6 rows in GP XXVIII/XXVII), and a combining mark is
  // neither `\p{L}` for the name shapes nor "ö" for the org patterns.
  const s = (raw ?? '')
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(STAR_SEPARATOR_RE, '; ')
    .replace(/[;\s]+$/, '')
  if (!s) return PERSON

  // Orthogonal to the flag: non-public rows carry both values (902 `P` and
  // 13 `I` in GP XXVIII alone), because it says who filed, not what is
  // published. The placeholder string stays the only source of truth here.
  if (NONPUBLIC_RE.test(s)) return NONPUBLIC

  const allowlisted = allowlistedName(s)
  if (allowlisted !== null) {
    return { kind: 'organisation', name: allowlisted }
  }

  const byName = classifyByName(s)
  if (byName.kind === 'organisation' && upstreamFlag === 'P') return PERSON
  return byName
}
