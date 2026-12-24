/**
 * The overview of `/vision`: what the Bund and the nine Länder publish
 * about a draft of a law, station by station, held against the page's seven
 * questions (24.12.2026). Laws only, no Verordnungen; the question is
 * whether the answer is published at all, as data, as a document or on a
 * page. Whether the monitor reads it is not asked here
 * (`docs/decisions/vision.md`).
 *
 * THE EVIDENCE for every answer stands in
 * `docs/research/vision-bestandsaufnahme.md`, one row per answer;
 * `tests/vision.test.ts` holds the two against each other, so a state
 * changed here without its evidence fails.
 *
 * THE RULE OF A STATION'S STATE (`visionStand`): every question answered is
 * „alles veröffentlicht"; one proven gap makes it „teilweise"; nothing
 * answered is „fehlt"; no gap proven, but an answer only where programs are
 * turned away, is „gesperrt". The licence counts for itself and never for a
 * station.
 *
 * WHAT IS A GAP: what is missing always, often, or every time in the same
 * situation (a draft that goes on as an Antrag), so that the Stelle would
 * have to change something. A slip is none: one case, or one or two of more
 * than a hundred, without a pattern. The answer then stands as given, and
 * its words name the case. Every answer's evidence names how many cases it
 * rests on, and where they were one or two the words say so.
 *
 * NO RANKING. The rows stand in the order of `LAND_CODES`, no row is
 * summed, and no Land is named as the bad example (`docs/decisions/framing.md`).
 *
 * German copy lives here, beside the keys, so a second language can replace
 * it without touching the page. Pure module (vitest imports it relatively).
 */
import { LAND_CODES, LAND_NAME } from '#shared/utils/laender'
import type { VisionStelle } from '#shared/utils/visionAddress'

/** The seven questions a station should answer, in the page's order. The key is also the row's anchor and its `?frage=`. */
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

/** The stations before the Gesetzblatt, which is in RIS for all ten and needs no inventory. */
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
/** A station's state, by the rule above. */
export type VisionStand = VisionAntwort | 'teils'

type Antworten = { [S in VisionStation]: Record<(typeof VISION_BETRIFFT)[S][number], readonly [VisionAntwort, string]> }
export interface VisionBestand {
  stationen: Antworten
  /** Before the Gesetzblatt. `label`: the state in words where „nur für einen Teil oder unklar" would not fit. */
  lizenz: { stand: 'ja' | 'teils' | 'fehlt'; worte: string; label?: string }
}

const AEUSSERN = 'Beim Gegenstand steht nicht, ob man sich noch äußern kann.'
const EVIDENZ = 'Steht allenfalls in der Landtagsevidenz, dem Verzeichnis des Landtags. Programme dürfen sie nicht lesen.'
const EVIDENZ_SPAETER = 'Auf der Website des Landes einige Wochen, danach in der Landtagsevidenz. Programme dürfen sie nicht lesen.'

