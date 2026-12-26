/**
 * How a reader takes part in the vision (24.12.2026): „Was kann ich tun?" at
 * the end of every part (`VisionMitmachen`), an answer for each who may ask
 * it, a text to copy for an AI assistant (`VisionAssistent`) and, on
 * `/vision/aenderungen`, how to write to us. The mail address itself is
 * configuration (`useContact`).
 *
 * A mail is asked for a public address as proof, so that a mistaken hint, a
 * person's or an assistant's, costs one look and changes nothing by itself.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */
import { listDe } from '#shared/utils/draftList/listDe'
import { LAND_SLUG, SOURCE_CODES, sourceSlug } from '#shared/utils/laender'
import { VISION_CHANGES_PATH, VISION_PATH, VISION_SOURCE_PARAM } from '#shared/utils/visionAddress'
import { promptListe, promptText } from './promptText'

/** The section's anchor, for the link under every part's lead. */
export const VISION_WAS_TUN_ID = 'was-tun'
/** The anchor of our offer to talk in it, for the link at the proposal. */
export const VISION_GESPRAECH_ID = 'gespraech'
/** The third part's sections other places lead to, the prompts among them: an address somebody has copied. */
export const VISION_VORSCHLAG_ID = 'vorschlag'
export const VISION_EINWAENDE_ID = 'einwaende'
export const VISION_FUER_ALLE_ID = 'fuer-alle'

/** A text to copy, opened: the rule of a help text (`TermNote`) sets it off from the page's own words. */
export const VISION_KOPIERTEXT_CLASS = 'max-w-3xl space-y-2 border-l-4 border-baseline pl-4 text-sm leading-relaxed text-ink wrap-anywhere'

export const VISION_MITMACHEN_DE = {
  heading: 'Was kann ich tun?',
  arbeit: {
    label: 'In einer Regierung, einem Landtag oder im Parlament',
    text: 'Öffnen Sie die Liste Ihres Landes oder des Bundes. Blau hinterlegt ist, was sich am einfachsten ergänzen lässt.',
    /** What leads to the common structure, and not only to a better list of one's own. */
    einigung: 'Die gemeinsame Datenstruktur braucht eine Einigung. Bringen Sie das Thema dort ein, wo sich Ihr Haus ohnehin mit Bund und Ländern abstimmt.',
    /** To the worries, which stand on the third part alone: who works there asks for the cost first. */
    einwaende: { before: 'Was es kostet und ob es neue Gesetze braucht, steht unter ', after: '.' },
  },
  politik: {
    label: 'Als Abgeordnete oder Abgeordneter',
    text: 'Fragen Sie Ihre Regierung, welche fehlenden Angaben sie ergänzt und ob sie ihre Entwürfe ins RIS stellt, sobald es dafür offen ist. Im Nationalrat können Sie den Bundeskanzler fragen, ob und wann es auch die Entwürfe, Vorlagen und beschlossenen Texte der Länder aufnimmt. Oder bringen Sie dazu einen Antrag ein.',
  },
  privat: {
    label: 'Privat oder in einem Verein',
    text: 'Fragen Sie Ihre Landesregierung, Ihren Landtag oder ein Ministerium, mit dieser fertigen Mail. Die zwei Fragen daraus passen auch ans Ende einer Stellungnahme.',
    was: 'Mail',
    /** Short, so the two buttons stand side by side on a phone, as the prompt's do. */
    kopieren: 'Mail kopieren',
    ansehen: 'Mail ansehen',
  },
  /**
   * Our offer to talk, with a row of its own on the third part (maintainer,
   * 25.12.2026). It stood under the proposal, where it was easily missed, and
   * the call to act led up there. `link` leads to the proposal, a starting
   * point: a talk about a finished paper would be none. No date and no series:
   * one is proposed once several bodies have written.
   */
  gespraech: {
    label: 'Gemeinsam über die Datenstruktur reden',
    text: { before: 'Wir laden Bund, Länder und ihre Parlamente zu einem Gespräch über die gemeinsame Datenstruktur ein, online oder vor Ort, und moderieren es. ', link: 'Unser Vorschlag', after: ' ist dabei nur ein Ausgangspunkt.' },
    /** Before and after our address, written out. */
    wie: { before: 'Schreiben Sie uns, für welche Stelle Sie teilnehmen möchten oder in welcher Runde von Bund und Ländern das Thema Platz hätte: ', after: '. Sobald sich mehrere Stellen gemeldet haben, schlagen wir einen Termin vor.' },
  },
  assistent: { label: 'Mit einem KI-Assistenten' },
  schreiben: {
    label: 'Uns schreiben',
    was: 'E-Mail-Adresse',
    kopieren: 'Kopieren',
    anlaesse: [
      { label: 'Zu einem Kästchen', text: 'was neu ist oder nicht stimmt, und die öffentliche Adresse, unter der man es sieht. Sobald wir das geprüft haben, ändert sich das Häkchen.' },
      { label: 'Zu unserem Vorschlag für die Datenstruktur', text: 'welche Angaben eine Stelle heute schon liefern kann, welche nicht und warum, oder was wir am Vorschlag ändern sollten.' },
    ],
  },
} as const

