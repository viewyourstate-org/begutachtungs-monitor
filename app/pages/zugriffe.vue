<script setup lang="ts">
/**
 * The page-view counts, public. The counting
 * is the one thing the site stores about its visits, so what it stores is
 * shown whole: the same sums the day files hold, per day and per referring
 * host, and nothing the files do not hold.
 *
 * Plain tables on the white sheet (`TableFrame`; in the grey frame until
 * 29.11.2026, where the row lines nearly vanished). Their heads stick to the window
 * (29.11.2026, maintainer), as on `/zahlen`: the day table grows by a row a
 * day, and below two weeks the columns' names had scrolled away. So no
 * table scrolls sideways inside its frame (a scroll container would hold
 * the head); each fits a phone's column, the long host names break.
 *
 * EVERY DAY SINCE COUNTING BEGAN, in every section (14.11.2026); until
 * then the last 30 days. With the window open-ended the day table grows by
 * a row a day, so the page views stand as a chart above it
 * (`ZugriffeChart`), and the table opens on two weeks — this one against
 * the last — with the rest behind `ListMore`; „Was aufgerufen wird" opens
 * on ten rows the same way (05.12.2026). A host still needs
 * `HERKUNFT_MINDESTENS` visits, now summed over the longer window; kept
 * at five on purpose, to be raised once a private page shows up.
 */
import type { DraftStation, ZugriffeAbo, ZugriffeFilter, ZugriffePayload } from '#shared/types'
import { ANLIEGEN_SECTION_DE } from '#shared/utils/anliegen'
import { gapDe } from '#shared/utils/gaps'
import { LAND_NAME } from '#shared/utils/laender'
import { listFeedListeOf, listFeedNameDe } from '#shared/utils/draftList/listFeed'
import { DATEN_BACK_DE, DATEN_TITLE_DE } from '#shared/utils/daten'
import { AFTER_MOVING_DE } from '#shared/utils/draftList/afterMoving'
import { FACETS_DE } from '#shared/utils/draftList/filters'
import { TOPIC_DE } from '#shared/utils/draftList/topics'
import { DRAFT_STATION_LABEL, draftStationLabel } from '#shared/utils/draftStations'
import { formatDateDe, formatDateTimeDe, formatDateWeekdayDe, formatNumberDe } from '#shared/utils/format'
import { BUND_PATH, EU_PATH, EU_VORHABEN_PATH, LAENDER_PATH, WEGE_PATH } from '#shared/utils/levelPaths'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { LAND_PERIODS, landPeriodChipDe, landtagParts } from '#shared/utils/periodCalendar'
import { programmNameDe } from '#shared/utils/programme'
import { SUBSCRIBE_DE } from '~/utils/subscribe'
import { TABLE, TABLE_BODY, TABLE_HEAD, TABLE_HEAD_CELL, TD, TH } from '~/utils/table'

usePageSeo({
  title: DATEN_TITLE_DE.zugriffe,
  description:
    'Wie oft die Seiten des Gesetzgebungsmonitors aufgerufen werden: Seitenaufrufe je Tag und die Domains, von denen Besuche kommen – gezählt ohne IP-Adressen, Cookies oder Kennungen.',
})

const { data, status, error, refresh } = useFetch<ZugriffePayload>('/api/zugriffe', { lazy: true })

/** The site's address changed while the count ran on: said once, where the days begin. */
const { siteUrl, siteMove } = useRuntimeConfig().public
const umzug = siteMove.day && siteMove.from ? { ...siteMove, to: new URL(siteUrl).host } : null

/** Two weeks stand, so this week reads against the one before it; the rest behind `ListMore`. */
const TAGE_STEP = 14
const tage = usePagedList(() => data.value?.tage ?? [], TAGE_STEP, [])

/**
 * „Was aufgerufen wird" opens on its first ten rows, the rest behind
 * `ListMore` (05.12.2026, maintainer): the classes had grown to 27 rows.
 * The server ranks by views and puts the bucket „Andere Seiten" last
 * whatever its count (`rangiere`), so it stands behind the pager. The
 * subscription table pages by the same step and stays below it (three
 * rows), so no foot shows there.
 */
