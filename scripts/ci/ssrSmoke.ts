#!/usr/bin/env vite-node
/**
 * Der SSR-Rauchtest: rendert der **gebaute** Server seine Seiten wirklich?
 *
 * Usage:  pnpm ci:ssr-smoke [--port=3100] [--cache=.cache/ssr-cassette]
 *         (mit `-c vitest.config.ts`: die Seitentitel kommen aus `app/` und `shared/`)
 *         (setzt `pnpm build` voraus — die Prüfung gilt `.output/`, nicht dem Dev-Server)
 *
 * **Die zweite Hälfte einer Fehlerklasse, die zweimal ausgeliefert wurde.**
 * „vue-tsc grün, Laufzeit 500": ein Bezeichner, den nur ein `<template>`
 * benutzt, wird vom Typecheck gesehen und zur Laufzeit nicht
 * auto-importiert; ein `shared/`-Modul, relativ importiert, läuft im
 * Dev-Server, in vitest und im Typecheck und bricht erst im Rollup-Bündel
 * (23.09.2026, `14a65d8`). Die erste Hälfte ist der Bezeichner-Scan
 * `tests/templateImports.test.ts` — statisch, also blind für alles, was erst
 * beim Rendern auffällt. Diese hier ist die andere: sie startet das
 * Artefakt, das deployt wird, und holt sich die Seiten.
 *
 * **Nicht `@nuxt/test-utils`.** Das baut sich seine eigene Instanz; was hier
 * geprüft werden muss, ist genau das Bündel, das auf den Server kopiert wird
 * — inklusive dessen Auflösung externer Module, denn daran hing der zweite
 * Fall.
 *
 * **Nächtlich, nicht je Push.** Ein Build kostet Minuten, und die Klasse ist
 * selten; `ci.yml` bleibt die schnelle Schleife (`.github/workflows/ssr-smoke.yml`).
 *
 * ## Gestubbt an `upstream/fetch.ts`
 *
 * Genauer: an dessen einzigem `fetch(` — das Modul hält den einen HTTP-Aufruf
 * des ganzen `server/`-Baums, und `scripts/lib/harnessCache.ts` greift seit
 * dem Prüfstand an derselben Stelle. Der gebaute Server wird deshalb in
 * DIESEN Prozess importiert (`.output/server/index.mjs` startet beim Import
 * seinen Listener), nachdem `globalThis.fetch` ersetzt ist. Kein
 * Unterprozess, kein zweiter Ladepfad, keine zweite Kopie der Kassette.
 *
 * Die Kassette ist dieselbe Mechanik wie beim Drift-Alarm: was einmal geholt
 * wurde, liegt auf der Platte und wird wiedergegeben; was fehlt, wird geholt
 * und dazugelegt. **Ehrlich benannt, wie dort:** damit merkt der Lauf nichts
 * davon, wenn ein Upstream ein Dokument nachträglich ändert. Was er merkt,
 * ist jede Änderung an unserem Code — und das ist, wofür er da ist.
 *
 * ## Was geprüft wird
 *
 * Statuscode und ein Merkmal je Route. Der Statuscode allein reicht nicht:
 * Nuxt rendert seine Fehlerseite mit 500, aber eine Seite, deren Abschnitt
 * still leer bleibt, antwortet 200. Das Merkmal ist deshalb der `<title>`,
 * den die Seite selbst setzt — die Fehlerseite trägt ihn nicht.
 *
 * Der erwartete Titel kommt aus derselben Konstante, die die Seite an
 * `usePageSeo` gibt, nie aus einer Abschrift (09.12.2026). Viermal
 * (30.09., 17.11., 30.11., 09.12.2026) wurde ein Titel umformuliert, und der
 * Lauf war in der Nacht darauf rot, ohne dass eine Seite kaputt war. Geprüft
 * wird, dass der Text im `<title>` den Titel enthält: wie die Vorlage in
 * `app/app.vue` ihn ergänzt, bleibt deren Sache (die Startseite folgt ihr
 * nicht).
 *
 * Die zwei Detailseiten stehen NICHT mit fester Nummer hier. Eine
 * Geschäftszahl, die im Jänner aus der Liste fällt, ist eine rote Nacht ohne
 * Befund; sie werden deshalb aus der Liste des laufenden Servers geholt.
 *
 * ## Durch Fehlerinjektion geprüft (26.09.2026)
 *
 * Ein Prüfstand, der nie rot war, prüft nichts. Zwei Injektionen in
 * `app/pages/ueber.vue`, beide gebaut und gefahren:
 *
 *  1. Ein Bezeichner im `<template>`, den nichts bindet. `pnpm build` grün,
 *     `/ueber` 500 — aber `pnpm typecheck` fängt ihn, also ist das NICHT die
 *     Klasse, um die es geht.
 *  2. `{{ (undefined as unknown as string).toUpperCase() }}`. `pnpm
 *     typecheck` 0 Fehler, `pnpm lint` grün, `pnpm build` Exit 0 — und
 *     `/ueber` antwortet 500. Das ist sie: typrichtig, gebaut, und beim
 *     Rendern kaputt. Die übrigen 13 Routen blieben in beiden Läufen grün,
 *     der Befund ist also die Seite und nicht der Lauf.
 */
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { argAssigned } from '../lib/args'
import { installFetchCache } from '../lib/harnessCache'
import { renderedTitle } from '../lib/renderedTitle'
import { DATEN_TITLE_DE } from '../../shared/utils/daten'
import { HOME_DE } from '../../app/utils/home'
import { LEVEL_PAGES_DE } from '../../app/utils/levelPages'
import { PAGE_NAME_DE, PAGE_SEARCH_TITLE_DE } from '../../shared/utils/pageNames'
import { draftPath, risDraftPath } from '../../shared/utils/procedureRoot'
import { WEGE_PAGE } from '../../app/utils/wege'