/**
 * What a private person can send to a Landtag: what it is about, and two
 * questions that want an answer, one on the common structure, one on what can
 * be added before it.
 * `href` leads to the chosen list, or to the page where one chooses.
 */
export const visionAnfrageText = (href: string): string[] => [
  'Guten Tag,',
  'ich möchte verfolgen können, wie ein Gesetz entsteht, vom ersten Entwurf bis zum Gesetzblatt. Die fertigen Gesetze von Bund und Ländern stehen gemeinsam im RIS. Was davor geschieht, steht an zehn Orten, und jeder ist anders aufgebaut.',
  `Was es beim Bund und in jedem Land schon gibt und was noch fehlt, steht hier: ${href}`,
  'Dazu habe ich zwei Fragen:',
  '1. Setzen Sie sich dafür ein, dass auch Entwürfe, Regierungsvorlagen, Gesetzesanträge und beschlossene Texte aller zehn im RIS stehen?',
  '2. Welche der fehlenden Angaben ergänzen Sie schon vorher, und bis wann?',
  'Freundliche Grüße',
]

/** The words around every prompt: this one and those at the boxes (`VisionPromptKnoepfe`). */
export const VISION_PROMPT_DE = { was: 'Prompt', kopieren: 'Prompt kopieren', ansehen: 'Prompt ansehen' } as const
export const VISION_ASSISTENT_LEAD_DE = 'Kopieren Sie diesen Prompt in einen KI-Assistenten. So finden Sie heraus, was Sie im Beruf oder privat dafür tun können, dass sich der Weg jedes Gesetzes verfolgen lässt. Der Assistent stellt ein paar Fragen, macht höchstens drei Vorschläge und hilft beim Anfangen.'

/** What every request opens with: the goal, and that one wants to help. */
export const VISION_PROMPT_ZIEL = 'In Österreich soll man den Weg jedes Gesetzes verfolgen können, vom ersten Entwurf bis zum Gesetzblatt. Dazu möchte ich beitragen.'
/**
 * What holds in every request, the general one here and the ones at the
 * boxes (`visionPrompt.ts`), in the same words: whoever checks a second one
 * has read them. It forbids no website (maintainer, 25.12.2026): what we do
 * not ask ourselves is our rule for a program that comes again and again, not
 * our reader's, and a ban read as if nobody should look beyond the monitor. It
 * asks for the address instead.
 */
export const VISION_PROMPT_REGELN = [
  'Erfinde nichts, vor allem keine Adressen, Zahlen, Fristen oder Zuständigkeiten. Sag dazu, wenn du etwas nur vermutest.',
  'Wenn du dich auf ein Gesetz stützt, nenn mir den Paragraphen, damit ich ihn nachlesen kann.',
  'Wenn du etwas im Internet nachliest, nenn mir die Adresse. Wenn du eine Seite nicht öffnen kannst, sag es mir und rate nicht, was dort steht.',
  'Vertrauliches brauchst du nicht. Sag es mir, wenn ich dir trotzdem etwas Vertrauliches schreibe.',
  'Verschick nichts. Das mache ich selbst, nachdem ich den Text geprüft habe.',
] as const

