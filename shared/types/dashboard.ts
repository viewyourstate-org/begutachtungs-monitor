import type { CommitteeConsultation } from './statements'
import type { BundesratMotionVariant } from './procedure'
import type { DraftStation, DraftSummary } from './drafts'
import type { LandConsultation, LandSourceState } from './laender'

export interface DashboardPayload {
  /** The Gesetzgebungsperiode that is RUNNING — what `open` is a list of. */
  gp: string
  /** Drafts whose Frist is still running, soonest deadline first */
  open: DraftSummary[]
  /**
   * Whether the station map, which carries the topics, was at hand for this
   * answer (03.12.2026): false means no row carries `topics`, and the
   * homepage leaves its rows unfiltered under a topic and says so.
   */
  topicsAvailable: boolean
  ranked: RankedByStatements
}

/**
 * „Wo am meisten mitgeredet wurde", and the period it speaks about.
 *
 * The period is carried rather than assumed to be `DashboardPayload.gp`,
 * because during a Periodenwechsel it is not: a period too young to
 * be ranked hands the section to the one before it, and the page has to name
 * which one it is showing. The three fields travel together for the same
 * reason — rows, their period and the size of the set behind the section's
 * link are one statement, and `gp` plus a loose `topByStatements` plus a
 * `stats.consultationsTotalGp` (what stood here until 25.09.2026) let two of
 * the three come from different periods without anything breaking loudly.
 */
export interface RankedByStatements {
  gp: string
  /** Top 5 of that period by statement count, descending */
  items: DraftSummary[]
  /** Ministerialentwürfe of that period — the set behind the „Alle …" link */
  total: number
}

/** One recently closed draft with its resolved chain state.
 *  Extends the summary so the SAME row component (`EntryItem`) renders both
 *  the open list and the outcome section — one anatomy, one hover, no
 *  sibling component drift. */
export interface ClosedOutcome extends DraftSummary {
  /** e.g. "474 d.B." — null while no Regierungsvorlage exists */
  rvCitation: string | null
  /** e.g. "Bundesgesetzblatt I Nr. 37/2026" — null while not enacted */
  bgblNumber: string | null
  /**
   * The Vorlage's Einlangen and the Kundmachung's issue date, ISO — the
   * dates of the two stations, so the homepage's enacted rows can carry the
   * „Neu" mark (`entryView.ts`). Optional: the ranked outcomes do not read
   * them, and absent there means not read, never „did not happen".
   */
  rvDate?: string | null
  bgblDate?: string | null
  /**
   * The Vorlage of another draft that names this one (`NamedInRv`), e.g.
   * „298 d.B." — only on a row without a Vorlage of its own; absent where
   * the period's index was not ready (the row then says what it said before).
   */
  namedInRvCitation?: string
}

/**
 * Payload of /api/dashboard/outcomes — what became of the drafts the volume
 * ranking shows (`DashboardPayload.ranked`).
 */
export interface DashboardOutcomes {
  /**
   * CLOSED ROWS ONLY, and a row whose Gegenstand could not be read is left
   * out rather than reported as "bisher keine Regierungsvorlage": an
   * unresolved outcome and a missing Regierungsvorlage are different
   * claims, and only one of them is ours to make. The rows themselves come
   * from `/api/dashboard`, so the section renders with or without this —
   * without it, simply uncharted.
   */
  rankedOutcomes: ClosedOutcome[]
}

/**
 * Payload of /api/dashboard/enacted — "Zuletzt Gesetz geworden".
 *
 * The rows are Ministerialentwürfe again, not Vorlagen: the monitor's object
 * is the Begutachtung, and the row that renders them is the one every other
 * section uses. `bgblNumber` is non-null throughout by construction — a row
 * without a Kundmachung is not in this list.
 */
export interface DashboardEnacted {
  /**
   * The period whose Regierungsvorlagen were scanned — the running one, or,
   * while it has promulgated nothing, the one before it.
   *
   * NOT the period of the rows: a Vorlage may carry a Ministerialentwurf
   * from the period before it, and regularly does around a Wechsel. This is
   * what the section's subline may claim, and nothing more.
   */
  gp: string
  /** Newest promulgation first; empty is a normal state, not an error. */
  items: ClosedOutcome[]
}

/**
 * One Regierungsvorlage that is taking Stellungnahmen right now — the second
 * window for input, which closes with the end of the parliamentary procedure
 * (the Bundesrat's Beschluss) and has no published Frist.
 */