export const VISION_BESTAND: Readonly<Record<VisionStelle, VisionBestand>> = {
  bund: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Beim Parlament, fast immer auch im RIS.'],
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
        auffindbar: ['ja', 'Beim Parlament, nach Gesetzgebungsperioden.'],
        ereignis: ['ja', 'Tag des Einlangens.'],
        text: ['ja', 'Gesetzestext und Erläuterungen.'],
        zusammenhang: ['fehlt', 'Geht ein Entwurf als Antrag weiter, fehlt der Verweis. Bei zusammengelegten Entwürfen fehlt er manchmal.'],
        mitreden: ['fehlt', '105 von 119 Vorlagen sagen nicht, was sie aus der Begutachtung übernommen haben.'],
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
    lizenz: { stand: 'teils', worte: 'Das RIS und die Listen des Parlaments sind frei (CC BY 4.0). Für die Daten der Begutachtung gibt es keine Lizenz.' },
  },
  bgld: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Im Archiv des Landes.'],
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
        auffindbar: ['ja', 'Im Register des Landtags aufgelistet, seit 2005 nach Gesetzgebungsperioden.'],
        ereignis: ['ja', 'Ein Verlauf mit Tagen.'],
        text: ['ja', 'Als PDF, mit Erläuterungen.'],
        zusammenhang: ['fehlt', 'Kein Verweis auf den Entwurf.'],
        mitreden: ['fehlt', 'Keine der 14 Vorlagen, die wir gelesen haben, erwähnt die Begutachtung.'],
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
    lizenz: { stand: 'teils', worte: 'Auf data.gv.at tragen einzelne Entwürfe CC BY 4.0. Auf den Seiten von Land und Landtag steht keine Lizenz.' },
  },
  ktn: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Auf der Website des Landes, fast immer mit Erläuterungen.'],
        auffindbar: ['ja', 'Seit 2021, nach Jahren.'],
        ereignis: ['fehlt', 'Der Beginn fehlt.'],
        text: ['ja', 'Als PDF, meist mit Textgegenüberstellung.'],
        zusammenhang: ['ja', 'Die Erläuterungen nennen das EU-Recht, das umgesetzt wird.'],
      },
      begutachtung: {
        auffindbar: ['fehlt', 'Das Ende der Frist verschwindet, sobald sie vorbei ist.'],
        ereignis: ['fehlt', 'Der Beginn der Frist fehlt.'],
        zusammenhang: ['ja', 'Die Stellungnahmen stehen beim Entwurf.'],
        mitreden: ['ja', 'Adresse und Frist auf der Website des Landes, Stellungnahmen nach Fristende.'],
      },
      vorlage: {
        dokumente: ['ja', 'Auf der Website des Landes.'],
        auffindbar: ['ja', 'Nach Jahren, wie die Entwürfe.'],
        ereignis: ['ja', 'Tag der Regierungssitzung.'],
        text: ['ja', 'Als PDF, meist mit Textgegenüberstellung.'],
        zusammenhang: ['fehlt', 'Die Vorlage selbst nennt den Entwurf nicht. Auf data.gv.at stehen beide seit September 2025 oft in einem Eintrag.'],
        mitreden: ['fehlt', 'Von drei Vorlagen, die wir gelesen haben, sagt eine zu einer einzelnen Bestimmung, was die Begutachtung ergab. Zwei sagen dazu nichts.'],
      },
      parlament: {
        dokumente: ['gesperrt', 'Die Protokolle stehen auf Seiten, die Programme nicht lesen dürfen.'],
        auffindbar: ['ja', 'Die Beschlüsse seit 2021, nach Jahren.'],
        ereignis: ['gesperrt', 'Der Tag steht da. Ob die Protokolle die Abstimmung nennen, darf ein Programm nicht nachsehen.'],
        text: ['ja', 'Der beschlossene Text als PDF.'],
        zusammenhang: ['ja', 'Jeder Beschluss verlinkt seine Vorlage.'],
        mitreden: ['fehlt', 'Auf den Seiten der Beschlüsse steht nicht, ob man sich noch äußern kann.'],
      },
    },
    lizenz: { stand: 'teils', worte: 'Auf data.gv.at tragen die Einträge zu 38 Gesetzen seit September 2025 CC BY 4.0. Laut Website des Landes darf man nur mit schriftlicher Genehmigung weiterverwenden.' },
  },
  noe: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Auf der Website des Landes, solange die Frist läuft (an zwei Gesetzen gelesen).'],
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
        auffindbar: ['ja', 'Im Register des Landtags, mindestens seit 1954.'],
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
        mitreden: ['fehlt', 'Beim Gegenstand steht nicht, ob man sich noch äußern kann. Der letzte Tag für einen Einspruch gegen den Beschluss steht dort.'],
      },
    },
    lizenz: { stand: 'fehlt', worte: 'Weiterverwenden darf man nur mit schriftlicher Genehmigung.', label: 'nur mit Genehmigung' },
  },
  ooe: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Im Verzeichnis des Landtags, vom Land verlinkt.'],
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
        dokumente: ['ja', 'Beim Entwurf, im Verzeichnis des Landtags.'],
        auffindbar: ['ja', 'Seit 2020, wie die Entwürfe.'],
        ereignis: ['ja', 'Tag des Einlangens.'],
        text: ['ja', 'Als PDF.'],
        zusammenhang: ['ja', 'Entwurf und Vorlage stehen auf einer Seite.'],
        mitreden: ['fehlt', '16 von 25 Vorlagen, die wir gelesen haben, erwähnen die Begutachtung nicht.'],
      },
      parlament: {
        dokumente: ['ja', 'Ausschussbericht und Wortprotokoll.'],
        auffindbar: ['ja', 'Seit 2020, wie die Entwürfe.'],
        ereignis: ['ja', 'Tag und Abstimmung, meist nach Klubs.'],
        text: ['fehlt', 'Der Ausschussbericht enthält den Gesetzestext. Ändert der Landtag ihn danach noch, zeigt erst das Gesetzblatt den beschlossenen Text.'],
        zusammenhang: ['ja', 'Alle Stationen stehen auf einer Seite, auch das Gesetzblatt. Bei einem von zwölf Gesetzen, die wir gelesen haben, fehlt dort der Ausschussbericht.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: { stand: 'teils', worte: 'Das Land erlaubt die Weiterverwendung seiner Seiten, wenn man die Quelle nennt. Ob das auch für das Verzeichnis des Landtags gilt, sagt es nicht.' },
  },
  sbg: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Auf der Website des Landes.'],
        auffindbar: ['ja', 'Seit 2004.'],
        ereignis: ['ja', 'Titel und Beginn.'],
        text: ['ja', 'Als PDF, teils mit Textgegenüberstellung.'],
        zusammenhang: ['ja', 'Ein eigener Abschnitt nennt das EU-Recht, das umgesetzt wird.'],
      },
      begutachtung: {
        auffindbar: ['fehlt', 'Ist die Frist vorbei, steht nur noch ihr Beginn da.'],
        ereignis: ['ja', 'Beginn und Ende der Frist, solange sie läuft.'],
        zusammenhang: ['ja', 'Die Stellungnahmen stehen beim Entwurf.'],
        mitreden: ['ja', 'Adresse und Frist auf der Website des Landes, dazu die Stellungnahmen, soweit ihre Veröffentlichung erlaubt wurde.'],
      },
      vorlage: {
        dokumente: ['ja', 'Im Register des Landtags, mit Text und PDF.'],
        auffindbar: ['ja', 'Im Register des Landtags, nach dessen Angabe seit Mai 1994.'],
        ereignis: ['fehlt', 'Das Register nennt einen Tag, sagt aber nicht, wofür er steht. Bei rund der Hälfte der Vorlagen ist es der Tag des Ausschussberichts.'],
        text: ['ja', 'Voller Text im Register, dazu das PDF.'],
        zusammenhang: ['fehlt', 'Nur einzelne Vorlagen nennen die Adresse der Stellungnahmen zum Entwurf.'],
        mitreden: ['ja', 'Ein eigener Abschnitt beschreibt das Ergebnis der Begutachtung.'],
      },
      parlament: {
        dokumente: ['ja', 'Ausschussbericht und Sitzungsprotokoll.'],
        auffindbar: ['ja', 'Im Register des Landtags, nach dessen Angabe seit Mai 1994.'],
        ereignis: ['ja', 'Tag und Abstimmung nach Klubs.'],
        text: ['fehlt', 'Der Ausschussbericht enthält nur seine Änderungen. Den beschlossenen Text zeigt erst das Gesetzblatt.'],
        zusammenhang: ['ja', 'Der Ausschussbericht nennt die Nummer der Vorlage.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: { stand: 'fehlt', worte: 'Nicht angegeben, auch nicht bei den Einträgen des Landes auf data.gv.at. Ein Landesgesetz erlaubt die Weiterverwendung grundsätzlich.', label: 'nicht angegeben' },
  },
  stmk: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Im Verzeichnis des Landtags und auf der Website des Landes.'],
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
        dokumente: ['ja', 'Im Verzeichnis des Landtags.'],
        auffindbar: ['ja', 'Im Verzeichnis des Landtags, mindestens seit Juni 2015.'],
        ereignis: ['ja', 'Tag der Einbringung.'],
        text: ['ja', 'Als Word-Dokument.'],
        zusammenhang: ['fehlt', 'Entwurf und Vorlage nennen einander nicht.'],
        mitreden: ['fehlt', 'Von zehn Vorlagen, zu denen es Stellungnahmen gab, geht eine auf einen Einwand ein. Neun erwähnen die Begutachtung nicht.'],
      },
      parlament: {
        dokumente: ['ja', 'Ausschussbericht, Beschluss und Stenographisches Protokoll.'],
        auffindbar: ['ja', 'Im Verzeichnis des Landtags, mindestens seit Juni 2015.'],
        ereignis: ['ja', 'Tag und Abstimmung nach Klubs.'],
        text: ['ja', 'Dem Beschluss liegt der beschlossene Text bei. Bei einem von 17 Beschlüssen, die wir gelesen haben, fehlt er.'],
        zusammenhang: ['ja', 'Vorlage, Bericht und Beschluss tragen dieselbe Nummer.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: { stand: 'teils', worte: 'Auf data.gv.at gibt der Landtag seine öffentlichen Dokumente unter CC BY 4.0 frei. Auf der Website des Landes braucht jede Nutzung dessen Zustimmung.' },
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
        auffindbar: ['gesperrt', EVIDENZ],
        ereignis: ['gesperrt', EVIDENZ],
        text: ['gesperrt', EVIDENZ],
        zusammenhang: ['gesperrt', EVIDENZ],
        mitreden: ['gesperrt', EVIDENZ],
      },
      parlament: {
        dokumente: ['gesperrt', EVIDENZ],
        auffindbar: ['gesperrt', EVIDENZ],
        ereignis: ['gesperrt', EVIDENZ],
        text: ['gesperrt', EVIDENZ],
        zusammenhang: ['gesperrt', EVIDENZ],
        mitreden: ['gesperrt', EVIDENZ],
      },
    },
    lizenz: { stand: 'teils', worte: 'Auf data.gv.at trägt der Eintrag zur Landtagsevidenz CC BY 4.0. Laut Website des Landes darf man nur auf Antrag weiterverwenden.' },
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
        auffindbar: ['ja', 'Im Informationssystem des Landtags, nach Jahren.'],
        ereignis: ['ja', 'Eingelangt, zugewiesen, behandelt, je mit Tag (an einer Vorlage gelesen).'],
        text: ['ja', 'Als PDF.'],
        zusammenhang: ['ja', 'Entwurf und Vorlage stehen auf derselben Seite.'],
        mitreden: ['fehlt', 'Von zehn Vorlagen, zu denen es Stellungnahmen gab, sagt eine, was die Begutachtung ergab. Neun erwähnen sie nicht.'],
      },
      parlament: {
        dokumente: ['fehlt', 'Kein Ausschussbericht zu Gesetzen. Die Protokolle reichen im Informationssystem bis Juni 2023.'],
        auffindbar: ['ja', 'Im Informationssystem des Landtags, nach Jahren.'],
        ereignis: ['fehlt', 'Der Tag und „Angenommen“ stehen da, die Abstimmung nicht.'],
        text: ['ja', 'Der beschlossene Text als PDF.'],
        zusammenhang: ['ja', 'Vorlage, Beschluss und Gesetzblatt stehen auf der Seite des Vorhabens.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: { stand: 'teils', worte: 'Auf data.gv.at tragen die Liste der Gesetzesvorhaben und die Dokumente des Landtags CC BY 4.0. Auf den Seiten selbst steht davon nichts.' },
  },
  w: {
    stationen: {
      entwurf: {
        dokumente: ['ja', 'Auf der Seite der Stadt.'],
        auffindbar: ['fehlt', 'Mit dem Beschluss geht der Entwurf vom Netz, spätestens nach einem Jahr.'],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        text: ['ja', 'Als PDF, mit Textgegenüberstellung.'],
        zusammenhang: ['ja', 'Das Vorblatt nennt das EU-Recht, das umgesetzt wird.'],
      },
      begutachtung: {
        auffindbar: ['fehlt', 'Frist und Stellungnahmen verschwinden mit dem Entwurf.'],
        ereignis: ['ja', 'Beginn und Ende der Frist.'],
        zusammenhang: ['ja', 'Die Stellungnahmen stehen beim Entwurf.'],
        mitreden: ['ja', 'Adresse, Frist und Stellungnahmen auf der Seite der Stadt.'],
      },
      vorlage: {
        dokumente: ['ja', 'In der Infodat, dem Verzeichnis der Stadt, als PDF.'],
        auffindbar: ['ja', 'In der Infodat, seit 1973.'],
        ereignis: ['fehlt', 'Der Tag der Einbringung fehlt.'],
        text: ['ja', 'Als PDF, fast immer mit Textgegenüberstellung.'],
        zusammenhang: ['fehlt', 'Kein Verweis auf den Entwurf.'],
        mitreden: ['fehlt', 'Keine der acht Vorlagen, die wir gelesen haben, erwähnt die Begutachtung.'],
      },
      parlament: {
        dokumente: ['fehlt', 'Die Protokolle sind da, ein Ausschussbericht fehlt.'],
        auffindbar: ['ja', 'In der Infodat, seit 1973.'],
        ereignis: ['ja', 'Tag und Abstimmung nach Klubs.'],
        text: ['fehlt', 'Den beschlossenen Text zeigt erst das Gesetzblatt.'],
        zusammenhang: ['ja', 'Der Eintrag nennt Nummer und Tag des Gesetzblatts.'],
        mitreden: ['fehlt', AEUSSERN],
      },
    },
    lizenz: { stand: 'teils', worte: 'Die Seite der Stadt trägt CC BY 4.0. Ob das für die Entwürfe gilt, sagt sie nicht, und die Infodat nennt keine Lizenz.' },
  },
}