const SEITEN_STEP = 10
const nachSeite = usePagedList(() => data.value?.nachSeite ?? [], SEITEN_STEP, [])
const nachAbo = usePagedList(() => data.value?.nachAbo ?? [], SEITEN_STEP, [])
const nachQuelle = usePagedList(() => data.value?.nachQuelle.zeilen ?? [], SEITEN_STEP, [])
const nachProgramm = usePagedList(() => data.value?.nachProgramm.zeilen ?? [], SEITEN_STEP, [])
const nachFilter = usePagedList(() => data.value?.nachFilter.zeilen ?? [], SEITEN_STEP, [])

/**
 * A subscription's name in „Welche Abonnements abgerufen werden"
 * (13.12.2026): what is subscribed, in the words of the rows above
 * (`KLASSE_NAME`), then whose, in the words of `/abonnieren`
 * (`SUBSCRIBE_DE`). A ministry the route did not know stands as
 * „unbekanntes Ministerium"; one `/abonnieren` has no name for, by its code.
 */
const ABO_ART_NAME: Record<ZugriffeAbo['art'], string> = { feed: 'RSS-Feed', kalender: 'Fristen-Kalender' }

function aboName(row: ZugriffeAbo): string {
  const wessen = (() => {
    if (row.quelle === 'bund') {
      if (row.teil === null) return 'Bund, alle Ministerien'
      if (row.teil === 'andere') return 'unbekanntes Ministerium'
      return row.ministerium ?? row.teil
    }
    if (row.quelle === 'parlament') {
      if (row.teil === 'regierungsvorlagen' || row.teil === 'antraege') return `Parlament, ${SUBSCRIBE_DE[row.teil]}`
      return 'Parlament'
    }
    // A list's feed (22.12.2026), its filters summed under its list's name.
    if (row.quelle === 'liste') {
      const liste = listFeedListeOf(row.teil)
      return liste ? `Liste „${listFeedNameDe(liste)}“` : 'Liste'
    }
    return LAND_NAME[row.quelle as keyof typeof LAND_NAME] ?? row.quelle
  })()
  return `${ABO_ART_NAME[row.art]}: ${wessen}`
}

/**
 * A filter value's name in „Wonach Feeds filtern" (22.12.2026): in the
 * words of the list's own chips and controls, so a reader recognises the
 * filter. The values come from closed sets (`server/utils/zaehlung/filter.ts`);
 * one this release has no name for stands as its parameter and value.
 */
const FILTER_LISTE_NAME: Record<ZugriffeFilter['liste'], string> = { bund: 'Bund', laender: 'Länder' }

function filterName(row: ZugriffeFilter): string {
  const { param, wert } = row
  const art = row.liste === 'bund' ? 'bund' : 'land'
  const of = <T extends string>(map: Partial<Record<T, string>>, v: string) => map[v as T]
  const name = ((): string | undefined => {
    switch (param) {
      case 'status': return wert === 'open' ? 'Stellungnahme möglich' : wert === 'closed' ? 'Stellungnahme nicht möglich' : undefined
      case 'station': return of(DRAFT_STATION_LABEL, wert) && `Station: ${draftStationLabel(wert as DraftStation, art)}`
      case 'norm': return of(FACETS_DE.norm.options, wert) && `${FACETS_DE.norm.label}: ${of(FACETS_DE.norm.options, wert)}`
      case 'begutachtung': return wert ? of(FACETS_DE.begutachtung.options, wert) : undefined
      case 'wer': return of(FACETS_DE.weg.options[art], wert) && `${FACETS_DE.weg.label}: ${of(FACETS_DE.weg.options[art], wert)}`
      case 'nachher': return of(AFTER_MOVING_DE.chip, wert)
      case 'eu': return wert === 'umsetzung' ? 'Setzt EU-Recht um' : undefined
      case 'thema': return wert === 'ohne' ? TOPIC_DE.none : wert === 'andere' ? 'unbekanntes Thema' : `Thema: ${wert}`
      case 'ministry': return wert === 'andere' ? 'unbekanntes Ministerium' : `Ministerium: ${row.ministerium ?? wert}`
      // Which Klubs is stored, never shown: a row per set would be a figure per Klub (`framing.md`).
      case 'eingebracht': return `${FACETS_DE.weg.label}: bestimmte Klubs`
      case 'gp': return `Zeitraum: GP ${wert}`
      case 'landtag': {
        const parts = landtagParts(wert)
        const period = parts ? LAND_PERIODS[parts.land]?.find((p) => p.id === parts.id) : undefined
        return parts && period ? `Zeitraum: ${landPeriodChipDe(parts.land, period)}` : undefined
      }
      case 'zeitraum': return 'Eigener Zeitraum'
      case 'q': return 'Suchbegriff'
    }
  })()
  return name ?? `${param}=${wert}`
}

