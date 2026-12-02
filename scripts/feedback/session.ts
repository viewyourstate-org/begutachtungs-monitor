/**
 * One round of reading „Feedback zum Monitor" entries, without the terminal
 * (30.11.2026). `read.ts` hands in the keyboard and the screen; the tests
 * hand in a script of answers. Everything that decides is here or in
 * `entriesFile.ts`.
 *
 * THE ORDER THAT KEEPS THE PROMISE. Per entry: the decision goes into the
 * local entries file first (write, then rename), and only then is the
 * original deleted. A crash in between leaves the entry on the server and
 * the rewrite in the file: it shows up again, and the reader is told so
 * when a delete fails. The other order could lose an entry nobody kept.
 *
 * The original text is held in memory and shown on the screen, nothing
 * else: it is not logged, not written, and the screen and its scrollback
 * are cleared after each entry.
 *
 * THE PAGE AND THE CLAIM ARE THE SENDER'S TOO (02.12.2026). An entry's page
 * and its „Betrifft" stand above the original as the site's own facts only
 * where they are (`publishedParts`): an address of a page, a claim a credit
 * line can send. Anything else was typed into a request by hand, or comes
 * from an address that cannot be checked (a missing page, a draft of
 * Niederösterreich, whose numbers are words). It is shown inside the
 * original, marked as not published, and neither the model nor the file
 * gets it.
 */
import { readFileSync } from 'node:fs'
import { addExpired, applyDecision, parseEntriesFile, publishedParts, writeEntriesFile, type Decision } from './entriesFile'
import type { Inbox } from './inbox'
import { checkRewrite, isNoConcern, type RewriteInput, type RewriteWarning } from './rewrite'
import { normaliseSiteFeedbackText } from '../../server/utils/siteFeedback/rules'
import type { StoredSiteFeedback } from '../../shared/utils/siteFeedback'
import type { SiteFeedbackEntriesFile } from '../../shared/utils/siteFeedbackData'

/** Clears the screen AND the scrollback, so no original stays above. */
export const CLEAR = '\x1b[H\x1b[2J\x1b[3J'

const MONTHS = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