const port = Number(argAssigned('port') ?? 3100)
const cache = argAssigned('cache') ?? '.cache/ssr-cassette'
const OUTPUT = '.output/server/index.mjs'

if (!existsSync(OUTPUT)) {
  console.error(`${OUTPUT} fehlt — dieser Test prüft das gebaute Artefakt. Zuerst: pnpm build`)
  process.exit(2)
}

/**
 * Der echte `fetch`, VOR der Kassette festgehalten.
 *
 * Die Routen unten laufen über ihn: würden sie durch die Kassette gehen,
 * läge die gerenderte Seite als „Upstream-Antwort" auf der Platte und der
 * nächste Lauf prüfte seinen eigenen Abdruck statt den Server.
 */
const drive = globalThis.fetch
installFetchCache(cache)

process.env.NITRO_PORT = String(port)
process.env.PORT = String(port)
// Der gebaute Server startet beim Import seinen Listener.
await import(pathToFileURL(OUTPUT).href)

const base = `http://127.0.0.1:${port}`

/** Wartet, bis der Listener antwortet — der Import kehrt vor dem Binden zurück. */
async function waitForServer(): Promise<void> {
  for (let i = 0; i < 60; i++) {
    try {
      await drive(`${base}/api/dashboard`, { signal: AbortSignal.timeout(2_000) })
      return
    } catch {
      await new Promise((r) => setTimeout(r, 500))
    }
  }
  throw new Error(`Der gebaute Server antwortet nach 30 s nicht auf ${base}`)
}

interface Route {
  path: string
  /** Was im Körper stehen muss, wörtlich: der Anfang eines Feeds, eines Kalenders. */
  marker?: string
  /** Was der `<title>` der Seite enthalten muss: die Konstante, die die Seite selbst setzt. */
  title?: string
  status?: number
  /** Eine Server-Route, die JSON antwortet: der Körper muss sich als Objekt lesen lassen. */
  json?: boolean
}

/**
 * Die festen Routen: eine Auswahl der Seiten, nicht jede (die Detailseiten
 * folgen in `detailRoutes`, eine Länderseite nie), die drei Server-Routen,
 * und der Fall, der KEIN 500 sein darf.
 */
const ROUTES: Route[] = [
  { path: '/', title: HOME_DE.title },
  // Die Seite der Ebene „Bund“ (10.12.2026): drei Vorschauen, jede mit der
  // Frist des Servers von zwei Sekunden.
  { path: '/bund', title: LEVEL_PAGES_DE.bund.searchTitle },
  { path: '/bund/entwuerfe', title: PAGE_SEARCH_TITLE_DE['/bund/entwuerfe'] },
  // Eine abgeschlossene Periode mit Stationsfilter — die andere Hälfte der
  // Liste, und die, die ohne Stationskarte anders rendert.
  { path: '/bund/entwuerfe?gp=XXVII&status=all&station=bgbl', title: PAGE_SEARCH_TITLE_DE['/bund/entwuerfe'] },
  { path: '/ueber', title: PAGE_NAME_DE['/ueber'] },
  { path: '/abonnieren', title: PAGE_NAME_DE['/abonnieren'] },
  { path: '/workshop', title: PAGE_NAME_DE['/workshop'] },
  { path: '/impressum', title: PAGE_NAME_DE['/impressum'] },
  { path: '/datenschutz', title: PAGE_NAME_DE['/datenschutz'] },
  { path: '/quellen', title: DATEN_TITLE_DE.quellen },
  // Die Wege-Seite, EU, Bund und Länder auf einer (10.12.2026): `WegeView`
  // aus eingecheckten Daten, ohne Upstream.
  { path: WEGE_PAGE.path, title: WEGE_PAGE.searchTitle },
  // Beide rendern aus eingecheckten Daten, ohne Upstream (20.11.2026).
  { path: '/genauigkeit', title: DATEN_TITLE_DE.genauigkeit },
  { path: '/vision', title: PAGE_NAME_DE['/vision'] },
  { path: '/vision/luecken', title: PAGE_NAME_DE['/vision/luecken'] },
  { path: '/vision/aenderungen', title: PAGE_NAME_DE['/vision/aenderungen'] },
  { path: '/feed.xml', marker: '<rss' },
  { path: '/kalender.ics', marker: 'BEGIN:VCALENDAR' },
  { path: '/sitemap.xml', marker: '<urlset' },
  // Eine Nummer, die es nicht gibt, ist ein 404 und kein 500 — die
  // Unterscheidung, die `http/params.ts` für Seitenrouten trifft.
  { path: '/bund/entwuerfe/XXVIII/999999', status: 404 },
]

