/**
 * What Parliament's record of an item says about it besides its course
 * (08.12.2026, `docs/research/debatte-um-entwuerfe.md`, decisions A1 and
 * B2): the articles of the Parlamentskorrespondenz about it, and the
 * speeches of its debates in plenary. Both stand in the detail JSON the
 * server reads for every Vorlage, Antrag and Anliegen anyway
 * (`content.correspondence[]`, `content.phase[].stages[].reden`), so no
 * request of their own. Read by `server/utils/parliament/debates.ts` and
 * `correspondence.ts`; shown at the step where they happened.
 *
 * NAMES. A speaker is named for their own act, a speech in plenary
 * (`docs/decisions/legal.md`, „A holder of public office is named …"), and
 * only where the record's cell links a member's page at Parliament
 * (`/person/<n>`); any other cell names nobody. Nothing here is counted,
 * ranked or filtered per person or per Klub.
 */

/**
 * A step of Parliament's procedure, as its Verlauf groups the stages
 * (`phase[].name`): „Einlangen NR" or „Einbringung NR", „Erste Lesung NR",
 * „Ausschussberatungen NR", „Plenarberatungen NR", and the Bundesrat's
 * three. Each page folds them into its own rows (the frame „Im Parlament",
 * an Anliegen's steps).
 */
export type ParliamentStep =
  | 'einlangen-nr'
  | 'erste-lesung-nr'
  | 'ausschuss-nr'
  | 'plenum-nr'
  | 'einlangen-br'
  | 'ausschuss-br'
  | 'plenum-br'

/** The steps a debate in plenary can belong to. */
export type DebateStep = Extract<ParliamentStep, 'erste-lesung-nr' | 'plenum-nr' | 'plenum-br'>

/**
 * One article of the Parlamentskorrespondenz that links this item: its day,
 * its title as Parliament wrote it (a quotation on the page; it can be about
 * another item the same article covers), its section's heading where it
 * was read, and the link to the article's
 * section about this item (the anchor kept).
 */
export interface CorrespondenceArticle {
  /** ISO day; null where the record's day does not parse (none in the caches, 08.12.2026). */
  date: string | null
  title: string
  /** Absolute, on parlament.gv.at, with the anchor of this item's section. */
  url: string
  /**
   * The step it reports on; null where neither the record nor the rule
   * below places it (an article after the procedure, „Ab Oktober in
   * Kraft: …"): the page lists it apart, never drops it.
   */
  step: ParliamentStep | null
  /**
   * Who placed it: `parlament` where the record lists it under a phase of
   * its Verlauf, `monitor` where the monitor placed it by its title or its
   * day (`assignArticles`), null where it stands unplaced.
   */
  placedBy: 'parlament' | 'monitor' | null
  /**
   * The heading of the article's section about this item, as Parliament
   * wrote it (22.12.2026, `articleSections.ts`): the title names the
   * article's first item, the heading this one's. Absent where the section
   * has none, the title already says it, or the article was not read in
   * time.
   */
  section?: string
}

/** A page of the Stenographisches Protokoll, linked with its anchor. */
export interface ProtocolPage {
  /** The page the passage starts on; null where the record gives none. */
  page: number | null
  /** Absolute, on parlament.gv.at. */
  url: string
}

/**
 * One speech, in the order Parliament lists it. `name` stands only beside a
 * member's page (`personUrl`); members of the government carry their office
 * as the record abbreviates it („BM", „StS"), in the name.
 */
export interface DebateSpeech {
  name: string | null
  /** The member's page at Parliament, absolute; null exactly where `name` is. */
  personUrl: string | null
  /** Parliament's club code („V"); null where the cell gives none. */
  club: string | null
  /** The Bundesrat's Land code after the club („W" of „V/W"); null in the Nationalrat. */
  land: string | null
  /** The „Wortmeldungsart" in Parliament's word („Pro", „Contra", „Regierungsbank", …); null where empty. */
  kind: string | null
  protocol: ProtocolPage[]
  /** The speech in Parliament's Mediathek, with its time mark; linked only. */
  videoUrl: string | null
}

/**
 * One debate in plenary: a speakers' table of the Verlauf, or, where the
 * Bundesrat's record gives the debate's protocol pages and no table, those
 * pages alone (`speeches` empty).
 */
export interface ParliamentDebate {
  step: DebateStep
  /** ISO day of the stage. */
  date: string | null
  /** The sitting's number, read off the protocol references. */
  sitting: number | null
  speeches: DebateSpeech[]
  /** The debate's protocol pages where the record lists no speeches; empty otherwise. */
  protocol: ProtocolPage[]
  /**
   * Where the sitting's agenda stands, from the stage „Auf der Tagesordnung
   * …" before the debate in its phase (08.12.2026): the agenda document
   * (`tagesordnung`, „/dokument/…/NRSITZ/91/TO_….html"), else the sitting's
   * page (`sitzung`, „/gegenstand/BR/BRSITZ/931"); null where the stage links
   * neither, or a sitting other than the debate's. The record says nothing
   * of what each debate was about; the agenda does.
   */
  agenda: { url: string; kind: 'tagesordnung' | 'sitzung' } | null
}

/** The two together, as an item's page carries them. */
export interface ParliamentRecordExtras {
  /** In the record's order; empty where the record lists none. */
  articles: CorrespondenceArticle[]
  /** In the record's order; empty while the item was not debated. */
  debates: ParliamentDebate[]
}

/**
 * Whether the committee heard Auskunftspersonen on the item, read from the
 * prose of its report (08.12.2026, `server/utils/parliament/committeeHearing.ts`;
 * `docs/research/debatte-um-entwuerfe.md` §5.3, decision 4). Nothing else of
 * the hearing travels: no guest list and no name, since people heard by a
 * committee hold no office by being heard (`docs/decisions/legal.md`).
 */
export interface CommitteeHearing {
  /** The report that was read, on parlament.gv.at (`/gegenstand/<gp>/I/<n>`). */
  reportUrl: string
  /**
   * true: the report says the committee heard Auskunftspersonen. false: it
   * does not say so — never „no hearing", the weakest state the report
   * supports. null: the report was not read (`unread` says why).
   */
  heard: boolean | null
  /**
   * Why `heard` is null: `unavailable` where Parliament did not answer in
   * time or failed; `pdfOnly` where the report is published as a PDF only
   * (4 of 2,559 in XXVII and XXVIII), which the monitor does not read;
   * `unreadable` where its HTML held no paragraph of text.
   */
  unread?: 'unavailable' | 'pdfOnly' | 'unreadable'
}
