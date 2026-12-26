/**
 * Identity of an Anliegen (`AnliegenRoot`) — the path, Parliament's address,
 * the citation and the cache key, in one place, as `procedureRoot.ts` holds
 * them for a draft.
 *
 * The German copy of the kinds lives here and nowhere in a page, so a second
 * language replaces this module's strings and not a template.
 *
 * Pure module: no Nuxt auto-imports, so both runtimes and vitest read it.
 */
import type { AnliegenCourse, AnliegenItemType, AnliegenKind, AnliegenRoot, AnliegenState } from '../types'
import { GP_RE, gpOfDay, gpWindow, intToRoman, parseInr, romanToInt } from './gp'
import { bundPagePath } from './pagePaths'
import { statementFormUrl, type StatementFormKind } from './statementForm'

/**
 * The section's name, wherever a page names the SECTION (list heading,
 * homepage block, footer, /wege, statistics, refusals, meta) —
 * one place to change it. „Anliegen an den Nationalrat" until 15.11.2026: with
 * the Petitionen an den Bundesrat in it, that name was false. „Anliegen an
 * das Parlament" until 11.12.2026, when the Bund's pair became „Entwürfe des
 * Bundes" and „Anliegen an den Bund", as the EU's „Anliegen an die EU".
 * Sentences about the Nationalrat itself keep saying „Nationalrat". Under
 * the level's own heading the section is „Anliegen" (`LEVEL_SECTION_NAME_DE`).
 */
export const ANLIEGEN_SECTION_DE = 'Anliegen an den Bund'

/** Every kind; the order of the list's tabs. */
export const ANLIEGEN_KINDS: readonly AnliegenKind[] = ['petition', 'buergerinitiative', 'volksbegehren', 'petition-bundesrat']

/** The kinds of the Nationalrat, read per Gesetzgebungsperiode. */
export const ANLIEGEN_NR_KINDS: readonly AnliegenKind[] = ['petition', 'buergerinitiative', 'volksbegehren']

/**
 * The segment that stands for a period where an item has none: the
 * Bundesrat has no Gesetzgebungsperioden, and Parliament files a Petition an
 * den Bundesrat under „BR" (`/gegenstand/BR/PET-BR/56`). Our API keeps it
 * (`anliegenApiBase`); our page's address does without (`anliegenPath`).
 */
export const BUNDESRAT_SEGMENT = 'BR'

/** Whether the kind belongs to the Bundesrat, which has no periods. */
export function anliegenIsBundesrat(kind: AnliegenKind): boolean {
  return kind === 'petition-bundesrat'
}

/**
 * Whether an item of the kind can be assigned again in the next period
 * (§ 21 Abs. 1a GOG-NR): a Bürgerinitiative or a Volksbegehren. A Petition
 * is never carried, and the Bundesrat has no periods (its own „carried
 * over" is the list's, `bundesratCarriedOver`).
 */
export function anliegenCanBeCarried(kind: AnliegenKind): boolean {
  return kind === 'buergerinitiative' || kind === 'volksbegehren'
}

/**
 * Whether an item arrived within a period's days (`gpWindow`, both ends
 * inclusive) — where a Petition an den Bundesrat, which has no period,
 * stands under „Alle" of a period's list. The page filters its rows by it
 * (`bundesratRowsInPeriod`) and the server reads those records first
 * (`getAnliegenRows`). No date, or a period the calendar does not reach: not
 * within.
 */
export function anliegenArrivedInGp(arrivedAt: string | null, gp: string): boolean {
  const w = gpWindow(gp)
  return w !== null && arrivedAt !== null && arrivedAt >= w.from && (w.to === null || arrivedAt <= w.to)
}

/**
 * The first period from which a Volksbegehren's page is true. Step 0
 * (15.11.2026, all 85 rows): 15 carry a single „Einlangen" stage (GP X to
 * XVIII) and 6 a committee report with no plenary step found (GP XX, XXI);
 * from GP XXII on the record carries the course. Before it, the address
 * answers with Parliament's link (and `NotFollowedData.anliegenFrom`).
 * Here since 12.12.2026 (server/utils/parliament/anliegen.ts until then).
 */
export const VOLKSBEGEHREN_FIRST_GP = 'XXII'

