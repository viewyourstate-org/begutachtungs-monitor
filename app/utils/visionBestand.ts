/**
 * The inventory behind the vision: what the Bund and the nine Länder publish
 * about a draft of a law, station by station, held against the page's seven
 * questions (24.12.2026). Laws only: the Verordnungen, the EU's lawmaking and
 * the Anliegen have no such inventory. The question is whether the answer is
 * published at all, as data, as a document or on a page. Whether the monitor
 * reads it is not asked here (`docs/decisions/vision.md`).
 *
 * IT IS SHOWN IN TWO PLACES, both through the checklist (`visionHaekchen.ts`):
 * most answers are its boxes, and `visionStationen.ts` counts those boxes
 * question by question for the second part. Where a document lies and since
 * when stands in an opened line of the checklist (`wo`).
 *
 * THE EVIDENCE for every answer stands in
 * `docs/research/vision-bestandsaufnahme.md`, one row per answer;
 * `tests/vision.test.ts` holds the two against each other, so a state
 * changed here without its evidence fails.
 *
 * A STATION HAS NO STATE OF ITS OWN. Until 24.12.2026 one proven gap made it
 * „teilweise", and 29 of 40 stations were: the word hid which of four to six
 * answers was missing. The licence is asked once for all stations before the
 * Gesetzblatt.
 *
 * WHAT IS A GAP: what is missing always, often, or every time in the same
 * situation (a draft that goes on as an Antrag), so that the Stelle would
 * have to change something. A slip is none: one case, or one or two of more
 * than a hundred, without a pattern. The answer then stands as given, and
 * its words name the case. Every answer's evidence names how many cases it
 * rests on: all of them where the monitor holds the whole set, else about ten
 * of different years. Where only one or two could be read, the words say so.
 * No gap either: „not found" alone, a page that answers with an error, or a
 * missing annex, since the text itself answers the question. A year a
 * register claims to begin with is opened or put down as its claim. What was
 * not checked is not on the page, so nothing there says „nicht geprüft".
 *
 * NO RANKING. The rows stand in the order of `LAND_CODES`, no row is
 * summed, and no Land is named as the bad example (`docs/decisions/framing.md`).
 *
 * German copy lives here, beside the keys, so a second language can replace
 * it without touching the page. Pure module (vitest imports it relatively).
 */
import { SOURCE_CODES, SOURCE_NAME } from '#shared/utils/laender'
import type { VisionStelle } from '#shared/utils/visionAddress'

/** The seven questions a station should answer, in the page's order. */
export const VISION_FRAGEN = {
  dokumente: 'Wo finde ich die Dokumente?',
  auffindbar: 'Bleibt alles auffindbar?',
  ereignis: 'Was ist an der Station passiert?',
  text: 'Was steht im Text?',
  zusammenhang: 'Womit hängt die Station zusammen?',
  mitreden: 'Wie kann ich mitreden?',
  lizenz: 'Darf ich die Daten weiterverwenden?',
} as const
export type VisionFrage = keyof typeof VISION_FRAGEN

/** The stations before the Gesetzblatt, which is in the RIS for all ten. What stands in which field there is the checklist's. */
export type VisionStation = 'entwurf' | 'begutachtung' | 'vorlage' | 'parlament'

/**
 * The questions that concern a station, without the licence. „Wie kann ich
 * mitreden?" asks at the Vorlage what became of the Stellungnahmen, and at
 * the parliament whether the item says that one can still comment.
 */
export const VISION_BETRIFFT = {
  entwurf: ['dokumente', 'auffindbar', 'ereignis', 'text', 'zusammenhang'],
  begutachtung: ['auffindbar', 'ereignis', 'zusammenhang', 'mitreden'],
  vorlage: ['dokumente', 'auffindbar', 'ereignis', 'text', 'zusammenhang', 'mitreden'],
  parlament: ['dokumente', 'auffindbar', 'ereignis', 'text', 'zusammenhang', 'mitreden'],
} as const satisfies Record<VisionStation, readonly VisionFrage[]>
export const VISION_STATIONEN = Object.keys(VISION_BETRIFFT) as VisionStation[]

/** An answer: published, a proven gap, or only where programs are turned away. */
export type VisionAntwort = 'ja' | 'fehlt' | 'gesperrt'