/** Every text the tool shows, in one place. German, short, plain. */
export const TEXT = {
  refuseClaude: 'Abgebrochen: Dieses Werkzeug läuft hier in einer KI-Sitzung (CLAUDECODE ist gesetzt). Die Originale gingen damit an den Anbieter der KI und in das Protokoll der Sitzung. Bitte in einem normalen Terminal starten.',
  refuseTty: 'Abgebrochen: Ein- oder Ausgabe ist kein Terminal. Die Originale dürfen nur auf dem Bildschirm stehen, nicht in einer Datei oder Pipe. Bitte direkt in einem Terminal starten.',
  usage: 'Aufruf: pnpm feedback:read -- --dir <Zustandsordner>\n   oder: pnpm feedback:read -- --host <ssh-Ziel> [--state <Zustandsordner am Server>]\nWeitere Optionen: --model <Name>, --no-model, --data <Pfad zur Einträge-Datei>',
  start: (n: number, where: string) => `${n === 1 ? '1 Eintrag wartet' : `${n} Einträge warten`} (${where}).`,
  expiredStart: (n: number) => n === 0
    ? 'Der Server hat seit dem letzten Mal keinen Eintrag ungelesen gelöscht.'
    : `Der Server hat seit dem letzten Mal ${n === 1 ? '1 Eintrag' : `${n} Einträge`} ungelesen gelöscht (älter als die Aufbewahrungsfrist).`,
  modelOk: (m: string) => `Modell ${m} antwortet.`,
  modelNoServer: (m: string) => `Das Modell ${m} antwortet nicht: Ollama läuft nicht auf 127.0.0.1:11434 (starten mit: ollama serve).`,
  modelMissing: (m: string) => `Ollama läuft, aber das Modell ${m} ist nicht installiert (holen mit: ollama pull ${m}; ollama list zeigt, welche es gibt).`,
  modelOff: 'Ohne Modell: Jede Umformulierung wird von Hand geschrieben.',
  askByHand: 'Ohne Modell weitermachen und selbst umformulieren? [j] ja  [n] nein, beenden',
  nothingToDo: 'Nichts zu lesen.',
  heading: (i: number, n: number) => `Eintrag ${i} von ${n}`,
  arrived: (at: string) => `Eingegangen: ${dayAndMonth(at)}`,
  page: 'Seite: ',
  claim: 'Betrifft: ',
  // 02.12.2026: what the sender's request carried as page or claim and the
  // site does not know as its own. „Nicht prüfbar", not „keine Seite": a
  // draft of Niederösterreich is a page, and its address is still words.
  unknownPage: 'Mitgeschickte Adresse, nicht als Seite dieser Website prüfbar (wird nicht veröffentlicht): ',
  unknownClaim: 'Mitgeschicktes „Betrifft", keine Angabe dieser Website (wird nicht veröffentlicht): ',
  original: 'ORIGINAL (wird nach der Entscheidung gelöscht):',
  proposal: 'VORSCHLAG DES MODELLS (wird veröffentlicht, wenn behalten):',
  working: 'Das Modell formuliert um …',
  modelFailed: (why: string) => `Das Modell hat keinen Vorschlag geliefert (${why}). Bitte selbst umformulieren.`,
  noProposal: '(kein Vorschlag)',
  warningsHead: 'WARNUNGEN – bitte prüfen:',
  warning: (w: RewriteWarning): string => {
    switch (w.kind) {
      case 'email': return `Sieht aus wie eine E-Mail-Adresse: ${w.match}`
      case 'phone': return `Sieht aus wie eine Telefonnummer: ${w.match}`
      case 'url': return `Sieht aus wie ein Link: ${w.match}`
      case 'name': return `Könnte ein Name aus dem Original sein: ${w.match}`
      case 'longer': return 'Länger als das Original.'
      case 'short': return 'Sehr kurz: Ist das Anliegen noch erkennbar?'
      case 'empty': return 'Das Modell hat nichts geantwortet.'
      // Not „Vorschlag: verwerfen" (01.12.2026): measured, the model finds
      // no concern in about one real entry in sixteen, the ones heavy with
      // personal detail (`docs/decisions/legal.md`, „Measured figures").
      case 'no-concern': return 'Das Modell sieht kein Anliegen zur Website. Bitte am Original prüfen: Zwischen vielen persönlichen Angaben übersieht es manchmal eines.'
    }
  },
  menu: (withProposal: boolean) => withProposal
    ? '[b] behalten  [e] bearbeiten  [n] neu schreiben  [x] verwerfen  [s] später  [q] beenden'
    : '[n] neu schreiben  [x] verwerfen  [s] später  [q] beenden',
  editHint: 'Text bearbeiten, mit Enter übernehmen (leer = zurück):',
  newHint: 'Umformulierung schreiben, mit Enter übernehmen (leer = zurück):',
  cannotKeepNoConcern: '„KEIN ANLIEGEN" wird nicht veröffentlicht. Bearbeiten, neu schreiben oder verwerfen.',
  unknownKey: 'Bitte eine der Tasten oben wählen.',
  readFailed: (name: string, why: string) => `Eintrag ${name} ließ sich nicht lesen (${why}). Er bleibt am Server.`,
  writeFailed: (why: string) => `Die Einträge-Datei ließ sich nicht schreiben (${why}). Abbruch; der Eintrag bleibt am Server.`,
  deleteFailed: (id: string, why: string) => `ACHTUNG: Gespeichert${id ? ` als ${id}` : ''}, aber das Original ließ sich am Server nicht löschen (${why}). Es erscheint beim nächsten Mal wieder und darf dann NICHT noch einmal behalten werden: dort verwerfen.`,
  expiredCounted: (n: number, month: string) => `${n === 1 ? '1 ungelesen gelöschter Eintrag' : `${n} ungelesen gelöschte Einträge`} für ${month} gezählt.`,
  expiredResetFailed: (n: number, why: string) => `ACHTUNG: Der Zähler am Server ließ sich nicht verringern (${why}). Die ${n} Einträge sind in der Datei schon gezählt; beim nächsten Mal würden sie noch einmal gezählt. Bitte expired.json am Server um ${n} verringern.`,
  summary: (s: Summary) => [
    'Fertig.',
    `Behalten: ${s.kept} · Verworfen: ${s.dropped} · Später: ${s.skipped}${s.unread ? ` · Nicht angesehen: ${s.unread}` : ''}${s.failed ? ` · Nicht lesbar: ${s.failed}` : ''}`,
    ...(s.notDeleted ? [`Nicht gelöscht trotz Entscheidung: ${s.notDeleted} (siehe oben).`] : []),
    '',
    'Die Umformulierungen sind veröffentlicht, sobald die Datei committet und gepusht ist, und lassen sich dann nicht mehr aus der Geschichte nehmen.',
    `Vor dem Commit den Diff lesen: git diff -- ${s.dataPath}`,
    // 01.12.2026: the round reads the new rewrites once more before the
    // push, the one step that cannot be undone (`docs/decisions/legal.md`).
    'Auf dem Zweig der Auswertung committen und erst pushen, wenn die Auswertung des Monats sie gelesen hat (.claude/skills/feedback-round).',
  ].join('\n'),
} as const