/** The ten in the page's order: the Bund, then the Länder. */
export const VISION_STELLEN: readonly { key: VisionStelle; name: string }[] = [
  { key: 'bund', name: 'Bund' },
  ...LAND_CODES.map((land) => ({ key: land, name: LAND_NAME[land] })),
]

export interface VisionAntwortZeile { frage: VisionFrage; stand: VisionAntwort; worte: string }

/** A station's answers in the order of the questions. */
export function visionAntworten(stelle: VisionStelle, station: VisionStation): VisionAntwortZeile[] {
  const antworten = VISION_BESTAND[stelle].stationen[station] as Partial<Record<VisionFrage, readonly [VisionAntwort, string]>>
  return VISION_BETRIFFT[station].map((frage) => {
    const [stand, worte] = antworten[frage]!
    return { frage, stand, worte }
  })
}

/** A station's state, by the rule at the top of this module. */
export function visionStand(stelle: VisionStelle, station: VisionStation): VisionStand {
  const antworten = visionAntworten(stelle, station).map((a) => a.stand)
  if (antworten.every((a) => a === 'ja')) return 'ja'
  if (antworten.every((a) => a === 'fehlt')) return 'fehlt'
  return antworten.includes('fehlt') ? 'teils' : 'gesperrt'
}

/** Which of the ten have this answer at a station, in the page's order. */
function stellenMit(station: VisionStation, frage: VisionFrage, stand: VisionAntwort) {
  return VISION_STELLEN.filter(({ key }) => visionAntworten(key, station).some((a) => a.frage === frage && a.stand === stand))
}