type Antworten = { [S in VisionStation]: Record<(typeof VISION_BETRIFFT)[S][number], readonly [VisionAntwort, string]> }
export interface VisionBestand {
  stationen: Antworten
  /** Of everything before the Gesetzblatt together: published for reuse all of it, or not. */
  lizenz: readonly [VisionAntwort, string]
}

const AEUSSERN = 'Bei der Vorlage steht nicht, ob man sich noch äußern kann.'
/** Known from before 15.12.2026, when the Landtag asked programs to stay out. */
const EVIDENZ = 'Steht in der Landtagsevidenz, dem Register des Landtags. Programme dürfen sie nicht lesen.'
/** Never read there. */
export const EVIDENZ_OB = 'Ob es in der Landtagsevidenz steht, dem Register des Landtags, dürfen Programme nicht nachsehen.'
/** Read there until 24.12.2026 (`closedSources.ts`): the whole host excludes programs. Its proven gaps stay gaps, since opening it would fill none. */
const KTN_WEBSITE = 'Steht auf der Website des Landes. Programme dürfen sie nicht lesen.'
const EVIDENZ_SPAETER = 'Steht einige Wochen auf der Website des Landes, danach in der Landtagsevidenz. Diese dürfen Programme nicht lesen.'

export const VISION_BESTAND: Readonly<Record<VisionStelle, VisionBestand>> = {
  bund: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Auch beim Parlament.'],
        auffindbar: ['ja', 'Im RIS seit etwa 2004.'],
        ereignis: ['ja', 'Ministerium, Titel und Beginn.'],
        text: ['ja', 'Gesetzestext, fast immer mit Erläuterungen.'],
        zusammenhang: ['ja', 'Das Vorblatt sagt fast immer, ob EU-Recht umgesetzt wird. Bei zwei von 155 Entwürfen steht nicht, um welche Richtlinie es geht.'],
      },
      begutachtung: {
        auffindbar: ['ja', 'Frist und Stellungnahmen bleiben beim Entwurf.'],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        zusammenhang: ['ja', 'Frist und Stellungnahmen stehen beim Entwurf.'],
        mitreden: ['ja', 'Formular, Frist und Stellungnahmen beim Parlament.'],
      },
      vorlage: {
        dokumente: ['ja', 'Beim Parlament und im RIS.'],
        auffindbar: ['ja', 'Beim Parlament nach Gesetzgebungsperioden geordnet.'],
        ereignis: ['ja', 'Tag des Einlangens.'],
        text: ['ja', 'Gesetzestext und Erläuterungen.'],
        zusammenhang: ['fehlt', 'Geht ein Entwurf als Antrag weiter, fehlt der Verweis. Bei zusammengelegten Entwürfen fehlt er manchmal.'],
        mitreden: ['fehlt', '107 von 119 Vorlagen sagen nicht, was sie aus der Begutachtung übernommen haben.'],
      },
      parlament: {
        dokumente: ['ja', 'Ausschussbericht, Beschluss und Stenographisches Protokoll.'],
        auffindbar: ['ja', 'Beim Parlament, nach Gesetzgebungsperioden.'],
        ereignis: ['ja', 'Tag und Abstimmung nach Klubs.'],
        text: ['fehlt', 'Zu manchen Gesetzen fehlen die Fassungen nach Ausschuss und Nationalrat.'],
        zusammenhang: ['ja', 'Alle Stationen stehen auf der Seite der Vorlage.'],
        mitreden: ['ja', 'Ein Formular für Stellungnahmen, solange das Parlament berät.'],
      },
    },
    lizenz: ['fehlt', 'Das RIS und die Listen des Parlaments sind frei (CC BY 4.0). Für die Daten der Begutachtung gibt es keine Lizenz.'],
  },
  bgld: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Im Archiv des Landes, mindestens seit 2018.'],
        auffindbar: ['ja', 'Seit 2007.'],
        ereignis: ['fehlt', 'Der Beginn fehlt.'],
        text: ['ja', 'Als PDF.'],
        zusammenhang: ['ja', 'Das Vorblatt nennt das EU-Recht, das umgesetzt wird.'],
      },
      begutachtung: {
        auffindbar: ['ja', 'Fristende und Stellungnahmen bleiben im Archiv.'],
        ereignis: ['fehlt', 'Das Ende der Frist steht da, der Beginn nicht.'],
        zusammenhang: ['ja', 'Die Stellungnahmen stehen beim Entwurf.'],
        mitreden: ['ja', 'Adresse und Frist auf der Website des Landes, Stellungnahmen nach Fristende.'],
      },
      vorlage: {
        dokumente: ['ja', 'Als PDF im Register des Landtags.'],
        auffindbar: ['ja', 'Dort seit 2005 aufgelistet, nach Gesetzgebungsperioden.'],
        ereignis: ['ja', 'Ein Verlauf mit Tagen.'],
        text: ['ja', 'Als PDF, mit Erläuterungen.'],
        zusammenhang: ['fehlt', 'Kein Verweis auf den Entwurf.'],
        mitreden: ['fehlt', 'Keine der letzten zehn Vorlagen mit Stellungnahmen erwähnt die Begutachtung.'],
      },
      parlament: {
        dokumente: ['ja', 'Ausschussbericht und Wortprotokoll.'],
        auffindbar: ['ja', 'Im Register des Landtags aufgelistet, seit 2005 nach Gesetzgebungsperioden.'],
        ereignis: ['ja', 'Tag und Abstimmung nach Klubs.'],
        text: ['fehlt', 'Bei manchen Beschlüssen fehlt der beschlossene Text.'],
        zusammenhang: ['ja', 'Vorlage, Ausschuss und Beschluss stehen auf einer Seite.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: ['fehlt', 'Auf den Seiten von Land und Landtag steht keine Lizenz. Auf data.gv.at tragen einzelne Entwürfe CC BY 4.0.'],
  },
  ktn: {
    stationen: {
      entwurf: {
        dokumente: ['gesperrt', KTN_WEBSITE],
        auffindbar: ['gesperrt', KTN_WEBSITE],
        ereignis: ['fehlt', 'Der Beginn fehlt.'],
        text: ['gesperrt', KTN_WEBSITE],
        zusammenhang: ['gesperrt', KTN_WEBSITE],
      },
      begutachtung: {
        auffindbar: ['fehlt', 'Die Entwürfe bleiben, aber bei den meisten verschwindet das Ende der Frist, sobald sie vorbei ist.'],
        ereignis: ['fehlt', 'Der Beginn der Frist fehlt.'],
        zusammenhang: ['gesperrt', KTN_WEBSITE],
        mitreden: ['gesperrt', 'Adresse und Frist stehen auf der Website des Landes. Programme dürfen sie nicht lesen.'],
      },
      vorlage: {
        dokumente: ['gesperrt', KTN_WEBSITE],
        auffindbar: ['gesperrt', KTN_WEBSITE],
        ereignis: ['gesperrt', KTN_WEBSITE],
        text: ['gesperrt', KTN_WEBSITE],
        zusammenhang: ['fehlt', 'Die Vorlage nennt den Entwurf nicht, nur die Aktenzahl im Dateinamen ist bei beiden dieselbe. Auf data.gv.at stehen sie seit September 2025 oft in einem Eintrag.'],
        mitreden: ['fehlt', 'Drei der letzten zehn Vorlagen mit Stellungnahmen sagen zu einzelnen Bestimmungen, was die Begutachtung ergab.'],
      },
      parlament: {
        dokumente: ['gesperrt', 'Die Protokolle stehen auf Seiten, die Programme nicht lesen dürfen.'],
        auffindbar: ['gesperrt', KTN_WEBSITE],
        ereignis: ['gesperrt', 'Der Tag des Beschlusses steht da. Ob die Protokolle die Abstimmung nennen, darf ein Programm nicht nachsehen.'],
        text: ['gesperrt', KTN_WEBSITE],
        zusammenhang: ['gesperrt', KTN_WEBSITE],
        mitreden: ['fehlt', 'Auf den Seiten der Beschlüsse steht nicht, ob man sich noch äußern kann.'],
      },
    },
    lizenz: ['fehlt', 'Laut Website des Landes darf man ihre Inhalte nur mit schriftlicher Genehmigung weiterverwenden. Auf data.gv.at tragen aber die Einträge zu 38 Gesetzen seit September 2025 CC BY 4.0.'],
  },
  noe: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Nur solange die Frist läuft (an zwei Gesetzen gelesen).'],
        auffindbar: ['fehlt', 'Mit dem Ende der Frist geht der Entwurf vom Netz. Oft steht er später wieder bei der Vorlage, in einer „Synopse“.'],
        ereignis: ['fehlt', 'Der Beginn fehlt.'],
        text: ['ja', 'Als PDF.'],
        zusammenhang: ['ja', 'Der Gesetzestext nennt das EU-Recht, das umgesetzt wird.'],
      },
      begutachtung: {
        auffindbar: ['fehlt', 'Die Frist verschwindet mit dem Entwurf.'],
        ereignis: ['fehlt', 'Das Ende der Frist steht da, der Beginn nicht.'],
        zusammenhang: ['fehlt', 'Die Stellungnahmen stehen beim Landtag, ohne Verweis vom Entwurf.'],
        mitreden: ['ja', 'Adresse und Frist auf der Website des Landes, die Stellungnahmen beim Landtag.'],
      },
      vorlage: {
        dokumente: ['ja', 'Im Register des Landtags.'],
        auffindbar: ['ja', 'Dort mindestens seit 1954.'],
        ereignis: ['ja', 'Ein Verlauf mit Tagen.'],
        text: ['ja', 'Als PDF.'],
        zusammenhang: ['fehlt', 'Meist liegt eine „Synopse“ bei, doch nicht jede enthält den Entwurf: Bei der Novelle der Bauordnung von 2025 stehen darin nur die Stellungnahmen.'],
        mitreden: ['fehlt', 'Die „Synopse“ gibt die Stellungnahmen wieder. Was daraus wurde, steht nicht immer dabei.'],
      },
      parlament: {
        dokumente: ['ja', 'Ausschussantrag, Beschluss und Sitzungsbericht.'],
        auffindbar: ['ja', 'Im Register des Landtags, mindestens seit 1954.'],
        ereignis: ['ja', 'Tag und Abstimmung nach Klubs.'],
        text: ['ja', 'Der beschlossene Text als PDF.'],
        zusammenhang: ['ja', 'Vorlage, Ausschuss, Beschluss und Gesetzblatt stehen auf einer Seite.'],
        mitreden: ['fehlt', 'Bei der Vorlage steht nicht, ob man sich noch äußern kann. Der letzte Tag, an dem Bürger und Gemeinden gegen den Beschluss Einspruch erheben können, steht dort.'],
      },
    },
    lizenz: ['fehlt', 'Die Inhalte darf man nur mit schriftlicher Genehmigung weiterverwenden.'],
  },
  ooe: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Vom Land verlinkt.'],
        auffindbar: ['ja', 'Seit 2020.'],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        text: ['ja', 'Als PDF.'],
        zusammenhang: ['ja', 'Ein eigener Abschnitt nennt das EU-Recht, das umgesetzt wird.'],
      },
      begutachtung: {
        auffindbar: ['ja', 'Frist und Stellungnahmen bleiben beim Entwurf.'],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        zusammenhang: ['ja', 'Alles steht auf der Seite des Entwurfs.'],
        mitreden: ['ja', '„Stellungnahme abgeben“ beim Entwurf. Die Stellungnahmen erscheinen mit der Vorlage.'],
      },
      vorlage: {
        dokumente: ['ja', 'Beim Entwurf, im Register des Landtags.'],
        auffindbar: ['ja', 'Dort nach Angabe des Landtags seit Oktober 1997.'],
        ereignis: ['ja', 'Tag des Einlangens.'],
        text: ['ja', 'Als PDF.'],
        zusammenhang: ['ja', 'Entwurf und Vorlage stehen auf derselben Seite.'],
        mitreden: ['fehlt', '16 von 25 Vorlagen, die wir gelesen haben, erwähnen die Begutachtung nicht.'],
      },
      parlament: {
        dokumente: ['ja', 'Ausschussbericht und Wortprotokoll.'],
        auffindbar: ['ja', 'Im Register des Landtags, nach dessen Angabe seit Oktober 1997.'],
        ereignis: ['ja', 'Tag und Abstimmung, meist nach Klubs.'],
        text: ['fehlt', 'Der Ausschussbericht enthält den Gesetzestext. Ändert der Landtag ihn danach noch, zeigt erst das Gesetzblatt den beschlossenen Text.'],
        zusammenhang: ['ja', 'Alle Stationen stehen auf einer Seite, auch das Gesetzblatt. Bei einem von zwölf Gesetzen, die wir gelesen haben, fehlt dort der Ausschussbericht.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: ['fehlt', 'Das Land erlaubt die Weiterverwendung, wenn man die Quelle nennt, und das Register des Landtags verlinkt diese Bedingungen. Ausgenommen sind Rechte Dritter, nach unserer Lesart also auch die an Stellungnahmen.'],
  },
  sbg: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Dort stehen Entwürfe mindestens ab 2017.'],
        auffindbar: ['ja', 'Seit 2004.'],
        ereignis: ['ja', 'Titel und Beginn.'],
        text: ['ja', 'Als PDF, teils mit Textgegenüberstellung.'],
        zusammenhang: ['ja', 'Ein eigener Abschnitt nennt das EU-Recht, das umgesetzt wird.'],
      },
      begutachtung: {
        auffindbar: ['fehlt', 'Der Entwurf bleibt, aber das Ende der Frist verschwindet, sobald sie vorbei ist.'],
        ereignis: ['ja', 'Beginn der Frist, und solange sie läuft auch das Ende.'],
        zusammenhang: ['ja', 'Die Stellungnahmen stehen beim Entwurf.'],
        mitreden: ['ja', 'Adresse und Frist auf der Website des Landes, dazu die Stellungnahmen, soweit ihre Veröffentlichung erlaubt wurde.'],
      },
      vorlage: {
        dokumente: ['ja', 'Im Register des Landtags, mit Text und PDF.'],
        auffindbar: ['ja', 'Dort nach Angabe des Landtags seit Mai 1994.'],
        ereignis: ['fehlt', 'Das Register nennt einen Tag, sagt aber nicht, wofür er steht. Bei rund der Hälfte der Vorlagen ist es der Tag des Ausschussberichts.'],
        text: ['ja', 'Voller Text im Register, dazu das PDF.'],
        zusammenhang: ['fehlt', 'Nur einzelne Vorlagen nennen die Adresse der Stellungnahmen zum Entwurf.'],
        mitreden: ['ja', 'Jede Vorlage, die wir einem Entwurf zuordnen konnten, beschreibt in einem eigenen Abschnitt das Ergebnis der Begutachtung.'],
      },
      parlament: {
        dokumente: ['ja', 'Ausschussbericht und Sitzungsprotokoll.'],
        auffindbar: ['ja', 'Im Register des Landtags. Nach dessen Angabe reicht es bis Mai 1994 zurück.'],
        ereignis: ['ja', 'Tag und Abstimmung nach Klubs.'],
        text: ['fehlt', 'Der Ausschussbericht verweist auf die Vorlage und nennt höchstens Änderungen. Den ganzen beschlossenen Text zeigt erst das Gesetzblatt.'],
        zusammenhang: ['ja', 'Der Ausschussbericht nennt die Nummer der Vorlage.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: ['fehlt', 'Nicht angegeben, auch nicht bei den Einträgen des Landes auf data.gv.at. Ein Landesgesetz erlaubt die Weiterverwendung nach unserer Lesart grundsätzlich, aber bei den Dokumenten steht das nicht.'],
  },
  stmk: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Dort stehen Entwürfe mindestens ab 2017, außerdem auf der Website des Landes.'],
        auffindbar: ['ja', 'Nach Angabe des Landes seit November 2000.'],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        text: ['ja', 'Als PDF.'],
        zusammenhang: ['ja', 'Die Folgenabschätzung nennt das EU-Recht, das umgesetzt wird.'],
      },
      begutachtung: {
        auffindbar: ['ja', 'Frist und Stellungnahmen bleiben beim Entwurf.'],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        zusammenhang: ['ja', 'Die Stellungnahmen stehen beim Entwurf.'],
        mitreden: ['ja', 'Ein Schreiben nennt Adresse und Frist und dass jede Person Stellung nehmen kann.'],
      },
      vorlage: {
        dokumente: ['ja', 'Im Register des Landtags.'],
        auffindbar: ['ja', 'Dort mindestens seit Juni 2015.'],
        ereignis: ['ja', 'Tag der Einbringung.'],
        text: ['ja', 'Als Word-Dokument.'],
        zusammenhang: ['fehlt', 'Entwurf und Vorlage nennen einander nicht.'],
        mitreden: ['fehlt', 'Keine der letzten zehn Vorlagen mit Stellungnahmen erwähnt die Begutachtung. Die davor geht auf Einwände ein (EZ 1036/1).'],
      },
      parlament: {
        dokumente: ['ja', 'Ausschussbericht, Beschluss und Stenographisches Protokoll.'],
        auffindbar: ['ja', 'Im Register des Landtags, mindestens seit Juni 2015.'],
        ereignis: ['ja', 'Tag und Abstimmung nach Klubs.'],
        text: ['ja', 'Dem Beschluss liegt der beschlossene Text bei. Bei einem von 17 Beschlüssen, die wir gelesen haben, fehlt er.'],
        zusammenhang: ['ja', 'Vorlage, Bericht und Beschluss tragen dieselbe Nummer.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: ['fehlt', 'Laut Website des Landes braucht jede Nutzung dessen Zustimmung. Der Landtag gibt seine öffentlichen Dokumente auf data.gv.at unter CC BY 4.0 frei.'],
  },
  t: {
    stationen: {
      entwurf: {
        dokumente: ['gesperrt', EVIDENZ],
        auffindbar: ['gesperrt', EVIDENZ_SPAETER],
        ereignis: ['ja', 'Titel, Beginn und Ende der Frist.'],
        text: ['gesperrt', EVIDENZ],
        zusammenhang: ['gesperrt', EVIDENZ],
      },
      begutachtung: {
        auffindbar: ['gesperrt', EVIDENZ_SPAETER],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        zusammenhang: ['gesperrt', EVIDENZ],
        mitreden: ['gesperrt', 'Die Adresse steht auf der Website des Landes, die Stellungnahmen in der Landtagsevidenz. Programme dürfen sie nicht lesen.'],
      },
      vorlage: {
        dokumente: ['gesperrt', EVIDENZ],
        auffindbar: ['gesperrt', EVIDENZ_OB],
        ereignis: ['gesperrt', EVIDENZ_OB],
        text: ['gesperrt', EVIDENZ],
        zusammenhang: ['gesperrt', EVIDENZ],
        mitreden: ['gesperrt', EVIDENZ_OB],
      },
      parlament: {
        dokumente: ['gesperrt', EVIDENZ],
        auffindbar: ['gesperrt', EVIDENZ_OB],
        ereignis: ['gesperrt', 'Die Landtagsevidenz, das Register des Landtags, nennt die Abstimmung im Ausschuss. Ob auch die im Landtag dort steht, dürfen Programme nicht nachsehen.'],
        text: ['gesperrt', EVIDENZ],
        zusammenhang: ['gesperrt', EVIDENZ],
        mitreden: ['gesperrt', EVIDENZ_OB],
      },
    },
    lizenz: ['fehlt', 'Laut Website des Landes darf man ihre Inhalte nur auf Antrag weiterverwenden. Auf data.gv.at trägt der Eintrag zur Landtagsevidenz CC BY 4.0.'],
  },
  vbg: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Eine Seite je Gesetzesvorhaben.'],
        auffindbar: ['fehlt', 'Die Liste führt nur laufende und kürzlich abgeschlossene Vorhaben. Das Gesetz zur Energiewende von 2025 steht nicht mehr darauf.'],
        ereignis: ['fehlt', 'Der Beginn fehlt.'],
        text: ['ja', 'Als PDF, die Änderungen sind farbig markiert.'],
        zusammenhang: ['ja', 'Ein eigener Abschnitt nennt das EU-Recht, das umgesetzt wird.'],
      },
      begutachtung: {
        auffindbar: ['fehlt', 'Frist und Stellungnahmen stehen auf der Seite des Vorhabens, auffindbar nur so lange wie der Entwurf.'],
        ereignis: ['fehlt', 'Das Ende der Frist steht da, der Beginn nicht.'],
        zusammenhang: ['ja', 'Die Stellungnahmen stehen auf der Seite des Vorhabens.'],
        mitreden: ['ja', 'Adresse, Formular und Frist, die Stellungnahmen auf der Seite des Vorhabens.'],
      },
      vorlage: {
        dokumente: ['ja', 'Auf der Seite des Vorhabens.'],
        auffindbar: ['ja', 'Auch im Informationssystem des Landtags, nach Jahren.'],
        ereignis: ['ja', 'Eingelangt, zugewiesen, behandelt, je mit Tag (an einer Vorlage gelesen).'],
        text: ['ja', 'Als PDF.'],
        zusammenhang: ['ja', 'Entwurf und Vorlage stehen auf derselben Seite.'],
        mitreden: ['fehlt', 'Eine der letzten zehn Vorlagen mit Stellungnahmen sagt, was die Begutachtung ergab. Neun erwähnen sie nicht.'],
      },
      parlament: {
        dokumente: ['fehlt', 'Bei Gesetzen steht kein Ausschussbericht. Die Protokolle reichen im Informationssystem bis Juni 2023.'],
        auffindbar: ['ja', 'Im Informationssystem des Landtags, nach Jahren.'],
        ereignis: ['fehlt', 'Der Tag und „Angenommen“ stehen da, die Abstimmung nicht.'],
        text: ['ja', 'Der beschlossene Text als PDF.'],
        zusammenhang: ['ja', 'Vorlage, Beschluss und Gesetzblatt stehen auf der Seite des Vorhabens.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: ['fehlt', 'Auf den Seiten selbst steht keine Lizenz. Auf data.gv.at tragen die Liste der Gesetzesvorhaben und die Dokumente des Landtags CC BY 4.0.'],
  },
  w: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Auf der Seite der Stadt.'],
        auffindbar: ['fehlt', 'Mit dem Beschluss geht der Entwurf vom Netz, spätestens nach einem Jahr.'],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        text: ['ja', 'Als PDF, mit Textgegenüberstellung.'],
        zusammenhang: ['ja', 'Das Vorblatt hat einen eigenen Abschnitt zum EU-Recht.'],
      },
      begutachtung: {
        auffindbar: ['fehlt', 'Frist und Stellungnahmen verschwinden mit dem Entwurf.'],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        zusammenhang: ['ja', 'Die Stellungnahmen stehen beim Entwurf.'],
        mitreden: ['ja', 'Adresse, Frist und Stellungnahmen auf der Seite der Stadt.'],
      },
      vorlage: {
        dokumente: ['ja', 'In der Infodat, dem Register des Landtags, als PDF.'],
        auffindbar: ['ja', 'Dort seit 1973.'],
        ereignis: ['fehlt', 'Der Tag der Einbringung fehlt.'],
        text: ['ja', 'Als PDF, fast immer mit Textgegenüberstellung.'],
        zusammenhang: ['fehlt', 'Kein Verweis auf den Entwurf.'],
        mitreden: ['fehlt', 'Keine der acht Vorlagen, die wir gelesen haben, erwähnt die Begutachtung.'],
      },
      parlament: {
        dokumente: ['fehlt', 'Die Protokolle sind da. Ein Ausschussbericht steht bei keinem der 14 Gesetze, die wir gelesen haben.'],
        auffindbar: ['ja', 'In der Infodat, seit 1973.'],
        ereignis: ['ja', 'Tag und Abstimmung nach Klubs.'],
        text: ['fehlt', 'Da sind nur die Vorlage und Abänderungsanträge, kein beschlossener Text. Den zeigt erst das Gesetzblatt.'],
        zusammenhang: ['ja', 'Der Eintrag nennt Nummer und Tag des Gesetzblatts.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: ['fehlt', 'Die Seite der Stadt trägt CC BY 4.0, aber ob das für die Entwürfe und Stellungnahmen darauf gilt, sagt sie nicht. Die Infodat, das Register des Landtags, nennt keine Lizenz.'],
  },
}

/** The ten in the page's order: the Bund, then the Länder. */
export const VISION_STELLEN: readonly { key: VisionStelle; name: string }[] = SOURCE_CODES.map((key) => ({ key, name: SOURCE_NAME[key] }))

export interface VisionAntwortZeile { frage: VisionFrage; stand: VisionAntwort; worte: string }

/** A station's answers in the order of the questions. */
export function visionAntworten(stelle: VisionStelle, station: VisionStation): VisionAntwortZeile[] {
  const antworten = VISION_BESTAND[stelle].stationen[station] as Partial<Record<VisionFrage, readonly [VisionAntwort, string]>>
  return VISION_BETRIFFT[station].map((frage) => {
    const [stand, worte] = antworten[frage]!
    return { frage, stand, worte }
  })
}

/** How many of the ten have a proven gap at this station and question. */
export function visionLuecken(station: VisionStation, frage: VisionFrage): number {
  return VISION_STELLEN.filter(({ key }) => visionAntworten(key, station).some((a) => a.frage === frage && a.stand === 'fehlt')).length
}