/**
 * The request in the person's own voice: a guide to what they can do
 * themselves, wherever they work. It asks before it suggests, one question
 * at a time, because what fits depends on the answer. It asks for no mail
 * to us: what it sets going takes months, and a tick is reported when there
 * is one (`VISION_MITMACHEN_DE`). The address is there for questions.
 *
 * Each list has an address of its own, spelled out here: the page asks whose
 * list it should show, and an assistant that tried the text (24.12.2026)
 * never saw Salzburg's boxes. And who decides nothing is to ask
 * the body in charge: for a private person it had put a mail to us first.
 *
 * WHO HAS A LIST OPEN GETS THAT ONE (maintainer, 25.12.2026; `gewaehlt`), as
 * in the mail: with Tirol chosen over the list, a request that named
 * Salzburg's address was about another Land. The others' stay in it, for who
 * only had a look at that list.
 *
 * Each paragraph opens with what it is for, so a person sees at a glance
 * what the assistant will do. The words are copied along, not only shown.
 * They are whole sentences, since a person checks them before copying
 * (maintainer, 25.12.2026).
 */
export function visionAssistentText(siteUrl: string, email: string, gewaehlt?: { id: string; name: string } | null): string {
  const hier = gewaehlt?.id ?? LAND_SLUG.sbg
  const andere = listDe(SOURCE_CODES.map(sourceSlug).filter((slug) => slug !== hier), 'oder')
  const liste = `${siteUrl}${VISION_CHANGES_PATH}?${VISION_SOURCE_PARAM}=${hier}`
  return promptText([
    ['Worum es geht', `${VISION_PROMPT_ZIEL} Nötig ist dafür, dass Bund und Länder dieselben Angaben in einer gemeinsamen Datenstruktur veröffentlichen. Hilf mir herauszufinden, was ich tun kann, und damit anzufangen.`],
    ['Was dabei gilt', promptListe('Stütz dich auf das, was auf den unten genannten Seiten steht, was ich dir sage und was du selbst nachgelesen hast, vor allem, wenn du in meinem Namen schreibst.', ...VISION_PROMPT_REGELN)],
    ['Zuerst lesen', `Öffne ${siteUrl}${VISION_PATH} und ${siteUrl}${VISION_CHANGES_PATH}. Dort steht, worum es geht, was bei Bund und Ländern schon vorhanden ist, was noch fehlt und wie ein Vorschlag für die Datenstruktur aussieht. Beide Seiten gehören zum Gesetzgebungsmonitor, einer Website zur Gesetzgebung in Österreich. Er ist kein amtliches Angebot, und seinen Vorschlag hat niemand beschlossen. Wenn du anderswo etwas anderes findest, sag es mir.`],
    ['Frag mich danach', `Stell mir eine Frage nach der anderen, insgesamt höchstens fünf. Frag mich, wo ich arbeite oder ob mich das privat interessiert, ${gewaehlt ? '' : 'ob es mir um den Bund oder um ein Land geht '}und was ich dort selbst entscheiden oder umsetzen kann.`],
    ['Die richtige Liste', gewaehlt
      ? `Für den Bund und für jedes Land gibt es eine eigene Liste. Ich habe gerade die von „${gewaehlt.name}“ offen: ${liste}. Öffne sie. Wenn es bei mir um eine andere geht, ersetze am Ende der Adresse „${gewaehlt.id}“ durch ${andere}.`
      : `Für den Bund und für jedes Land gibt es eine eigene Liste. Die von Salzburg steht zum Beispiel hier: ${liste}. Bei den anderen steht am Ende der Adresse ${andere}. Öffne die Liste, um die es bei mir geht.`],
    ['Höchstens drei Vorschläge', 'Schlag mir dann höchstens drei Dinge vor, die ich tun kann. Sag mir zu jedem in einfachen Worten, was es bringt, womit ich anfange und wen ich dafür brauche. Beginne mit dem, was ich allein anstoßen kann. Mindestens ein Vorschlag soll dazu beitragen, dass sich Bund und Länder auf die gemeinsame Datenstruktur einigen. Wenn ich selbst nichts entscheiden kann, hilf mir, die zuständige Stelle zu fragen. Eine Meldung an den Gesetzgebungsmonitor zählt nicht als Vorschlag. Sie ist erst sinnvoll, wenn sich etwas geändert hat.'],
    ['Hilf mir beim Anfangen', 'Wenn ich mich für einen Vorschlag entschieden habe, schreib mir, was ich als Erstes dafür brauche, zum Beispiel eine Notiz für meine Leitung, Fragen an die Technik oder einen Brief an den Landtag. Fass am Ende kurz zusammen, was ich vorhabe, damit ich später weitermachen kann.'],
    ['Fragen an den Gesetzgebungsmonitor', `Wenn ich etwas zu seinen Seiten oder zu seinem Vorschlag wissen will, kann ich ihm schreiben: ${email}.`],
  ])
}
