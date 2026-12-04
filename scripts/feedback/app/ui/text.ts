/**
 * Every text the reading app's window shows, in one place (03.12.2026).
 * German, short, plain; where the terminal of 30.11.2026 had a sentence
 * for the same thing, it is that sentence.
 */
import type { EntriesChange, ModelStatus, RewriteWarning, StageRefusal } from '../../types'

const MONTHS = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

/** `2026-11-14T08:15Z` → „14. November". */
export function dayAndMonth(at: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(at)
  return m ? `${Number(m[2])}. ${MONTHS[Number(m[1]) - 1] ?? m[1]}` : at
}

/** `2026-12` → „Dezember 2026". */
export function monthName(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month)
  return m ? `${MONTHS[Number(m[2]) - 1] ?? m[2]} ${m[1]}` : month
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export const T = {
  title: 'Feedback lesen',
  steps: { uebersicht: 'Übersicht', durchgehen: 'Durchgehen', abschliessen: 'Abschließen' },
  stepsLabel: 'Schritte',
  branch: (b: string) => `Zweig ${b}`,
  entries: (n: number) => count(n, 'Eintrag', 'Einträge'),
  where: (w: string) => `Gelesen aus ${w}`,
  trial: 'Probe mit erfundenen Einträgen aus einem lokalen Ordner.',
  model: (name: string | null, status: ModelStatus | null): string => {
    if (!name || !status) return 'Ohne Modell: jede Neufassung von Hand'
    if (status === 'ok') return `Modell ${name} antwortet`
    if (status === 'no-server') return `Modell ${name} antwortet nicht: Ollama läuft nicht (starten mit: ollama serve)`
    return `Ollama läuft, aber das Modell ${name} ist nicht installiert (holen mit: ollama pull ${name})`
  },
  lost: 'Die Verbindung zum Terminal ist unterbrochen. Ist das Terminal-Fenster dieser Auswertung noch offen?',

  // Overview
  tally: (kept: number, dropped: number, open: number) => `${kept} behalten · ${dropped} verworfen · ${open} ohne Entscheidung`,
  proposeAll: (n: number) => n ? `Alle umformulieren (${n})` : 'Alle umformulieren',
  proposeNone: 'Jeder Eintrag hat einen Vorschlag oder ist verworfen.',
  proposing: (n: number) => `Das Modell formuliert um … noch ${n} in der Warteschlange`,
  expired: (n: number) => n === 0
    ? 'Der Server hat seit dem letzten Mal keinen Eintrag ungelesen gelöscht.'
    : `Der Server hat seit dem letzten Mal ${count(n, 'Eintrag', 'Einträge')} ungelesen gelöscht (älter als die Aufbewahrungsfrist). Die Zahl kommt beim Abschließen in die Datei.`,
  unreadable: (name: string, why: string) => `Eintrag ${name} ließ sich nicht lesen (${why}). Er bleibt am Server.`,
  unreadableLead: 'Nicht lesbar:',
  nothingWaits: 'Am Server wartet kein Eintrag.',
  open: 'Durchgehen',
  drop: 'Verwerfen',
  undo: 'Rückgängig',
  dropped: 'Verworfen',
  kept: 'Behalten',
  editedInReview: 'In „Durchgehen“ geändert, dort behalten',

  // An entry
  entryNo: (n: number) => `Eintrag ${n}`,
  page: 'Seite',
  claim: 'Betrifft',
  original: 'Original',
  originalNote: 'wird beim Abschließen gelöscht',
  // 02.12.2026: what the sender's request carried as page or claim and the
  // site does not know as its own. „Nicht prüfbar", not „keine Seite": a
  // draft of Niederösterreich is a page, and its address is still words.
  senderPage: 'Mitgeschickte Adresse, nicht als Seite dieser Website prüfbar (wird nicht veröffentlicht):',
  senderClaim: 'Mitgeschicktes „Betrifft“, keine Angabe dieser Website (wird nicht veröffentlicht):',
  proposal: 'Vorschlag des Modells',
  proposalNote: 'wird veröffentlicht, wenn behalten',
  proposalNone: 'Noch kein Vorschlag.',
  proposalOff: 'Ohne Modell: Die Neufassung wird von Hand geschrieben.',
  proposalQueued: 'In der Warteschlange …',
  proposalWorking: 'Das Modell formuliert um …',
  proposalFailed: (why: string) => `Das Modell hat keinen Vorschlag geliefert (${why}). Bitte selbst umformulieren.`,
  keptAs: 'Behalten als:',

  // Warnings
  warningsHead: 'Bitte prüfen',
  warning: (w: RewriteWarning): string => {
    switch (w.kind) {
      case 'email': return 'Sieht aus wie eine E-Mail-Adresse:'
      case 'phone': return 'Sieht aus wie eine Telefonnummer:'
      case 'url': return 'Sieht aus wie ein Link:'
      case 'name': return 'Könnte ein Name aus dem Original sein:'
      case 'longer': return 'Länger als das Original.'
      case 'short': return 'Sehr kurz: Ist das Anliegen noch erkennbar?'
      case 'empty': return 'Das Modell hat nichts geantwortet.'
      // Not „Vorschlag: verwerfen" (01.12.2026): measured, the model finds
      // no concern in about one real entry in sixteen, the ones heavy with
      // personal detail (`docs/decisions/legal.md`, „Measured figures").
      case 'no-concern': return 'Das Modell sieht kein Anliegen zur Website. Bitte am Original prüfen: Zwischen vielen persönlichen Angaben übersieht es manchmal eines.'
    }
  },

  // Durchgehen
  reviewHead: (n: number, of: number) => `Eintrag ${n} von ${of}`,
  previous: 'Voriger',
  next: 'Nächster',
  rewrite: 'Neufassung',
  rewriteHint: 'Eine Zeile; Enter behält.',
  chars: (n: number, of: number) => `${n} Zeichen, das Original ${of}`,
  keep: 'Behalten',
  later: 'Später',
  again: 'Neuer Vorschlag',
  clear: 'Neu schreiben',
  decided: { keep: 'Entschieden: behalten.', drop: 'Entschieden: verwerfen.', none: 'Noch keine Entscheidung. Ohne Entscheidung bleibt der Eintrag am Server.' },
  allDecided: 'Jeder Eintrag hat eine Entscheidung.',
  toFinish: 'Zum Abschließen',
  keysHint: 'Tasten außerhalb des Textfelds: B behalten, X verwerfen, S später, R neuer Vorschlag, N neu schreiben, E ins Textfeld, ← und → blättern.',
  refused: (r: StageRefusal): string => {
    switch (r) {
      case 'empty': return 'Leerer Text wird nicht behalten. Neu schreiben oder verwerfen.'
      case 'no-concern': return '„KEIN ANLIEGEN“ wird nicht veröffentlicht. Bearbeiten, neu schreiben oder verwerfen.'
      case 'closed': return 'Die Auswertung ist abgeschlossen; Entscheidungen lassen sich nicht mehr ändern.'
      case 'unknown': return 'Diesen Eintrag kennt die Auswertung nicht.'
    }
  },
  failed: (why: string) => `Das ging nicht (${why}).`,

  // Abschließen
  finishHead: 'Abschließen',
  finishTally: (kept: number, dropped: number, left: number) => `${kept} behalten · ${dropped} verworfen · ${left} ohne Entscheidung`,
  finishWhat: 'Beim Abschließen kommen die behaltenen Neufassungen in die Einträge-Datei, und die Originale werden am Server gelöscht, Eintrag für Eintrag. Danach lassen sich die Originale nicht mehr ansehen. Einträge ohne Entscheidung bleiben am Server und erscheinen beim nächsten Mal wieder.',
  publishedHead: 'Wird veröffentlicht, sobald gepusht',
  publishedNote: 'Die Neufassungen sind veröffentlicht, sobald die Datei committet und gepusht ist, und lassen sich dann nicht mehr aus der Geschichte nehmen.',
  finishButton: 'Abschließen: Datei schreiben, Originale löschen',
  finishNothing: 'Noch keine Entscheidung. Ohne Entscheidung bleibt jeder Eintrag am Server.',
  applying: 'Wird abgeschlossen …',
  appliedHead: 'Abgeschlossen',
  appliedTally: (kept: number, dropped: number, left: number) => `${kept} behalten · ${dropped} verworfen · ${left} am Server geblieben`,
  deleteFailed: (id: string | null, why: string) => `ACHTUNG: Gespeichert${id ? ` als ${id}` : ''}, aber das Original ließ sich am Server nicht löschen (${why}). Es erscheint beim nächsten Mal wieder und darf dann NICHT noch einmal behalten werden: dort verwerfen.`,
  writeFailed: (why: string, n: number) => `ACHTUNG: Die Einträge-Datei ließ sich nicht schreiben (${why}). ${count(n, 'Entscheidung ist', 'Entscheidungen sind')} nicht ausgeführt; diese Einträge liegen weiter am Server.`,
  expiredCounted: (n: number, month: string) => `${n === 1 ? '1 ungelesen gelöschter Eintrag' : `${n} ungelesen gelöschte Einträge`} für ${monthName(month)} gezählt.`,
  expiredFailed: (why: string) => `Die Zahl der ungelesen gelöschten Einträge ließ sich nicht in die Datei schreiben (${why}). Sie bleibt am Server und wird beim nächsten Mal gezählt.`,
  expiredResetFailed: (n: number, why: string) => `ACHTUNG: Der Zähler am Server ließ sich nicht verringern (${why}). Die ${n} Einträge sind in der Datei schon gezählt; beim nächsten Mal würden sie noch einmal gezählt. Bitte expired.json am Server um ${n} verringern.`,
  commitHead: 'Commit',
  commitWhat: (c: EntriesChange) => `Das kommt in den Commit: ${count(c.kept, 'Neufassung', 'Neufassungen')}, ${c.dropped} verworfen${c.expired > 0 ? `, ${c.expired} ungelesen gelöscht` : ''}. Nur die Einträge-Datei, auf dem Zweig der Auswertung.`,
  commitButton: 'Lokal committen (kein Push)',
  commitLater: 'Ohne Commit fragt das Terminal nach dem Schließen noch einmal.',
  commitNothing: 'Die Einträge-Datei ist unverändert. Es gibt nichts zu committen.',
  committed: (hash: string, branch: string) => `Committet als ${hash} auf ${branch}. Nicht gepusht.`,
  commitFailed: (why: string) => `ACHTUNG: Der Commit ging nicht (${why}). Die Originale sind gelöscht, die Umformulierungen stehen nur in der Einträge-Datei, bis sie committet sind.`,
  commitAgain: 'Noch einmal versuchen',
  nextStep: 'Als Nächstes: die Auswertung des Monats (.claude/skills/feedback-round). Gepusht wird erst danach.',
  close: 'Fenster schließen',
  closing: 'Wird geschlossen …',
} as const
