/**
 * The words by which a tick or the proposal reaches us (`/vision/aenderungen`,
 * 24.12.2026): the three prepared mails (`VisionMelden`) and the text to copy
 * for an AI assistant (`VisionAssistent`). The address itself is
 * configuration (`useContact`).
 *
 * The mails ask for a public address as proof, so that a mistaken hint, a
 * person's or an assistant's, costs one look and changes nothing by itself.
 *
 * German copy lives here, so a second language can replace it without
 * touching the page. Pure module.
 */
import type { VisionStelle } from '#shared/utils/visionAddress'

const felder = (zeilen: readonly string[]) => zeilen.map((z) => `${z}:\n`).join('\n')

export const VISION_MELDEN_DE = {
  heading: 'Häkchen melden und mitgestalten',
  lead: 'Eine E-Mail reicht, von wem auch immer. Ein Häkchen ändert sich, sobald wir den Beleg unter einer öffentlichen Adresse selbst gesehen haben. Wo Programme nicht lesen dürfen, sehen wir von Hand nach. Wer geschrieben hat, steht nicht auf der Seite.',
  mails: [
    {
      label: 'Etwas ist jetzt vorhanden',
      dazu: 'Welches Kästchen, seit wann, und die öffentliche Adresse, unter der man es sieht.',
      betreff: 'Häkchenliste: vorhanden',
      text: felder(['Bund oder Land', 'Dokument und Angabe', 'Öffentliche Adresse als Beleg', 'Seit wann']),
    },
    {
      label: 'Ein Kästchen stimmt nicht',
      dazu: 'Welches Kästchen, was daran falsch ist, und die öffentliche Adresse dazu.',
      betreff: 'Häkchenliste: stimmt nicht',
      text: felder(['Bund oder Land', 'Dokument und Angabe', 'Was nicht stimmt', 'Öffentliche Adresse als Beleg']),
    },
    {
      label: 'Rückmeldung zum Vorschlag',
      dazu: 'Welche Angaben eine Stelle heute schon liefern kann, welche nicht und warum, und was fehlt.',
      betreff: 'Vorschlag für die gemeinsame Datenstruktur',
      text: felder(['Diese Angaben gibt es bei uns schon', 'Diese können wir nicht liefern, weil', 'Das fehlt im Vorschlag', 'Das sollte anders sein']),
    },
  ],
  sonst: 'Für alles andere:',
} as const

export const VISION_ASSISTENT_DE = {
  summary: 'Mit einem KI-Assistenten weiterarbeiten',
  lead: 'Diesen Text in den Assistenten kopieren. Er öffnet dann diese Liste und fragt nach, bevor er etwas vorschlägt.',
  was: 'Text',
  kopieren: 'Text kopieren',
} as const

/** The request in the person's own voice, for one publisher; `adresse` opens its list. */
export function visionAssistentText(stelle: { key: VisionStelle; name: string }, adresse: string): string {
  const [wo, regierung, parlament] = stelle.key === 'bund' ? ['beim Bund', 'ein Ministerium', 'das Parlament'] : [`für ${stelle.name}`, 'die Landesregierung', 'den Landtag']
  return [
    `Öffne ${adresse}. Dort steht als Häkchenliste, was ${wo} schon vorhanden ist, damit man jedes Gesetz auf seinem ganzen Weg verfolgen kann, und was noch offen ist. Darunter steht ein Vorschlag für die gemeinsame Datenstruktur.`,
    `Frag mich zuerst: Arbeite ich für ${regierung}, für ${parlament}, oder will ich dort nachfragen? Und wenn ich dort arbeite: Entscheide ich, schreibe ich Texte oder mache ich Technik?`,
    'Nenne mir dann höchstens drei offene Punkte, die zu mir passen, jeden in einfachen Worten, und womit ich dabei anfange oder was ich fragen kann. Wenn etwas nicht auf der Seite steht, sag das und rate nicht.',
    'Verschicke und ändere nichts, bevor ich es gelesen und zugestimmt habe.',
  ].join('\n\n')
}
