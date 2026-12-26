/**
 * The definitions a tag opens in place (`TermNote`), in one record.
 *
 * A reader meets „redaktionell" or „nicht gezählt" at the tag, not on a
 * method page, so the definition stands under the tag's row (14.11.2026,
 * docs/decisions/ui.md, „Help opens in place"). The wording lives here and nowhere else:
 * this is the one file a second language replaces, and a component that
 * shows a term passes its key, never its sentence.
 *
 * One to three sentences each — what the word means on this site, never how
 * the check behind it works; that is the section's „Methode". A term that
 * means something different in two places gets two keys (`redaktionell` and
 * its Gegenüberstellung variant), not a sentence with a branch in it.
 * Nor a list of causes: a case's reason comes with the case (`TermNote`
 * `detail`), and a new check adds no clause here.
 *
 * Pure module.
 */
import { EDITORIAL_BADGE_DEFINITION } from '#shared/utils/lawStations'
import { BEDINGUNGEN_MASSSTAB } from '#shared/utils/massstab'
import { RV_LATENCY_CONTEXT_DAYS } from '#shared/utils/rvLatency'

export interface Term {
  /** The word as the tag prints it. */
  label: string
  definition: string
}

/* The window of „genannt", in the months the rest of the site says it in
   (`/so-funktionierts#wartezeit` until 14.11.2026). */
const NAMED_WINDOW_MONTHS = Math.round(RV_LATENCY_CONTEXT_DAYS / 30.44)

/* The yardstick is the same for the three levels of a federal draft's
   Frist (`fristClassOf`), quoted in its own words from the one constant
   `/zahlen` quotes too; only the level differs. */
const FRIST_CONTEXT = `${BEDINGUNGEN_MASSSTAB.frist.source}: „${BEDINGUNGEN_MASSSTAB.frist.text}“ Zum Vergleich steht der Median der Gesetzgebungsperiode, in der die Frist begann – seit 2013 in jeder Periode rund vier Wochen.`