/**
 * The oldest period the list offers. The reader is measured on GP XX to
 * XXVIII (`pnpm corpus:anliegen -- --gp …`): XXII–XXVIII on 15.11.2026
 * (1,100 Petitionen and Bürgerinitiativen, one stage unread in XXII and one
 * in XXV, 20 items of XXII–XXIV read by hand against the record), XX and
 * XXI on 12.12.2026 (85 and 132 items; one stage unread in XX, a Zuweisung
 * to a third committee no other stage explains, 4/PET XX). An older
 * period's list would say states nobody checked. A page of an older item
 * still answers (its address is Parliament's).
 *
 * Not XIX: its 29 records carry no status, their committee sittings lack
 * the sitting's number („auf Tagesordnung in der " and nothing after it),
 * and they stop after the committee, while in XX–XXII every one of the 20
 * items with an „Abstandnahme von der weiteren Verhandlung" goes on to the
 * Sammelbericht and the plenary's „Antrag, den Ausschussbericht zur
 * Kenntnis zu nehmen". XIX's records end early; a list of it would call
 * items open or ended without a step that the record does not hold.
 * XVIII and XVII hold no Petition or Bürgerinitiative in list 101 at all.
 *
 * Since 12.12.2026 it is older than `VOLKSBEGEHREN_FIRST_GP` (above,
 * XXII): that one is where a
 * Volksbegehren's record starts to carry its course, this one where the
 * reader was checked over the Petitionen and Bürgerinitiativen. Two
 * constants, each set by its own measurement.
 */
export const ANLIEGEN_FIRST_LIST_GP = 'XX'

/**
 * A 0 from before Parliament recorded a count is no count (maintainer).
 * The first period in which it records each count of an Anliegen
 * (measured 12.12.2026 over the list's records): no Petition or
 * Bürgerinitiative before GP XXIV has an electronic Unterstützung (0 of
 * 407 in XX–XXIII; the first is dated 26.02.2010, in XXIV), and none
 * before XXII a Stellungnahme (the first is dated 11.06.2003, in XXII).
 * The Petitionen an den Bundesrat read alike by the period they arrived
 * in: the eight before XXIV all hold 0 Unterstützungen, the first above 0
 * arrived on 17.06.2009 (26/PET-BR). Before these periods a 0 in the
 * record says that nothing was recorded, not that nobody supported or
 * wrote, so the page shows no number there (`anliegenCountState`). A count
 * above 0 always stands. Where Parliament began to record within the
 * period, an item older than that first record still shows its 0.
 */
export const ANLIEGEN_COUNT_FIRST_GP = { support: 'XXIV', statements: 'XXII' } as const

export type AnliegenCountKey = keyof typeof ANLIEGEN_COUNT_FIRST_GP

/**
 * A count of an Anliegen as the page may show it: a number, not read
 * (null), not recorded (a 0 before `ANLIEGEN_COUNT_FIRST_GP`), or not
 * possible (a Volksbegehren's 0 Stellungnahmen before 01.08.2021,
 * `predatesFiling`). A Volksbegehren keeps its counts otherwise.
 */
export type AnliegenCountState = { kind: 'count'; count: number } | { kind: 'unavailable' } | { kind: 'unrecorded' } | { kind: 'impossible' }

export function anliegenCountState(
  which: AnliegenCountKey,
  item: { root: Pick<AnliegenRoot, 'kind' | 'gp'>; arrivedAt: string | null; predatesFiling?: boolean },
  n: number | null,
): AnliegenCountState {
  if (n === null) return { kind: 'unavailable' }
  // A Volksbegehren's 0 where no Stellungnahme was possible yet (`AnliegenRow.predatesFiling`); a count above 0 stands.
  if (which === 'statements' && n === 0 && item.predatesFiling) return { kind: 'impossible' }
  if (n > 0 || item.root.kind === 'volksbegehren') return { kind: 'count', count: n }
  // A Petition an den Bundesrat has no period of its own („BR"): the one it arrived in.
  const gp = anliegenIsBundesrat(item.root.kind) ? (item.arrivedAt ? gpOfDay(item.arrivedAt) : null) : item.root.gp
  const period = gp ? romanToInt(gp) : null
  const first = romanToInt(ANLIEGEN_COUNT_FIRST_GP[which])
  return period !== null && first !== null && period < first ? { kind: 'unrecorded' } : { kind: 'count', count: n }
}