/**
 * Die zwei Detailseiten, aus der Liste des laufenden Servers geholt — und
 * die Vergleiche, die ihre Abschnitte erst im Browser holen (20.11.2026).
 *
 * Die Vergleichsabschnitte laden mit `server: false`: die gerenderte Seite
 * antwortet 200, auch wenn die Route dahinter im Bündel bricht. Genau dort
 * sitzt aber, was nur das Artefakt zeigt — der PDF-Leser, als externes Modul
 * aufgelöst. Darum werden die Routen selbst geholt: dieselben Upstreams wie
 * die Seite, also keine neue Quelle für eine rote Nacht ohne Befund.
 *
 * KEINE Länderseite. Sie holte beim ersten Mal die Seite eines Landes von
 * einem CI-Rechner, und ob die antwortet, entscheidet deren Firewall: eine
 * rote Nacht, die nichts über unseren Code sagt. Die Länder hält der
 * Uptime-Lauf an der laufenden Seite (`uptime.yml`, `/api/laender`).
 */
async function detailRoutes(): Promise<Route[]> {
  const out: Route[] = []
  const drafts = (await (await drive(`${base}/api/drafts?status=all`)).json()) as {
    items?: { gp: string; inr: number }[]
  }
  const first = drafts.items?.[0]
  if (first) {
    out.push({ path: draftPath(first.gp, first.inr), marker: '<title>' })
    for (const part of ['gegenueberstellung', 'konsolidiert', 'diff', 'begruendung']) {
      out.push({ path: `/api/drafts/${first.gp}/${first.inr}/${part}`, json: true })
    }
  }
  const ris = (await (await drive(`${base}/api/ris-drafts?status=all`)).json()) as {
    items?: { id: string }[]
  }
  const firstRis = ris.items?.[0]
  if (firstRis) {
    out.push({ path: risDraftPath(firstRis.id), marker: '<title>' })
    for (const part of ['gegenueberstellung', 'konsolidiert']) {
      out.push({ path: `/api/ris-drafts/${firstRis.id}/${part}`, json: true })
    }
  }
  if (!first || !firstRis) {
    throw new Error('Keine Detailseite zu prüfen — die Liste des Servers ist leer, und das ist selbst ein Befund')
  }
  return out
}

/** Ob der Körper ein JSON-Objekt ist: eine Fehlerseite in HTML oder ein leerer Körper ist es nicht. */
function isJsonObject(body: string): boolean {
  try {
    const value: unknown = JSON.parse(body)
    return typeof value === 'object' && value !== null
  } catch {
    return false
  }
}

await waitForServer()

const routes = [...ROUTES, ...(await detailRoutes())]
let failed = 0
for (const route of routes) {
  const want = route.status ?? 200
  const started = Date.now()
  let line: string
  try {
    const res = await drive(`${base}${route.path}`, { signal: AbortSignal.timeout(120_000) })
    const body = await res.text()
    const readable = !route.json || isJsonObject(body)
    const hasMarker = !route.marker || body.includes(route.marker)
    const title = renderedTitle(body)
    const hasTitle = route.title === undefined || (title?.includes(route.title) ?? false)
    const ok = res.status === want && readable && hasMarker && hasTitle
    line = `${ok ? '✔' : '✘'} ${String(res.status).padStart(3)}  ${route.path}  (${Date.now() - started} ms, ${body.length} B)`
    if (!ok) {
      failed++
      if (res.status !== want) line += `\n     erwartet: HTTP ${want}`
      else if (!readable) line += '\n     der Körper ist kein JSON-Objekt'
      else if (!hasMarker) line += `\n     fehlt im Körper: ${route.marker}`
      else line += `\n     erwartet im <title>: ${route.title}\n     steht dort:        ${title ?? '(kein <title>)'}`
    }
  } catch (err) {
    failed++
    line = `✘   –  ${route.path}\n     ${String(err).slice(0, 160)}`
  }
  console.log(line)
}

console.log(`\n${routes.length - failed} von ${routes.length} Routen gerendert`)
// Der Listener hält den Prozess am Leben; hier ist alles gesagt.
process.exit(failed === 0 ? 0 : 1)
