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

/** The section's anchor, for the link under every part's lead. */
export const VISION_WAS_TUN_ID = 'was-tun'

export const VISION_MITMACHEN_DE = {
  heading: 'Was kann ich tun?',
  arbeit: {
    label: 'In einer Regierung, einem Landtag oder im Parlament',
    text: 'Für den Bund und jedes Land gibt es eine Liste, die zeigt, was schon vorhanden ist und was noch fehlt. Öffnen Sie Ihre und beginnen Sie bei dem, was blau hinterlegt ist. Oft genügt dort ein Satz, ein ausgefülltes Feld oder ein Link.',
  },
  politik: {
    label: 'Als Abgeordnete oder Abgeordneter',
    text: 'Fragen Sie nach, bis wann die fehlenden Angaben kommen, oder bringen Sie dazu einen Antrag ein. Das meiste können Regierung und Landtag für sich entscheiden.',
  },
  privat: {
    label: 'Privat oder in einem Verein',
    text: 'Fragen Sie Ihren Landtag oder Ihre Landesregierung, welche der fehlenden Angaben sie veröffentlichen wollen und bis wann. Dafür gibt es hier eine fertige Mail zum Kopieren.',
    was: 'Mail',
    /** Short, so the two buttons stand side by side on a phone, as the prompt's do. */
    kopieren: 'Mail kopieren',
    ansehen: 'Mail ansehen',
  },
  assistent: { label: 'Mit einem KI-Assistenten' },
  schreiben: {
    label: 'Uns schreiben',
    text: 'Eine E-Mail reicht, schreiben können alle. Wir veröffentlichen nicht, wer uns geschrieben hat.',
    was: 'E-Mail-Adresse',
    kopieren: 'Kopieren',
    anlaesse: [
      { label: 'Zu einem Kästchen', text: 'was neu ist oder nicht stimmt, und die öffentliche Adresse, unter der man es sieht. Sobald wir das geprüft haben, ändert sich das Häkchen.' },
      { label: 'Zu unserem Vorschlag für die Datenstruktur', text: 'welche Angaben eine Stelle heute schon liefern kann, welche nicht und warum, oder was wir am Vorschlag ändern sollten.' },
      { label: 'Zu einem Gespräch darüber', text: 'für welche Stelle Sie teilnehmen möchten.' },
    ],
    /** Who asks, for the office that got the link: the facts stand on that page alone. */
    wer: { before: 'Wer den Monitor betreibt und wer ihn bezahlt, steht unter ', after: '.' },
  },
} as const

/**
 * What a private person can send to a Landtag: what it is about, that the
 * body can do most of it itself, and one question that wants an answer.
 * `href` leads to the chosen list, or to the page where one chooses.
 */
export const visionAnfrageText = (href: string): string[] => [
  'Guten Tag,',
  `in Österreich sollte man den Weg jedes Gesetzes verfolgen können, vom ersten Entwurf bis zum Gesetzblatt. Welche Angaben dafür beim Bund und in jedem Land noch fehlen, steht hier: ${href}`,
  'Das meiste davon kann jede Regierung und jeder Landtag selbst ergänzen. Welche dieser Angaben wollen Sie veröffentlichen, und bis wann?',
  'Freundliche Grüße',
]

export const VISION_ASSISTENT_DE = {
  lead: 'Kopieren Sie diesen Prompt in einen KI-Assistenten. So finden Sie heraus, was Sie im Beruf oder privat dafür tun können, dass sich der Weg jedes Gesetzes verfolgen lässt. Der Assistent stellt ein paar Fragen, macht höchstens drei Vorschläge und hilft beim Anfangen.',
  was: 'Prompt',
  kopieren: 'Prompt kopieren',
  ansehen: 'Prompt ansehen',
} as const

/** A piece of the request: words, or a page of ours by its path, which the page links and the copy writes out. */
export type VisionAssistentTeil = string | { pfad: string }
export interface VisionAssistentAbsatz {
  stichwort: string
  teile: VisionAssistentTeil[]
}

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
 * Each paragraph opens with what it is for, so a person sees at a glance
 * what the assistant will do. The words are copied along, not only shown.
 */
export function visionAssistentAbsaetze(email: string): VisionAssistentAbsatz[] {
  const beispiel = LAND_SLUG.sbg
  const andere = SOURCE_CODES.map(sourceSlug).filter((slug) => slug !== beispiel)
  return [
    {
      stichwort: 'Worum es geht',
      teile: ['Ich möchte mithelfen, dass man in Österreich den Weg jedes Gesetzes verfolgen kann, vom ersten Entwurf bis zum Gesetzblatt. Dafür sollen Bund und Länder dieselben Angaben in einer gemeinsamen Datenstruktur veröffentlichen.'],
    },
    {
      stichwort: 'Zuerst lesen',
      teile: ['Öffne ', { pfad: VISION_PATH }, ' und ', { pfad: VISION_CHANGES_PATH }, '. Dort steht, worum es geht, was bei Bund und Ländern schon vorhanden ist, was noch fehlt und wie ein Vorschlag für die Datenstruktur aussieht. Wenn du eine Seite nicht öffnen kannst, sag es mir und rate nicht, was darauf steht.'],
    },
    {
      stichwort: 'Dann mich fragen',
      teile: ['Finde heraus, was ich beitragen kann. Frag mich dafür, immer nur eine Frage auf einmal: Wo arbeite ich, oder interessiert mich das privat? Geht es um den Bund oder um ein Land? Was kann ich dort selbst entscheiden oder umsetzen? Vertrauliches brauchst du dafür nicht.'],
    },
    {
      stichwort: 'Die richtige Liste',
      teile: ['Der Bund und jedes Land haben eine eigene Liste, Salzburg zum Beispiel unter ', { pfad: `${VISION_CHANGES_PATH}?${VISION_SOURCE_PARAM}=${beispiel}` }, `. Für die anderen steht am Ende ${listDe(andere, 'oder')}. Öffne die Liste, um die es bei mir geht.`],
    },
    {
      stichwort: 'Höchstens drei Vorschläge',
      teile: ['Nenne mir danach höchstens drei Dinge, die zu mir passen, in einfachen Worten: was es bringt, womit ich anfange und wen ich dafür brauche. Zuerst das, was ich allein anstoßen kann. Entscheide ich dort nichts, dann hilf mir, die zuständige Stelle zu fragen. Eine Meldung an den Begutachtungs-Monitor zählt nicht dazu, die kommt erst, wenn sich etwas geändert hat.'],
    },
    {
      stichwort: 'Beim Anfangen helfen',
      teile: ['Hilf mir dann bei dem, was ich auswähle, zum Beispiel mit einer Notiz für meine Leitung, Fragen an die Technik oder einem Brief an den Landtag. Fass am Ende kurz zusammen, was ich vorhabe, damit ich später weitermachen kann.'],
    },
    {
      stichwort: 'Was dabei gilt',
      teile: [`Halte dich an das, was auf den Seiten steht und was ich dir sage. Verschicke nichts, bevor ich zugestimmt habe. Nur bei Fragen zur Vision selbst schreibe ich an ${email}.`],
    },
  ]
}

/** The request as it is copied: the same words, each address written out. */
export function visionAssistentText(siteUrl: string, email: string): string {
  return visionAssistentAbsaetze(email)
    .map(({ stichwort, teile }) => `${stichwort}: ${teile.map((teil) => (typeof teil === 'string' ? teil : `${siteUrl}${teil.pfad}`)).join('')}`)
    .join('\n\n')
}