export const TERMS = {
  /** The § comparison after the Begutachtung (`LawDiffSection`). */
  redaktionell: {
    label: 'redaktionell',
    definition: EDITORIAL_BADGE_DEFINITION,
  },
  /** The Textgegenüberstellung: two columns of one §, so no renumbering to follow. */
  'redaktionell-gegenueberstellung': {
    label: 'redaktionell',
    definition: `${EDITORIAL_BADGE_DEFINITION} Die Gegenüberstellung hält zwei Spalten desselben Paragraphen nebeneinander und kann deshalb keine Umnummerierung feststellen; hier zählt jeder geänderte Verweis als Änderung.`,
  },
  /*
   * The Bund's Textgegenüberstellung. What the word means, and nothing of
   * the causes: the row's own reason stands under this definition
   * (`TermNote` `detail`, in its law's line's words), and the „Methode"
   * lists the checks (`MethodGegenueberstellung`). Until 05.12.2026 the
   * definition listed causes as examples and described the second check,
   * 116 words grown one check at a time since 14.11.; it offered four
   * guesses, none of them the row's reason, and ended „der Grund steht beim
   * Gesetz", pointing at a line that never says which row it is about.
   */
  'nicht-geprueft': {
    label: 'nicht geprüft',
    definition:
      'Diese Stelle ließ sich nicht gegen das geltende Recht im RIS oder den Gesetzestext des Entwurfs prüfen. Gezeigt wird sie trotzdem, so wie die Beilage sie druckt. Das ist kein Befund über den Entwurf, sondern einer über die Prüfbarkeit.',
  },
  /** The Bund's Textgegenüberstellung: the word-for-word check ran and the texts do not agree (`annexMark.ts`, 21.11.2026). */
  'nicht-bestaetigt': {
    label: 'nicht bestätigt',
    definition:
      'Der neue Text dieses Paragraphen ließ sich nicht bestätigen: An mindestens einer Stelle steht in der Textgegenüberstellung etwas anderes als im Gesetzestext des Entwurfs, oder der Abgleich des Monitors irrt. Gezeigt wird der Paragraph trotzdem, so wie ihn die Textgegenüberstellung druckt. Was der Entwurf ändern will, sagt sein Gesetzestext; die Textgegenüberstellung ist die Lesehilfe dazu.',
  },
  /** A Land's Textgegenüberstellung: the new text against the draft's own Gesetzestext (`landUnchecked.ts`). */
  'nicht-geprueft-entwurf': {
    label: 'nicht geprüft',
    definition:
      'Ob der neue Text dieses Paragraphen Wort für Wort so im Gesetzestext des Entwurfs steht, ließ sich nicht prüfen. Gezeigt wird er trotzdem. Das ist kein Befund über den Entwurf oder die Textgegenüberstellung, sondern einer über die Prüfbarkeit.',
  },
  /** A Verordnung of the Bund: the statement goes to the ministry. */
  'nicht-gezaehlt-verordnung': {
    label: 'nicht gezählt',
    definition:
      'Eine Stellungnahme zu einer Verordnung geht direkt an das Ministerium, und eine öffentliche Liste der Einreichungen gibt es nicht. Hier steht deshalb keine Zahl – nicht, weil niemand Stellung genommen hätte, sondern weil niemand zählt.',
  },
  /** A Land's draft, Gesetz or Verordnung alike. */
  'nicht-gezaehlt-land': {
    label: 'nicht gezählt',
    definition:
      'Eine Stellungnahme geht direkt an das Land, und wie viele eingehen, zählt kein Land öffentlich. Hier steht deshalb keine Zahl.',
  },
  'frist-voll': {
    label: 'Volle Frist',
    definition: `Die Frist erreicht den Regelfall von sechs Wochen: sechs Wochen und mehr. ${FRIST_CONTEXT}`,
  },
  'frist-unter-regelfall': {
    label: 'unter dem Regelfall von sechs Wochen',
    definition: `Die Frist ist kürzer als der Regelfall von sechs Wochen, aber drei Wochen oder länger. ${FRIST_CONTEXT}`,
  },
  'frist-kurz': {
    label: 'Kurze Frist',
    definition: `Die Frist ist kürzer als drei Wochen und liegt damit ebenfalls unter dem Regelfall von sechs Wochen; die Grenze von drei Wochen zieht der Monitor. ${FRIST_CONTEXT}`,
  },
  genannt: {
    label: 'genannt',
    definition: `Manchmal führt ein Ministerium einen Entwurf in die Regierungsvorlage eines anderen über, und das Parlament verknüpft die Vorlage nur mit dem anderen. „Genannt“ heißt: Die Erläuterungen genau einer Vorlage nennen binnen ${NAMED_WINDOW_MONTHS} Monaten nach Fristende den Titel dieses Entwurfs – nennt der Titel nur ein Gesetz, muss der Satz sagen, dass die Vorlage den Entwurf aufnimmt –, und der Satz steht zum Nachprüfen dabei. Einen Paragraphenvergleich gibt es nicht: Die Vorlage enthält auch den Inhalt des anderen Entwurfs, und welcher Teil auf welchen zurückgeht, lässt sich nicht verlässlich trennen.`,
  },
  /**
   * A Regierungsvorlage or Initiativantrag no Ministerialentwurf preceded
   * (the Vorlage's page, under its procedure card). „Vorgeschrieben ist eine
   * Begutachtung nicht" is the framing guard: the page states a procedural
   * fact, never a reproach. From the list's note under „Ohne Entwurf"
   * (until 14.11.2026).
   */
  'ohne-begutachtung-bund': {
    label: 'Was „ohne Begutachtung“ heißt',
    definition:
      'Vor diesem Gesetzesvorschlag ist kein Ministerialentwurf in Begutachtung erkennbar. Vorgeschrieben ist eine Begutachtung nicht; Stellungnahmen an den Nationalrat sind während des Verfahrens möglich (§ 23b GOG-NR).',
  },
  /** The same page where the committee invited Stellungnahmen itself. */
  ausschussbegutachtung: {
    label: 'Was „Ausschussbegutachtung“ heißt',
    definition:
      'Der Ausschuss des Nationalrats hat zu diesem Gesetzesvorschlag selbst schriftliche Stellungnahmen eingeholt; ein Ministerialentwurf in Begutachtung ist davor nicht erkennbar. Vorgeschrieben ist eine Begutachtung nicht, und Stellungnahmen an den Nationalrat sind während des Verfahrens möglich (§ 23b GOG-NR).',
  },
  /** A Salzburg law the evidence calls „ohne Begutachtung" (`LandLawPage`). */
  'ohne-begutachtung-land': {
    label: 'Was „ohne Begutachtung“ heißt',
    definition:
      'Im Register des Landes steht kein zugeordneter oder ähnlich benannter Entwurf, und die Unterlagen des Landtags berichten über keine Begutachtung.',
  },
  /** Every other Landesgesetz the list files under „Landesgesetze ohne
   *  zugeordneten Entwurf" (`landLawTerm`): the list's word, so the first
   *  sentence says where the reader met it (12.12.2026). Salzburg, the one
   *  Land read for the question, is `STATEMENT_LANDS` in
   *  `server/utils/laender/landLaws.ts`; a Land added there changes the last
   *  sentence. */
  'ohne-zugeordneten-entwurf': {
    label: 'Was „ohne zugeordneten Entwurf“ heißt',
    definition:
      'So steht dieses Landesgesetz in der Liste: Das Register des Landes reicht weit genug zurück, aber der Monitor konnte ihm keinen Entwurf daraus zuordnen. Ob es eine Begutachtung gab, prüft der Monitor bisher nur in Salzburg, an den Unterlagen des Landtags.',
  },
  /*
   * The period's count on `/zahlen` (28.11.2026): the same words under
   * a table of counts, so about „the" Gesetzesvorschlag, not „this" one. The
   * two keys above stay for the page of one law.
   */
  'bedingungen-ohne-begutachtung': {
    label: 'Was „ohne Begutachtung“ heißt',
    definition:
      'Vor dem Gesetzesvorschlag ist kein Ministerialentwurf in Begutachtung erkennbar. Stellungnahmen an den Nationalrat sind während des Verfahrens möglich (§ 23b GOG-NR).',
  },
  'bedingungen-ausschussbegutachtung': {
    label: 'Was „Ausschussbegutachtung“ heißt',
    definition:
      'Der Ausschuss des Nationalrats hat zu dem Gesetzesvorschlag selbst schriftliche Stellungnahmen eingeholt; ein Ministerialentwurf in Begutachtung ist davor nicht erkennbar.',
  },
  /* What `shared/utils/budgetExempt.ts` exempts, and nothing more: a Budgetprovisorium stays out of it. */
  'bedingungen-budgetverfahren': {
    label: 'Was „Budgetverfahren“ heißt',
    definition:
      'Das Bundesfinanzgesetz und das Bundesfinanzrahmengesetz, ihre Änderungen im Budgetverfahren und Gesetze, die Vorbelastungen künftiger Budgets genehmigen. Sie folgen dem Zeitplan des Budgetverfahrens (Art. 51 B-VG); eine Begutachtung ist für sie nicht vorgesehen, deshalb zählt der Monitor sie für sich.',
  },
  'bedingungen-nicht-feststellbar': {
    label: 'Was „nicht feststellbar“ heißt',
    definition:
      'Ob dem Gesetz ein Ministerialentwurf in Begutachtung vorausging, lässt sich aus den Quellen nicht belegen: etwa weil ein Antrag nur einen Teil eines Entwurfs trägt, ein Entwurf mit ähnlichem Titel in Begutachtung war oder das Parlament zu dem Gesetz keinen Gegenstand führt. Offen bleibt es auch, wenn ein Ausschuss das Gesetz selbst beantragt hat und sich sein Antrag auf einen begutachteten Gesetzesvorschlag bezieht: Der Bezug allein belegt nicht, dass der Ausschuss dessen Text übernommen hat. Der Monitor zählt das Gesetz dann weder als mit noch als ohne Begutachtung.',
  },
  /*
   * The speeches of a debate in plenary (`DebateList`, 08.12.2026): the
   * column's name at Parliament, „Wortmeldungsart", which says how a
   * speaker registered to speak. Read as a vote it would mislead: a speaker
   * registered „Contra" can vote for the bill (`docs/research/
   * debatte-um-entwuerfe.md` §5.2). The abbreviations are the record's own
   * („BM Dr. …"): the page names members of the government in their office
   * as the record gives it, and says here what the letters mean.
   */
  wortmeldungsart: {
    label: 'Was „Wortmeldungsart“ heißt',
    definition:
      'Wie sich jemand zu Wort gemeldet hat, im Wort des Parlaments: „Pro“ oder „Contra“ zum Gegenstand, „Regierungsbank“ für ein Mitglied der Bundesregierung und andere Organe, die dort sprechen, „tatsächliche Berichtigung“ für die Richtigstellung einer Behauptung. Nicht, wie jemand abgestimmt hat: Auch wer mit „Contra“ gemeldet ist, kann zustimmen. Ein Kürzel vor dem Namen nennt das Amt, wie das Parlament es schreibt: BK Bundeskanzlerin oder Bundeskanzler, VK Vizekanzlerin oder Vizekanzler, BM Bundesministerin oder Bundesminister, StS Staatssekretärin oder Staatssekretär, PRRH Präsidentin oder Präsident des Rechnungshofes, VA Volksanwältin oder Volksanwalt.',
  },
  /*
   * Under „Der Ausschuss hat Auskunftspersonen angehört" (08.12.2026,
   * `CommitteeHearingNote`): who they can be, in the kinds the reports name
   * (`scripts/corpus/anhoerungen.ts`, institutions of the hearing
   * paragraphs), and why none is named here.
   */
  auskunftspersonen: {
    label: 'Was „Auskunftspersonen“ heißt',
    definition:
      'Menschen, die ein Ausschuss des Nationalrats zu seinen Beratungen beizieht und befragt (§ 40 GOG-NR): Expertinnen und Experten, Bedienstete eines Ministeriums oder einer anderen Stelle, die Bevollmächtigten eines Volksbegehrens oder die Vertretung einer Bürgerinitiative. Wer angehört wurde, steht im Bericht des Ausschusses; der Monitor nennt keine Namen.',
  },
} as const satisfies Record<string, Term>

export type TermKey = keyof typeof TERMS