export interface OpenVorlage {
  /**
   * What the item is (14.11.2026): a Regierungsvorlage, or a committee's own
   * motion (`BUA`), which takes Stellungnahmen the same way (§ 23b Abs. 1
   * GOG-NR). Its row names it and links its own page. A motion of the
   * Bundesrat (`GABR`, `GABR13`) the same, where its own flag is open.
   */
  kind: 'regierungsvorlage' | 'ausschussantrag' | 'bundesratsantrag'
  /** Who moved a motion of the Bundesrat (`bundesratVariantOf`), for the
   *  row's word; absent on the other kinds. No member is named. */
  variant?: BundesratMotionVariant | null
  /**
   * Who moved a committee's motion: the committee its record names, in the
   * nominative („Verfassungsausschuss", `committeeOfDescription`,
   * 17.12.2026), null where the record does not say which; absent on the
   * other kinds. Parliament records no Klub for a committee's motion, and
   * none is ever named for it.
   */
  committee?: string | null
  /** e.g. "594 d.B." */
  citation: string
  title: string
  /** Einlangen im Nationalrat, ISO; '' when upstream has no sortable date. */
  date: string
  /** The Vorlage's page, where the form is. */
  parliamentUrl: string
  /** Stellungnahmen filed on the Vorlage so far; null when the count failed. */
  statementCount: number | null
  /** Parliament's topics (list 101's `THEMEN`, 15.12.2026): absent unknown, `[]` not tagged yet. */
  topics?: string[]
  /**
   * Where the item stands, by the rule a draft's chain is placed with
   * (`stationFor` on list 101's status, 16.11.2026): `rv` while the
   * Nationalrat has it, `parlament` once it is decided, at the Bundesrat or
   * sent back to committee — the window runs on through that phase. Until
   * then the list filed every open item under „Regierungsvorlage", so
   * 365 d.B. (XXVIII), sent back to committee, stood under one tab in the
   * list and at „Parlament" on its own page. A row without it stands at
   * `rv`, as every row did before; read it through `openVorlageStationOf`,
   * which files a motion (`ausschussantrag`, `bundesratsantrag`) at
   * `parlament` whatever this field says (16.11.2026): the field is the
   * status reading, the tab follows the kind's path as `/wege` draws it.
   */
  station?: DraftStation
  /**
   * The Begutachtung this Vorlage came out of — three states, because two are
   * not enough (`docs/research/begutachtung-uebersprungen.md`).
   *
   * Until 18.09.2026 this was `draft: … | null`, and `null` had to mean two
   * things at once: „we have no page for it" and „there was no Begutachtung".
   * The second was shown, only the first was evidenced — `preconst` is not a
   * universal field, and on GP XXVIII it is missing entirely for 32 of 117
   * Vorlagen (`server/utils/parliament/precedingDraft.ts`).
   *
   *  - `draft` — the Vorlage names its own Ministerialentwurf. The only state
   *    in which a row points at a page of ours.
   *  - `none` — no pointer, AND the cross-check against list 81 finds no
   *    draft that could have preceded it. Only here does the row say „ohne
   *    Begutachtung".
   *  - `unknown` — no pointer, but a plausible draft. The row then says
   *    nothing: a title similarity carries no claim about a Regierungsvorhaben
   *    in either direction.
   *
   * `none` and `unknown` both link outwards; the distinction is only about
   * what is claimed.
   */
  consultation:
    | { kind: 'draft'; gp: string; inr: number }
    | { kind: 'none' }
    | { kind: 'unknown' }
    /** No draft, but the Nationalrat's committee invited written
     *  Stellungnahmen on it (Ausschussbegutachtung, 10.11.2026): the row says
     *  „Ausschussbegutachtung", never „ohne Begutachtung". */
    | { kind: 'committee' }
}

export interface DashboardSecondRound {
  /**
   * The period these Vorlagen are from — always the current one, and stated
   * rather than assumed: `/entwuerfe` shows this section under a period
   * filter, and a list narrowed to an earlier GP must not carry rows from
   * this one. Inferring "current" from the newest period in the draft lists
   * would be a second, silently different answer to the same question.
   */
  gp: string
  /** Filing open, most recent first. Empty is a normal state, not an error. */
  items: OpenVorlage[]
  /**
   * Vorlagen in the procedure whose record could not be read just now
   * (05.12.2026): whether their form is open is unknown, so they are in
   * neither `items` nor the claim that none is open. Counted, never named —
   * the door and the list's count line say how many.
   */
  unread: number
}

/**
 * A federal law that reached the Bundesgesetzblatt without a Begutachtung —
 * a row behind the chip „Ohne Entwurf" on `/entwuerfe`. Its own type, not an `OpenVorlage`: the
 * window for Stellungnahmen is over, the carrying item may be an Antrag, and
 * nothing here is counted (`server/utils/ris/skippedLaws.ts`).
 */