export interface Summary {
  kept: number
  dropped: number
  skipped: number
  unread: number
  failed: number
  notDeleted: number
  dataPath: string
}

function dayAndMonth(at: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(at)
  return m ? `${Number(m[2])}. ${MONTHS[Number(m[1]) - 1] ?? m[1]}` : at
}

/**
 * What an entry may put on a terminal: no escape sequences (they can move
 * the cursor, rewrite earlier lines or set the title), no control
 * characters but the newline, no bidi controls (they can show text in
 * another order than it is stored).
 */
// Matching control characters is the point of this function.
/* eslint-disable no-control-regex */
export function terminalSafe(s: string, { singleLine = false } = {}): string {
  const out = s
    .replace(/\r\n?/g, '\n')
    // OSC … BEL/ST, DCS/SOS/PM/APC … ST, CSI … final byte, then any lone ESC pair.
    .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)?/g, '')
    .replace(/\x1b[PX^_][^\x1b]*(?:\x1b\\)?/g, '')
    .replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\x1b./g, '')
    .replace(/\t/g, ' ')
    .replace(/[\x00-\x09\x0b-\x1f\x7f-\x9f]/g, '')
    .replace(/[؜‎‏‪-‮⁦-⁩]/g, '')
  return singleLine ? out.replace(/\n+/g, ' ').trim() : out
}
/* eslint-enable no-control-regex */

/**
 * Why the tool must not run here, or null. Remote mode only: a local
 * directory holds made-up entries for a trial, and the tests drive it.
 */
export function refusal(env: NodeJS.ProcessEnv, stdinTty: boolean, stdoutTty: boolean): string | null {
  if (env.CLAUDECODE) return TEXT.refuseClaude
  if (!stdinTty || !stdoutTty) return TEXT.refuseTty
  return null
}

export interface Ui {
  /** Prints a block; the session never prints an original any other way. */
  print: (s: string) => void
  /** Clears the screen and the scrollback. */
  clear: () => void
  /** One line of input, lower-cased and trimmed. */
  ask: (prompt: string) => Promise<string>
  /** One line of input, prefilled with `text` for editing. */
  edit: (prompt: string, text: string) => Promise<string>
}

export interface SessionDeps {
  inbox: Inbox
  ui: Ui
  dataPath: string
  /** Null: no model, every rewrite by hand. */
  model: string | null
  checkModel: () => Promise<'ok' | 'no-server' | 'no-model'>
  rewrite: (entry: RewriteInput) => Promise<string>
  now: () => Date
}

type Step = { decision: Decision } | { quit: true }

/** The menu for one entry, until the reader decides. */
async function decide(ui: Ui, proposal: string | null): Promise<Step> {
  const keepable = proposal !== null && proposal.trim() !== ''
  for (;;) {
    const key = await ui.ask(TEXT.menu(keepable))
    if (key === 'q') return { quit: true }
    if (key === 's') return { decision: { kind: 'skip' } }
    if (key === 'x') return { decision: { kind: 'drop' } }
    if (key === 'b' && keepable) {
      if (isNoConcern(proposal)) {
        ui.print(TEXT.cannotKeepNoConcern)
        continue
      }
      return { decision: { kind: 'keep', text: proposal } }
    }
    if ((key === 'e' && keepable) || key === 'n') {
      const written = publishable(await ui.edit(key === 'e' ? TEXT.editHint : TEXT.newHint, key === 'e' ? proposal ?? '' : ''))
      if (!written) continue
      if (isNoConcern(written)) {
        ui.print(TEXT.cannotKeepNoConcern)
        continue
      }
      return { decision: { kind: 'keep', text: written } }
    }
    ui.print(TEXT.unknownKey)
  }
}