const MINISTERIEN_GAP = gapDe('unavailable', 'die Namen der Ministerien. Ihre Feeds und Kalender stehen deshalb mit der Abkürzung des Ministeriums da.')

/**
 * Names for the page classes of `server/utils/zaehlung/klassen.ts`. A class
 * that counts one page carries that page's name (`PAGE_NAME_DE`,
 * 09.12.2026); a class of many pages, a page that is gone, or a file is
 * named here. A list is „Liste der …" here, not its page's name: the table
 * counts its single pages in rows beside it.
 */
const KLASSE_NAME: Record<string, string> = {
  start: PAGE_NAME_DE['/'],
  // Counted since 10.12.2026, the day the levels' pages were made.
  'ebene-eu': PAGE_NAME_DE[EU_PATH],
  'ebene-bund': PAGE_NAME_DE[BUND_PATH],
  'ebene-laender': PAGE_NAME_DE[LAENDER_PATH],
  // Until 10.12.2026 the one list of Bund and Länder at `/entwuerfe`; the
  // Bund's list at `/bund/entwuerfe` since, under the same key.
  entwuerfe: 'Liste der Entwürfe des Bundes',
  // Counted since 10.12.2026: `/laender/alle` and each Land's list.
  'entwuerfe-laender': 'Listen der Entwürfe der Länder',
  'entwurf-bund': 'Entwürfe des Bundes',
  // Split by Land below its row (`ZugriffeSeite.laender`, 18.12.2026).
  'entwurf-land': 'Entwürfe der Länder',
  // Counted on their own since 14.11.2026; before, under „Andere Seiten".
  'vorlage-bund': 'Vorlagen und Anträge ohne Entwurf',
  // Counted on their own since 11.12.2026; before, under „Andere Seiten".
  grundsatzgesetz: 'Grundsatzgesetze des Bundes',
  landesgesetz: 'Landesgesetze ohne zugeordneten Entwurf',
  // Counted on their own since 15.11.2026; before, under „Andere Seiten".
  anliegen: `Liste der ${ANLIEGEN_SECTION_DE}`,
  'anliegen-gegenstand': 'Petitionen, Bürgerinitiativen, Volksbegehren und Petitionen an den Bundesrat',
  // „EU-Recht in Österreich“ and every act's page (`klassen.ts`), so not the page's name.
  'eu-recht': 'EU-Recht',
  // Counted since 10.12.2026; before, a section of „EU-Recht in Österreich“.
  'eu-vorhaben': `Liste der ${PAGE_NAME_DE[EU_VORHABEN_PATH]}`,
  // Counted on their own since 15.11.2026.
  'eu-initiative': 'Vorhaben der EU-Kommission',
  'eu-vorschlag': 'Vorschläge der EU-Kommission',
  'eu-buergerinitiative': 'Europäische Bürgerinitiativen',
  // Counted since 10.12.2026; before, a section of the EU's page.
  'eu-anliegen': 'Liste der Europäischen Bürgerinitiativen',
  wege: PAGE_NAME_DE[WEGE_PATH],
  // A page from 16.11.2026 until 10.12.2026, `/eu-recht/wege`; before and
  // since, the EU's ways stand on `/wege`. Its counts stay, the row stands
  // in the lighter gray.
  'eu-wege': 'Wege der Gesetzgebung in der EU',
  // Counted since 23.12.2026, the day the page was made; its second and third part since the day after.
  vision: PAGE_NAME_DE['/vision'],
  'vision-luecken': PAGE_NAME_DE['/vision/luecken'],
  'vision-aenderungen': PAGE_NAME_DE['/vision/aenderungen'],
  // A page until 23.12.2026, whose place the vision took; its counts stay,
  // the row stands in the lighter gray.
  datenlage: 'Datenlage der Quellen',
  // Counted since 19.11.2026, the day the page was made.
  genauigkeit: PAGE_NAME_DE['/genauigkeit'],
  // Counted since 28.11.2026, the day the page was made.
  zahlen: PAGE_NAME_DE['/zahlen'],
  // Counted since 29.11.2026, the day the pages were made.
  rechtslage: PAGE_NAME_DE['/rechtslage'],
  daten: PAGE_NAME_DE['/daten'],
  // A page of its own since 16.11.2026; before, a section of the Impressum.
  quellen: PAGE_NAME_DE['/quellen'],
  // Counted since 17.11.2026; before, `/suche` redirected and was not counted.
  suche: PAGE_NAME_DE['/suche'],
  // A page until 14.11.2026; its counts stay, the row stands in the lighter gray.
  'so-funktionierts': 'So funktioniert’s',
  // Counted since 11.12.2026, the day the page was made.
  abonnieren: PAGE_NAME_DE['/abonnieren'],
  // Counted since 23.12.2026, the day the page was made.
  workshop: PAGE_NAME_DE['/workshop'],
  ueber: PAGE_NAME_DE['/ueber'],
  impressum: PAGE_NAME_DE['/impressum'],
  datenschutz: PAGE_NAME_DE['/datenschutz'],
  zugriffe: PAGE_NAME_DE['/zugriffe'],
  // Made 30.11.2026; counted from the day „Feedback zum Monitor" is
  // switched on (`siteFeedback`), since the page answers 404 before.
  feedback: PAGE_NAME_DE['/feedback'],
  sonstige: 'Andere Seiten',
  feed: 'RSS-Feed (feed.xml)',
  kalender: 'Fristen-Kalender (kalender.ics)',
  'frist-kalender': 'Frist eines Entwurfs (.ics)',
}