/** The periods the list offers, newest first: the running one down to `ANLIEGEN_FIRST_LIST_GP`. */
export function anliegenListGps(currentGp: string): string[] {
  const first = romanToInt(ANLIEGEN_FIRST_LIST_GP)
  const current = romanToInt(currentGp)
  if (first === null || current === null || current < first) return [ANLIEGEN_FIRST_LIST_GP]
  const out: string[] = []
  for (let n = current; n >= first; n--) out.push(intToRoman(n))
  return out
}

/** `?gp=` → a period the list offers, or '' (the running one) for anything else. */
export function anliegenListGpOf(raw: unknown, currentGp: string | null): string {
  const v = Array.isArray(raw) ? raw[0] : raw
  if (typeof v !== 'string' || !GP_RE.test(v)) return ''
  if (!currentGp) return romanToInt(v)! >= romanToInt(ANLIEGEN_FIRST_LIST_GP)! ? v : ''
  return anliegenListGps(currentGp).includes(v) ? v : ''
}

const ITEM_TYPE: Readonly<Record<AnliegenKind, AnliegenItemType>> = {
  petition: 'PET',
  buergerinitiative: 'BI',
  volksbegehren: 'I',
  'petition-bundesrat': 'PET-BR',
}

/** Singular and plural, as Parliament names them. */
export const ANLIEGEN_KIND_LABEL: Readonly<Record<AnliegenKind, { one: string; many: string }>> = {
  petition: { one: 'Petition', many: 'Petitionen' },
  buergerinitiative: { one: 'Bürgerinitiative', many: 'Bürgerinitiativen' },
  volksbegehren: { one: 'Volksbegehren', many: 'Volksbegehren' },
  'petition-bundesrat': { one: 'Petition an den Bundesrat', many: 'Petitionen an den Bundesrat' },
}

/** `petition` → `PET`, `volksbegehren` → `I`. */
export function anliegenItemType(kind: AnliegenKind): AnliegenItemType {
  return ITEM_TYPE[kind]
}

/** An API path segment's kind — the segment is the kind's own name; null for anything else. */
export function anliegenKindOfSegment(segment: string): AnliegenKind | null {
  return (ANLIEGEN_KINDS as readonly string[]).includes(segment) ? (segment as AnliegenKind) : null
}

/**
 * The kind of one of Parliament's items, from its type and document type;
 * null for everything that is no Anliegen. `I` alone says nothing — a
 * Regierungsvorlage is an `I` too — so a Volksbegehren needs its `DOKTYP`.
 */
export function anliegenKindOf(ityp: string | null | undefined, doktyp: string | null | undefined): AnliegenKind | null {
  if (ityp === 'PET') return 'petition'
  if (ityp === 'BI') return 'buergerinitiative'
  if (ityp === 'I' && doktyp === 'VOLKBG') return 'volksbegehren'
  if (ityp === 'PET-BR') return 'petition-bundesrat'
  return null
}

/**
 * The root an API path's three segments name, or null where one of them is none.
 * A Petition an den Bundesrat stands under „BR" and nothing else; every
 * other kind under a period.
 */
export function anliegenRootOf(gp: string, segment: string, nr: string): AnliegenRoot | null {
  const kind = anliegenKindOfSegment(segment)
  const inr = parseInr(nr)
  if (!kind || inr === null) return null
  if (anliegenIsBundesrat(kind) ? gp !== BUNDESRAT_SEGMENT : !GP_RE.test(gp)) return null
  return { gp, kind, inr }
}

/**
 * Our page of an Anliegen — `/bund/buergerinitiativen/XXVIII/5`, and
 * `/bund/bundesratspetitionen/56` without a period: the kind names the
 * Bundesrat already, and „BR" is the only value the segment could take.
 */
export function anliegenPath(root: AnliegenRoot): string {
  return anliegenIsBundesrat(root.kind) ? bundPagePath(root.kind, root.inr) : bundPagePath(root.kind, root.gp, root.inr)
}

/** Its API base: `/api/anliegen/XXVIII/buergerinitiative/5`, the kind in the singular. */
export function anliegenApiBase(root: AnliegenRoot): string {
  return `/api/anliegen/${root.gp}/${root.kind}/${root.inr}`
}