function reason(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

/**
 * The entry as it is shown, handed to the model and, when kept, published.
 * First made safe for the terminal (whole escape sequences go), then cleaned
 * again by the endpoint's own cleaner (01.12.2026): an entry stored by an
 * older version of the endpoint, or put into the inbox by hand, has not
 * been through today's, and the tag characters it might carry are read by
 * the model while the screen shows nothing.
 */
/**
 * A rewrite as it may be kept: one line, safe for the terminal, and through
 * the endpoint's cleaner like the entry itself (01.12.2026). This is the
 * text that is published, whether the model proposed it or the reader
 * typed or pasted it, so no invisible character rides along into the
 * repository.
 */
function publishable(text: string): string {
  return normaliseSiteFeedbackText(terminalSafe(text, { singleLine: true }))
}

function shown(entry: StoredSiteFeedback): StoredSiteFeedback {
  const clean = (s: string, singleLine = false) => normaliseSiteFeedbackText(terminalSafe(s, { singleLine }))
  const claim = entry.claim ? clean(entry.claim, true) : ''
  return { ...entry, page: clean(entry.page, true), ...(claim ? { claim } : { claim: undefined }), text: clean(entry.text) }
}

export async function runSession(deps: SessionDeps): Promise<Summary> {
  const { inbox, ui } = deps
  let model = deps.model
  let file: SiteFeedbackEntriesFile = parseEntriesFile(readFileSync(deps.dataPath, 'utf8'))
  const summary: Summary = { kept: 0, dropped: 0, skipped: 0, unread: 0, failed: 0, notDeleted: 0, dataPath: deps.dataPath }

  const names = await inbox.list()
  const expired = await inbox.readExpired()
  ui.print(TEXT.start(names.length, inbox.where))
  ui.print(TEXT.expiredStart(expired))

  if (model && names.length) {
    const status = await deps.checkModel()
    if (status === 'ok') {
      ui.print(TEXT.modelOk(model))
    } else {
      ui.print(status === 'no-server' ? TEXT.modelNoServer(model) : TEXT.modelMissing(model))
      if (await ui.ask(TEXT.askByHand) !== 'j') {
        summary.unread = names.length
        return summary
      }
      model = null
    }
  } else if (!model) {
    ui.print(TEXT.modelOff)
  }
  if (!names.length) ui.print(TEXT.nothingToDo)

  let quit = false
  for (const [i, name] of names.entries()) {
    if (quit) {
      summary.unread++
      continue
    }
    let entry: StoredSiteFeedback
    try {
      entry = shown(await inbox.read(name))
    } catch (err) {
      ui.print(TEXT.readFailed(name, reason(err)))
      summary.failed++
      continue
    }

    // The page and the claim as far as they are the site's own; the rest is
    // the sender's and is shown with the original (header).
    const own = publishedParts(entry)
    const unknown = [
      ...(own.page ? [] : [`${TEXT.unknownPage}${entry.page}`]),
      ...(entry.claim && !own.claim ? [`${TEXT.unknownClaim}${entry.claim}`] : []),
    ]

    let proposal: string | null = null
    let modelError: string | null = null
    if (model) {
      ui.print(TEXT.working)
      try {
        proposal = publishable(await deps.rewrite({ text: entry.text, ...own }))
      } catch (err) {
        modelError = reason(err)
      }
    }

    ui.clear()
    const block = [TEXT.heading(i + 1, names.length), TEXT.arrived(entry.at)]
    if (own.page) block.push(`${TEXT.page}${own.page}`)
    if (own.claim) block.push(`${TEXT.claim}${own.claim}`)
    block.push('', TEXT.original)
    if (unknown.length) block.push(...unknown, '')
    block.push(entry.text, '', TEXT.proposal, proposal ?? TEXT.noProposal)
    if (modelError) block.push('', TEXT.modelFailed(modelError))
    const warnings = proposal !== null ? checkRewrite(entry.text, proposal) : []
    if (warnings.length) block.push('', TEXT.warningsHead, ...warnings.map((w) => `  ! ${TEXT.warning(w)}`))
    block.push('')
    ui.print(block.join('\n'))

    const step = await decide(ui, proposal)
    ui.clear()
    if ('quit' in step) {
      quit = true
      summary.unread++
      continue
    }

    const result = applyDecision(file, entry, step.decision)
    if (result.action === 'leave') {
      summary.skipped++
      continue
    }
    try {
      writeEntriesFile(deps.dataPath, result.file)
    } catch (err) {
      ui.print(TEXT.writeFailed(reason(err)))
      summary.unread += names.length - i
      break
    }
    file = result.file
    if (step.decision.kind === 'keep') summary.kept++
    else summary.dropped++
    try {
      await inbox.remove(name)
    } catch (err) {
      summary.notDeleted++
      ui.print(TEXT.deleteFailed(result.id ?? '', reason(err)))
    }
  }

  if (expired > 0) {
    const month = deps.now().toISOString().slice(0, 7)
    const counted = addExpired(file, month, expired)
    let written = false
    try {
      writeEntriesFile(deps.dataPath, counted)
      written = true
    } catch (err) {
      ui.print(TEXT.writeFailed(reason(err)))
    }
    if (written) {
      ui.print(TEXT.expiredCounted(expired, month))
      try {
        await inbox.takeExpired(expired)
      } catch (err) {
        ui.print(TEXT.expiredResetFailed(expired, reason(err)))
      }
    }
  }

  ui.print(TEXT.summary(summary))
  return summary
}