/**
 * Page classes whose pages no longer exist. Their counts stay in the sums,
 * the row stands in the muted gray; when each class was counted lives in
 * the comments above, not on the page.
 */
const KLASSE_ENTFALLEN = new Set(['so-funktionierts', 'eu-wege', 'datenlage'])
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <BackLink :to="DATEN_BACK_DE.to" :label="DATEN_BACK_DE.label" />
    <h1 class="page-title">
      {{ DATEN_TITLE_DE.zugriffe }}
    </h1>
    <p class="mt-3 leading-relaxed text-ink-secondary">
      Der Monitor zählt, wie oft seine Seiten aufgerufen werden, und von
      welchen Domains Besuche kommen – als Summe je Tag, ohne IP-Adresse,
      Cookie oder Kennung. Wer was gelesen hat, lässt sich daraus nicht
      ablesen; wie das gezählt wird, steht unter
      <NuxtLink to="/datenschutz#zaehlung" class="link-inline">Datenschutz</NuxtLink>.
    </p>

    <FetchGate
      :status="status"
      :error="error"
      :data="data"
      loading-label="Zahlen werden geladen …"
      state-class="mt-10"
      @retry="refresh()"
    >
      <template #default="{ data: stats }">
        <ProseSection id="tage" heading="Seitenaufrufe je Tag" first>
          <p v-if="!stats.seit">
            Noch ist kein voller Tag gezählt. Die Zahlen erscheinen hier ab
            dem Tag nach dem Beginn der Zählung.
          </p>
          <template v-else>
            <p>
              Gezählt {{ stats.stand
                ? `vom ${formatDateDe(stats.seit)} bis ${formatDateTimeDe(stats.stand)} Uhr`
                : `seit ${formatDateDe(stats.seit)}` }}:
              <strong class="font-semibold text-ink">{{ formatNumberDe(stats.gesamt.seiten) }}
                Seitenaufrufe</strong>,
              dazu {{ formatNumberDe(stats.gesamt.feedKalender) }} Abrufe von
              Abonnements (RSS-Feed und Kalender) und
              {{ formatNumberDe(stats.gesamt.bots) }} Zugriffe von Programmen
              wie Suchmaschinen.
            </p>
            <p>
              Das sind keine Personen: Wer wiederkommt, zählt erneut, und ein
              Feedreader fragt mehrmals am Tag nach. Klicks innerhalb des
              Monitors fehlen meist, und nicht jedes Programm gibt sich zu
              erkennen, ein Teil der Seitenaufrufe kann also von Software
              stammen.
            </p>
            <p v-if="umzug">
              Seit {{ formatDateDe(umzug.day) }} läuft der Monitor unter
              {{ umzug.to }}, davor lief er unter {{ umzug.from }}.
            </p>
            <ZugriffeChart :tage="stats.tage" class="mt-6" />
            <!-- The pager stands at the foot inside the frame. -->
            <TableFrame class="mt-4">
              <table :class="TABLE">
                <caption class="sr-only">
                  Seitenaufrufe je Tag, neuester Tag zuerst
                </caption>
                <thead :class="TABLE_HEAD" class="text-left">
                  <tr>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]">Datum</th>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Seitenaufrufe</th>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Abonnements</th>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Programme</th>
                  </tr>
                </thead>
                <tbody :class="TABLE_BODY" class="text-ink">
                  <tr v-for="row in tage.shown.value" :key="row.tag">
                    <th scope="row" :class="TD" class="whitespace-nowrap text-left font-normal">
                      {{ formatDateWeekdayDe(row.tag) }}
                    </th>
                    <td :class="TD" class="text-right font-medium">{{ formatNumberDe(row.seiten) }}</td>
                    <td :class="TD" class="text-right">{{ formatNumberDe(row.feedKalender) }}</td>
                    <td :class="TD" class="text-right text-ink-muted">{{ formatNumberDe(row.bots) }}</td>
                  </tr>
                </tbody>
              </table>
              <ListMore
                :visible="tage.visible.value"
                :total="stats.tage.length"
                :step="TAGE_STEP"
                @more="tage.more()"
                @all="tage.all()"
              />
            </TableFrame>
          </template>
        </ProseSection>

        <ProseSection v-if="stats.seit" id="seiten" heading="Was aufgerufen wird">
          <TableFrame
            v-for="(tabelle, i) in [
              { kopf: 'Seite', zahl: 'Aufrufe', caption: 'Seitenaufrufe seit Beginn der Zählung nach Art der Seite, die Entwürfe der Länder auch je Land', zeilen: stats.nachSeite, liste: nachSeite },
              { kopf: 'Abonnement', zahl: 'Abrufe', caption: 'Abrufe von Feed und Kalenderdateien seit Beginn der Zählung', zeilen: stats.nachAbo, liste: nachAbo },
            ]"
            :key="tabelle.kopf"
            :class="i ? 'mt-4' : 'mt-6'"
          >
            <table :class="TABLE">
              <caption class="sr-only">
                {{ tabelle.caption }}
              </caption>
              <thead :class="TABLE_HEAD" class="text-left">
                <tr>
                  <th scope="col" :class="[TH, TABLE_HEAD_CELL]">{{ tabelle.kopf }}</th>
                  <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">{{ tabelle.zahl }}</th>
                </tr>
              </thead>
              <tbody :class="TABLE_BODY" class="text-ink">
                <template v-for="row in tabelle.liste.shown.value" :key="row.klasse">
                  <tr :class="KLASSE_ENTFALLEN.has(row.klasse) && 'text-ink-muted'">
                    <th scope="row" :class="TD" class="text-left font-normal">
                      {{ KLASSE_NAME[row.klasse] ?? row.klasse }}<span
                        v-if="KLASSE_ENTFALLEN.has(row.klasse)"
                        class="sr-only"
                      > (gibt es nicht mehr)</span>
                    </th>
                    <td :class="TD" class="text-right">{{ formatNumberDe(row.aufrufe) }}</td>
                  </tr>
                  <!--
                    The row's views again by Land, indented under it: parts of
                    the row above, not pages ranked beside it, so the pager
                    counts the group as one (18.12.2026, maintainer). In the
                    rows' ink, since the grey marks a page that is gone
                    (`KLASSE_ENTFALLEN`).
                  -->
                  <tr v-for="teil in row.laender ?? []" :key="`${row.klasse}/${teil.land}`">
                    <th scope="row" :class="TD" class="pl-8 text-left font-normal">
                      <span class="sr-only">davon </span>{{ LAND_NAME[teil.land] }}
                    </th>
                    <td :class="TD" class="text-right">{{ formatNumberDe(teil.aufrufe) }}</td>
                  </tr>
                </template>
              </tbody>
            </table>
            <ListMore
              :visible="tabelle.liste.visible.value"
              :total="tabelle.zeilen.length"
              :step="SEITEN_STEP"
              @more="tabelle.liste.more()"
              @all="tabelle.liste.all()"
            />
          </TableFrame>
        </ProseSection>

        <ProseSection v-if="stats.seit" id="abonnements" heading="Welche Abonnements abgerufen werden">
          <p v-if="!stats.nachQuelle.seit">
            Je Quelle erscheinen die Abrufe hier ab dem ersten vollen Tag; bis
            dahin steht oben nur die Summe.
          </p>
          <template v-else>
            <p>
              Gezählt seit {{ formatDateDe(stats.nachQuelle.seit) }}, je Quelle;
              davor und für die Frist eines einzelnen Entwurfs steht oben nur die
              Summe. Ein Abonnement, das seither nicht abgerufen wurde, fehlt.
            </p>
            <p>
              Dienste wie Feedly rufen einen Feed einmal für alle ihre Nutzer ab
              und zählen deshalb als Programme. Manche nennen dabei die Zahl
              ihrer Abonnenten. Die letzte Spalte zählt die jüngste Angabe jedes
              Dienstes aus den letzten sieben Tagen zusammen; prüfen lässt sie
              sich nicht. Bei den Feeds einer Liste wird sie nicht gespeichert;
              dort steht ein Strich.
            </p>
            <GapNote v-if="!stats.nachQuelle.ministerienLesbar" :text="MINISTERIEN_GAP" class="mt-2 text-sm" />
            <p v-if="!stats.nachQuelle.zeilen.length">
              Seither wurde kein Abonnement abgerufen.
            </p>
            <TableFrame v-else class="mt-6">
              <table :class="TABLE">
                <caption class="sr-only">
                  Abrufe von Feed und Kalender je Quelle seit {{ formatDateDe(stats.nachQuelle.seit) }}
                </caption>
                <thead :class="TABLE_HEAD" class="text-left">
                  <tr>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]">Abonnement</th>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Abrufe</th>
                    <!-- Soft hyphens: four columns fit a phone only when the long heads may break. -->
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Pro&shy;gramme</th>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Abon&shy;nenten laut Feed&shy;dienst</th>
                  </tr>
                </thead>
                <tbody :class="TABLE_BODY" class="text-ink">
                  <tr v-for="row in nachQuelle.shown.value" :key="`${row.art}|${row.quelle}|${row.teil}`">
                    <th scope="row" :class="TD" class="text-left font-normal">{{ aboName(row) }}</th>
                    <td :class="TD" class="text-right">{{ formatNumberDe(row.aufrufe) }}</td>
                    <td :class="TD" class="text-right text-ink-muted">{{ formatNumberDe(row.bots) }}</td>
                    <td :class="TD" class="text-right">
                      <template v-if="row.abonnenten !== null">{{ formatNumberDe(row.abonnenten) }}</template>
                      <!-- A list's feed (`feed:liste/…`) keeps no subscriber figure (`abonnentenGelten`): every filter is an address of its own. -->
                      <template v-else><span aria-hidden="true">–</span><span class="sr-only">{{ row.art === 'feed' && row.quelle === 'liste' ? 'nicht gespeichert' : 'keine Angabe' }}</span></template>
                    </td>
                  </tr>
                </tbody>
              </table>
              <ListMore
                :visible="nachQuelle.visible.value"
                :total="stats.nachQuelle.zeilen.length"
                :step="SEITEN_STEP"
                @more="nachQuelle.more()"
                @all="nachQuelle.all()"
              />
            </TableFrame>
          </template>
        </ProseSection>

        <!--
          A filtered list's feed by filter value (22.12.2026, maintainer):
          each value on its own, never a fetch's combination; the Klub sets
          as one row, summed by the server (`nachFilter`).
        -->
        <ProseSection v-if="stats.seit" id="filter" heading="Wonach Feeds filtern">
          <p v-if="!stats.nachFilter.seit">
            Je Filterwert erscheinen die Abrufe der Feeds gefilterter Listen
            hier ab dem ersten vollen Tag.
          </p>
          <template v-else>
            <p>
              Gezählt seit {{ formatDateDe(stats.nachFilter.seit) }}: wie oft
              der Feed einer gefilterten Liste mit einem Filterwert abgerufen
              wurde, jeder Wert für sich. Ein Abruf mit zwei Filtern zählt bei
              beiden; die Zusammenstellung eines Abrufs wird nicht gezählt.
            </p>
            <p>
              Jeder Abruf zählt, und ein Feedreader fragt mehrmals am Tag nach:
              Die Zahlen sind Abrufe, keine Personen. Bei den Klubs zeigt diese
              Seite nur, dass welche gewählt waren, nicht welche; was gespeichert
              wird, steht unter
              <NuxtLink to="/datenschutz#zaehlung" class="link-inline">Datenschutz</NuxtLink>.
            </p>
            <p v-if="!stats.nachFilter.zeilen.length">
              Seither wurde kein Feed einer gefilterten Liste abgerufen.
            </p>
            <TableFrame v-else class="mt-6">
              <table :class="TABLE">
                <caption class="sr-only">
                  Abrufe von Feeds gefilterter Listen je Filterwert seit {{ formatDateDe(stats.nachFilter.seit) }}
                </caption>
                <thead :class="TABLE_HEAD" class="text-left">
                  <tr>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]">Filterwert</th>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]">Liste</th>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Abrufe</th>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Pro&shy;gramme</th>
                  </tr>
                </thead>
                <tbody :class="TABLE_BODY" class="text-ink">
                  <tr v-for="row in nachFilter.shown.value" :key="`${row.liste}|${row.param}=${row.wert}`">
                    <th scope="row" :class="TD" class="text-left font-normal">{{ filterName(row) }}</th>
                    <td :class="TD">{{ FILTER_LISTE_NAME[row.liste] }}</td>
                    <td :class="TD" class="text-right">{{ formatNumberDe(row.aufrufe) }}</td>
                    <td :class="TD" class="text-right text-ink-muted">{{ formatNumberDe(row.bots) }}</td>
                  </tr>
                </tbody>
              </table>
              <ListMore
                :visible="nachFilter.visible.value"
                :total="stats.nachFilter.zeilen.length"
                :step="SEITEN_STEP"
                @more="nachFilter.more()"
                @all="nachFilter.all()"
              />
            </TableFrame>
          </template>
        </ProseSection>

        <!--
          The program column again, by the kind of program a user agent
          claims (15.12.2026, maintainer). The names come from the closed
          lists of `shared/utils/programme.ts`, never from a user agent.
        -->
        <ProseSection v-if="stats.seit" id="programme" heading="Welche Programme zugreifen">
          <p v-if="!stats.nachProgramm.seit">
            Je Art erscheinen die Zugriffe hier ab dem ersten vollen Tag; bis
            dahin steht oben nur die Summe.
          </p>
          <template v-else>
            <p>
              Gezählt seit {{ formatDateDe(stats.nachProgramm.seit) }}, je Art
              und bei bekannten Anbietern je Anbieter. Manche Programme, etwa
              KI-Assistenten, zählten davor als Seitenaufrufe.
            </p>
            <p>
              KI-Crawler sammeln Seiten für KI-Modelle und KI-Suchen. Ein
              KI-Assistent ruft eine Seite ab, wenn eine Person ihn fragt.
              Erkannt wird ein Programm an seiner Browserangabe; prüfen lässt
              sie sich nicht.
            </p>
            <p v-if="!stats.nachProgramm.zeilen.length">
              Seither hat kein Programm zugegriffen.
            </p>
            <TableFrame v-else class="mt-6">
              <table :class="TABLE">
                <caption class="sr-only">
                  Zugriffe von Programmen nach Art des Programms seit {{ formatDateDe(stats.nachProgramm.seit) }}
                </caption>
                <thead :class="TABLE_HEAD" class="text-left">
                  <tr>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]">Programm</th>
                    <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Zugriffe</th>
                  </tr>
                </thead>
                <tbody :class="TABLE_BODY" class="text-ink">
                  <tr v-for="row in nachProgramm.shown.value" :key="`${row.art}/${row.anbieter}`">
                    <th scope="row" :class="TD" class="text-left font-normal">{{ programmNameDe(row.art, row.anbieter) }}</th>
                    <td :class="TD" class="text-right">{{ formatNumberDe(row.aufrufe) }}</td>
                  </tr>
                </tbody>
              </table>
              <ListMore
                :visible="nachProgramm.visible.value"
                :total="stats.nachProgramm.zeilen.length"
                :step="SEITEN_STEP"
                @more="nachProgramm.more()"
                @all="nachProgramm.all()"
              />
            </TableFrame>
          </template>
        </ProseSection>

        <ProseSection v-if="stats.seit" id="herkunft" heading="Woher Besuche kommen">
          <p>
            Domains erscheinen ab fünf Besuchen, damit ein einzelner Link von
            einer privaten Seite hier nicht auftaucht. Gezählt sind nur Besuche
            über einen Link: Wer über ein Lesezeichen oder eine App kommt, fehlt
            hier.
          </p>
          <p v-if="!stats.herkunft.length">
            Bisher ist keine verweisende Domain gezählt.
          </p>
          <TableFrame v-else class="mt-6">
            <table :class="TABLE">
              <caption class="sr-only">
                Die häufigsten verweisenden Domains seit Beginn der Zählung
              </caption>
              <thead :class="TABLE_HEAD" class="text-left">
                <tr>
                  <th scope="col" :class="[TH, TABLE_HEAD_CELL]">Domain</th>
                  <th scope="col" :class="[TH, TABLE_HEAD_CELL]" class="text-right">Besuche</th>
                </tr>
              </thead>
              <tbody :class="TABLE_BODY" class="text-ink">
                <tr v-for="row in stats.herkunft" :key="row.host">
                  <th scope="row" :class="TD" class="break-all text-left font-normal">{{ row.host }}</th>
                  <td :class="TD" class="text-right">{{ formatNumberDe(row.aufrufe) }}</td>
                </tr>
              </tbody>
            </table>
          </TableFrame>
        </ProseSection>
      </template>
    </FetchGate>
  </div>
</template>