/** The item's own page at Parliament. */
export function anliegenParliamentUrl(root: AnliegenRoot): string {
  return `https://www.parlament.gv.at/gegenstand/${root.gp}/${ITEM_TYPE[root.kind]}/${root.inr}`
}

/**
 * Parliament's own form for an electronic Unterstützung of the item — the
 * shape of its `appformlink` (stage 103). Only ever offered while the item's
 * own `approvalstate` says open (`participationOf`).
 */
export function anliegenSupportFormUrl(root: AnliegenRoot): string {
  return `${anliegenParliamentUrl(root)}?selectedStage=103&appForm=1#appForm`
}

/**
 * Parliament's own form for a Stellungnahme to the item, opened — the
 * Privatperson's is the shape of its `formlink` (stage 101), the
 * Organisation's the same with `orgForm` (`statementFormUrl`). Only ever
 * offered while the item's own `statementsstate` says open.
 */
export function anliegenStatementFormUrl(root: AnliegenRoot, kind: StatementFormKind = 'person'): string {
  return statementFormUrl(anliegenParliamentUrl(root), kind)
}

/**
 * „21/PET", „5/BI"; a Volksbegehren is a Beilage and cited „98 d.B.". A
 * Petition an den Bundesrat is cited by Parliament with its year,
 * „56/PET-BR/2024" (its record's `zitation`, list 101's „Nummer"), which the
 * root does not hold: where neither is at hand, „56/PET-BR".
 */
export function anliegenCitation(root: AnliegenRoot): string {
  return root.kind === 'volksbegehren' ? `${root.inr} d.B.` : `${root.inr}/${ITEM_TYPE[root.kind]}`
}

/** Parliament's citation of a Petition an den Bundesrat as list and record spell it — „56/PET-BR/2024", „15/PET-BR/97". */
export const BUNDESRAT_PETITION_CITATION_RE = /^\d{1,4}\/PET-BR\/\d{2,4}$/

/**
 * The cache key. It carries Parliament's type, like a draft root's
 * (`rootKey`): `XXVIII-BI-5` meets no key of a Vorlage, and a Volksbegehren
 * shares the Beilagen's number space, where no Vorlage has its number.
 */
export function anliegenKey(root: AnliegenRoot): string {
  return `${root.gp}-${ITEM_TYPE[root.kind]}-${root.inr}`
}

const KIND_OF_TYPE: Readonly<Record<AnliegenItemType, AnliegenKind>> = {
  PET: 'petition',
  BI: 'buergerinitiative',
  I: 'volksbegehren',
  'PET-BR': 'petition-bundesrat',
}