export interface LawWithoutBegutachtung {
  /** „BGBl. I Nr. 14/2026", as RIS spells it. */
  bgblNumber: string
  /** The Kundmachung's issue date (Ausgabedatum), ISO. */
  bgblDate: string
  /** The item the law came to the Nationalrat as — the page the row links. */
  item: {
    /** A Regierungsvorlage, an Initiativantrag, a committee's own motion
     *  (`BUA`, „Ausschussantrag", since 14.11.2026) or a motion of the
     *  Bundesrat (`GABR`/`GABR13`, since 14.11.2026). */
    kind: 'rv' | 'antrag' | 'ausschussantrag' | 'bundesratsantrag'
    /** Who moved a motion of the Bundesrat (`VorlageDetail.variant`); absent
     *  on every other kind. */
    variant?: BundesratMotionVariant
    /**
     * The committee that moved a committee's own motion, in Parliament's own
     * name for it („Verfassungsausschuss", `committeeOfDescription`,
     * 18.12.2026); absent on every other kind and where the record did not
     * say or was not read. The row says who brought it in.
     */
    committee?: string
    gp: string
    inr: number
    /** „253 d.B.", „408/A", „14 d.B.". */
    citation: string
    /** `https://www.parlament.gv.at/gegenstand/<GP>/<I|A>/<inr>`. */
    parliamentUrl: string
  }
  /** Parliament's title of that item. */
  title: string
  /** The day of the Nationalrat's Beschluss, ISO; null where RIS carries none. */
  decidedAt: string | null
  /**
   * Which of the two classes under the chip „Ohne Entwurf" the
   * row is (10.11.2026): `none` — no Begutachtung at all, the note „ohne
   * Begutachtung"; `committee` — no draft, but the Nationalrat's committee
   * itself invited written Stellungnahmen, the note „Ausschussbegutachtung".
   * Never both: one is a claim the other would contradict.
   */
  consultation: 'none' | 'committee'
  /** The committee's decision, where `consultation` is `committee`; null otherwise. */
  committee: CommitteeConsultation | null
}

/**
 * Why a period carries no such rows although it may have such laws — the
 * chip's reason. `unlinked`: the period's drafts are not linked to Vorlagen
 * in the archive (`mayClaimOutcome`), so „no draft behind it" would be a
 * claim nobody can support. `unread`: a source the check stands on did not
 * answer just now. `pending` (09.11.2026): a station map is still being
 * built after a cold start — the answer changes within a minute, and the
 * page asks again. `beforeSource` (15.11.2026): the period ended before the
 * first day the source holds (`coversFrom`) — no law of it can be read, now
 * or later.
 */
export type FederalLawsGap = 'unlinked' | 'unread' | 'pending' | 'beforeSource'

/**
 * Payload of /api/bundesgesetze: the federal laws of a period as the list
 * shows them where no draft's row holds them. `/api/ohne-begutachtung`
 * until 10.12.2026, when the answer came to carry the budget procedure and
 * „nicht feststellbar" too (`others`); the old address keeps a 301.
 */
export interface FederalLawsOfPeriod {
  gp: string
  /** False: no rows, and `gap` says why — never an empty list passed off as „keine". */
  available: boolean
  gap: FederalLawsGap | null
  /**
   * The first day the source of the laws holds (ISO; the authentic
   * Bundesgesetzblatt in RIS, `BGBL_AUTH_FROM`). A period that began before
   * it (`periodAgainstSource`: `straddles`) lacks the laws promulgated
   * earlier, and the page says so; one that ended before it is
   * `gap: 'beforeSource'`.
   */
  coversFrom: string
  /** The rows under „Ohne Entwurf" (and „Alle Arten"): „ohne Begutachtung"
   *  and Ausschussbegutachtung. Newest Kundmachung first. Only laws whose
   *  every check ran and found no draft. */
  withoutDraft: LawWithoutBegutachtung[]
  /**
   * The period's other federal laws that no draft's row holds (10.12.2026):
   * the budget procedure and those whose Begutachtung is „nicht
   * feststellbar", each with the item it came as. Rows under „Alle Arten"
   * only, never under an option of „Ohne Entwurf", so that every law of the
   * period is found in the list — by its title or its Kundmachung. Newest
   * Kundmachung first. A law without an item at Parliament has no page to
   * link and stands only in `/zahlen`'s count.
   */
  others: OtherFederalLaw[]
}

/**
 * A federal law of the period in neither class under „Ohne Entwurf"
 * (`FederalLawsOfPeriod.others`): its row states the class in the
 * words `/zahlen` uses, „Budgetverfahren" or „Begutachtung nicht
 * feststellbar", and claims nothing more.
 */
export interface OtherFederalLaw extends Omit<LawWithoutBegutachtung, 'consultation' | 'committee'> {
  /** The classes' names of `/zahlen` (`LawRoute`): `exempt` is the budget procedure. */
  consultation: 'exempt' | 'unknown'
  committee: null
}

/** A row of a federal law in the list: one under „Ohne Entwurf", or another one. */
export type FederalLaw = LawWithoutBegutachtung | OtherFederalLaw

/**
 * Payload of /api/dashboard/laender — the Länder's rows for the homepage's
 * „Zuletzt Gesetz geworden" (30.10.2026, `shared/utils/landRecent.ts`). Its
 * decided half (`decided`, `decidedTotal`) went on 16.11.2026 with the
 * homepage's „Beschlossen, noch nicht kundgemacht".
 *
 * EVERY LAND, newest first per Land and at most `HOME_LIST_LENGTH` each: the
 * reader's choice is applied on the page, so one cached answer serves every
 * choice, as `/api/laender` does for the open list.
 */
export interface DashboardLaender {
  /** The period whose window the Kundmachungen were read over — the enacted section's. */
  gp: string
  enacted: LandConsultation[]
  sources: LandSourceState[]
}
