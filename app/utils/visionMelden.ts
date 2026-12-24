/**
 * How a reader takes part in the vision (24.12.2026): at the start of every
 * part the text to copy for an AI assistant (`VisionAssistent`), and on
 * `/vision/aenderungen` what one can do now, at its end (`VisionMitmachen`).
 * The mail address itself is configuration (`useContact`).
 *
 * A mail is asked for a public address as proof, so that a mistaken hint, a
 * person's or an assistant's, costs one look and changes nothing by itself.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */
import { LAND_SLUG } from '#shared/utils/laender'
import { VISION_CHANGES_PATH, VISION_PATH, VISION_SOURCE_PARAM } from '#shared/utils/visionAddress'

export const VISION_MITMACHEN_DE = {
  heading: 'Mitmachen',
  liste: {
    label: 'Bei sich anfangen',
    text: 'Die eigene Liste öffnen und eine Angabe aussuchen, die man selbst ergänzen kann. Wer das nicht entscheidet, schickt den Link an die zuständige Stelle.',
  },
  schreiben: {
    label: 'Uns schreiben',
    text: 'Eine E-Mail reicht, schreiben können alle. Wir veröffentlichen nicht, wer uns geschrieben hat.',
    was: 'E-Mail-Adresse',
    kopieren: 'Kopieren',
    anlaesse: [
      { label: 'Zu einem Kästchen', text: 'was neu ist oder nicht stimmt, und die öffentliche Adresse, unter der man es sieht. Sobald wir das geprüft haben, ändert sich das Häkchen.' },
      { label: 'Zu unserem Vorschlag für die Datenstruktur', text: 'welche Angaben eine Stelle heute schon liefern kann, welche nicht und warum, oder was wir am Vorschlag ändern sollten.' },
    ],
  },
} as const

export const VISION_ASSISTENT_DE = {
  heading: 'Was kann ich tun?',
  lead: 'Diesen Prompt in einen KI-Assistenten kopieren. So findet man heraus, was man im Beruf oder privat dafür tun kann, dass sich der Weg jedes Gesetzes verfolgen lässt. Der Assistent stellt ein paar Fragen, macht höchstens drei Vorschläge und hilft beim Anfangen.',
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
 * A Land's list has an address of its own, spelled out here: the page shows
 * the Bund's when nobody has chosen, and an assistant that tried the text
 * (24.12.2026) never saw Salzburg's boxes. And who decides nothing is to ask
 * the body in charge: for a private person it had put a mail to us first.
 *
 * Each paragraph opens with what it is for, so a person sees at a glance
 * what the assistant will do. The words are copied along, not only shown.
 */
export function visionAssistentAbsaetze(email: string): VisionAssistentAbsatz[] {
  const beispiel = LAND_SLUG.sbg
  const andere = Object.values(LAND_SLUG).filter((slug) => slug !== beispiel)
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
      teile: ['Jedes Land hat eine eigene Liste, Salzburg zum Beispiel unter ', { pfad: `${VISION_CHANGES_PATH}?${VISION_SOURCE_PARAM}=${beispiel}` }, `. Für die anderen Länder steht am Ende ${andere.slice(0, -1).join(', ')} oder ${andere.at(-1)}. Öffne die Liste, um die es bei mir geht.`],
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