/** „/gegenstand/XXVII/BI/53", „/gegenstand/BR/PET-BR/56", also on Parliament's absolute address. */
const ITEM_PATH_RE = /^(?:https?:\/\/(?:www\.)?parlament\.gv\.at)?\/gegenstand\/([IVXLC]+|BR)\/(PET-BR|PET|BI|I)\/(\d+)(?:[/?#]|$)/
/** „5/BI/XXVI. GP" and „2 d.B./XXVIII. GP", as the carry-over line cites the successor. */
const PERIOD_CITATION_RE = /^(\d+)\s*(?:\/\s*(PET|BI)|(d\.B\.))\s*\/\s*([IVXLC]+)\.\s*GP$/

/**
 * The root an address or a period citation of Parliament's names — or null.
 *
 * Read where one Anliegen names another of another period: the predecessor
 * in `reference[]` („Neuverteilung gem. § 21 Abs. 1a GOG-NR", url
 * „/gegenstand/XXVII/BI/53") and the successor in the carry-over line
 * („Verhandlungsgegenstand der nächstfolgenden GP … (5/BI/XXVI. GP)", „(2
 * d.B./XXVIII. GP)"). An `I` reads as a Volksbegehren: neither path nor
 * citation can tell it from another Beilage, so only the record of a
 * Volksbegehren may pass one here — which is where those lines stand.
 */
export function anliegenRootOfHref(href: string | null | undefined): AnliegenRoot | null {
  const text = (href ?? '').trim()
  const path = ITEM_PATH_RE.exec(text)
  const cited = path ? null : PERIOD_CITATION_RE.exec(text)
  const gp = path?.[1] ?? cited?.[4]
  const type = (path?.[2] ?? cited?.[2] ?? (cited?.[3] ? 'I' : undefined)) as AnliegenItemType | undefined
  const inr = parseInr(path?.[3] ?? cited?.[1] ?? '')
  if (!gp || !type || inr === null) return null
  const kind = KIND_OF_TYPE[type]
  // „BR" only with „PET-BR", and „PET-BR" only under „BR".
  if (anliegenIsBundesrat(kind) ? gp !== BUNDESRAT_SEGMENT : !GP_RE.test(gp)) return null
  return { gp, kind, inr }
}

/**
 * Where an item stands, in the order of the evidence: carried into the next
 * period; forwarded to a subject committee (with its report, where one
 * stands — what the plenary did with it is not read); taken note of in the
 * committee; to be passed to the Volksanwaltschaft (agreed by the plenary,
 * or the committee's motion alone); the committee's Abstandnahme where no
 * plenary step follows it; a Volksbegehren taken note of by the Nationalrat; the plenary
 * took note of a report with no disposal read; open in a period that has
 * ended (`periodEnded`, never without it); otherwise in deliberation.
 *
 * `end` „plenum" does not mean finished for a forwarded item — the plenary
 * took note of the Sammelbericht that reports the forwarding, and the item
 * lives on in the subject committee (1/BI XXVIII) — so the subject committee
 * is read before the plenary.
 */
export function anliegenStateOf(
  root: AnliegenRoot,
  course: Pick<AnliegenCourse, 'carriedTo' | 'subjectCommittee' | 'disposal' | 'plenary' | 'end' | 'transmission' | 'withdrawnAt'>,
  periodEnded: boolean | null | undefined,
): AnliegenState {
  // A Petition an den Bundesrat: passed to the administration, its report
  // taken note of by the Bundesrat, or withdrawn by § 16 Abs. 5 GO-BR —
  // otherwise in deliberation. No period can end it.
  if (anliegenIsBundesrat(root.kind)) {
    if (course.withdrawnAt) return { kind: 'zurueckgezogen', date: course.withdrawnAt }
    if (course.transmission) return { kind: 'uebermittelt', to: course.transmission.to, date: course.transmission.date }
    if (course.plenary) return { kind: 'bundesrat-bericht-zur-kenntnis', date: course.plenary.date }
    return { kind: 'in-behandlung' }
  }
  if (course.carriedTo) return { kind: 'uebernommen', successor: { gp: course.carriedTo.gp, kind: root.kind, inr: course.carriedTo.inr } }
  const sc = course.subjectCommittee
  if (sc) {
    if (sc.report) return { kind: 'weitergeleitet-bericht', committee: sc.name, report: sc.report.citation }
    return { kind: 'weitergeleitet', committee: sc.name, date: course.disposal?.date ?? null }
  }
  const disposal = course.disposal
  if (disposal) {
    switch (disposal.kind) {
      case 'kenntnisnahme':
        return { kind: 'kenntnisnahme-ausschuss', date: disposal.date }
      case 'volksanwaltschaft': {
        // Agreed only where the plenary's step is the vote on the Übermittlung.
        const agreed = course.plenary?.kind === 'uebermittlung-zugestimmt'
        return { kind: 'volksanwaltschaft', date: agreed ? course.plenary!.date : disposal.date, agreed }
      }
      case 'zuweisung':
        // Without a subject committee (never so far): the plenary's step below, else open.
        break
      case 'abstandnahme':
        // The plenary's step on the Sammelbericht decides (every record of
        // GP XX–XXII has one); without it, the committee's decision alone.
        if (!course.plenary) return { kind: 'abstandnahme', date: disposal.date }
        break
    }
  }
  if (course.plenary) {
    return root.kind === 'volksbegehren' && course.plenary.kind === 'kenntnisnahme'
      ? { kind: 'volksbegehren-kenntnisnahme', date: course.plenary.date }
      : { kind: 'bericht-zur-kenntnis', date: course.plenary.date }
  }
  if (course.end === 'offen' && periodEnded) return { kind: 'ohne-erledigung-periode-beendet' }
  return { kind: 'in-behandlung' }
}