/** How many of the ten have a proven gap at this station and question. */
export function visionLuecken(station: VisionStation, frage: VisionFrage): number {
  return stellenMit(station, frage, 'fehlt').length
}

const HAEUFIG: readonly { text: string; station: VisionStation; frage: VisionFrage }[] = [
  { text: 'Was aus den Stellungnahmen wurde, steht nicht in jeder Regierungsvorlage.', station: 'vorlage', frage: 'mitreden' },
  { text: 'Im Parlament oder Landtag steht nicht, ob man sich noch äußern kann.', station: 'parlament', frage: 'mitreden' },
  { text: 'Nicht jede Regierungsvorlage verweist auf ihren Entwurf.', station: 'vorlage', frage: 'zusammenhang' },
  { text: 'Der beschlossene Text steht manchmal oder immer erst im Gesetzblatt.', station: 'parlament', frage: 'text' },
  { text: 'Das Ende der Frist oder der ganze Entwurf ist später nicht mehr zu finden.', station: 'begutachtung', frage: 'auffindbar' },
  { text: 'Der Beginn der Frist fehlt.', station: 'begutachtung', frage: 'ereignis' },
]

/**
 * „Was am häufigsten fehlt", counted from the inventory and in its order.
 * Per gap how many of the ten have it, never per Land how many gaps; and by
 * name everyone who has closed it, so the page chooses no model Land and a
 * gap that closes changes the figure and the names at once. „Schon gelöst"
 * is a stronger word than an answer in the table: `tests/vision.test.ts`
 * lets nobody stand there who was read on one or two cases only. `gesperrt`
 * is neither: nobody could look there.
 */
export const VISION_HAEUFIG = HAEUFIG.map((luecke) => ({
  ...luecke,
  stellen: visionLuecken(luecke.station, luecke.frage),
  geloest: stellenMit(luecke.station, luecke.frage, 'ja'),
  gesperrt: stellenMit(luecke.station, luecke.frage, 'gesperrt'),
}))
