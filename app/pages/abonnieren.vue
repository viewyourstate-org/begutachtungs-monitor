<script setup lang="ts">
/**
 * „Kalender und Feeds abonnieren" („Fristen abonnieren" from 11. to 22.12.2026): every subscription the monitor offers,
 * and what each kind of link does. Until then the links stood in a fold on
 * every list and the explanation on `/ueber` („Abonnieren"), which now
 * points here: each fact on one page.
 *
 * The links come first, one row per source in four groups (Bund,
 * Ministerien, Parlament, Länder: top down, as a law goes), the
 * explanation after them (maintainer, 11.12.2026: with the explanation on
 * top and three lines per source „it takes quite long until I find what I
 * need"). A builder that chose sources before showing links was weighed
 * and not built: the feeds are one per source, never mixed (25.10.2026), so
 * it would only filter a list that fits a screen.
 *
 * The ministries are the ones that sent a draft within the last twelve
 * months (`subscribeMinistries`): the period's list still names ministries
 * of the government before, whose feeds stay empty. Each has a calendar
 * (`?ressort=`, 11.12.2026) and a feed, which since 22.12.2026 is the
 * Bund's list filtered to the ministry (`ministryFeedPathOf`; maintainer:
 * one ministry, one feed, exactly the list). `/feed.xml?ressort=` still
 * answers for those subscribed to it, and no page offers it. The list comes late (`useLateFetch`, 11.12.2026): the server
 * waits two seconds at most for it, and meanwhile the group says it is on
 * its way. Should it not load, the group says so and where the
 * subscriptions still are, and the rest of the page
 * stands: it touches no other endpoint.
 *
 * Each row carries its anchor (`sourceSlug`), so the line on a list
 * leads to its own source. After the sources, a paragraph on the feed of a
 * filtered list (22.12.2026): its link stands on the list itself, so
 * nothing here to click but the lists. What is counted when a calendar or reader
 * fetches an address stands on `/datenschutz#feeds`, not here.
 */
import { LAND_CODES, LAND_DRAFTS_MISSING, SOURCE_NAME, type SourceCode, landDraftsClosedDe, sourceSlug } from '#shared/utils/laender'
import { gapDe } from '#shared/utils/gaps'
import { RSS_MAX_ITEMS } from '#shared/utils/feedCap'
import { BUND_DRAFTS_PATH, LAENDER_DRAFTS_PATH } from '#shared/utils/levelPaths'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import type { SubscribeMinistry } from '#shared/utils/subscribeMinistries'
import { feedUrlsOf } from '~/composables/useFeedUrls'
import { useLateFetch } from '~/composables/useLateFetch'
import { halfState } from '~/utils/draftFilters'
import { blockStateLine } from '~/utils/lateBlocks'
import { SUBSCRIBE_DE, SUBSCRIBE_LAENDER_ANCHOR } from '~/utils/subscribe'
import GapNote from '~/components/ui/GapNote.vue'
import SubscribeRow from '~/components/ui/SubscribeRow.vue'

usePageSeo({
  title: PAGE_NAME_DE['/abonnieren'],
  description:
    'Die Begutachtungsfristen des Bundes, jedes Ministeriums und der Länder als Kalender-Abo oder RSS-Feed, ohne Registrierung.',
})

const { siteUrl } = useRuntimeConfig().public
const rowOf = (code: SourceCode, name: string) => ({ code, name, anchor: sourceSlug(code), ...feedUrlsOf(siteUrl, code) })
const bund = rowOf('bund', 'Alle Entwürfe des Bundes')
const laender = LAND_CODES.filter((code) => !LAND_DRAFTS_MISSING.includes(code)).map((code) => rowOf(code, SOURCE_NAME[code]))
/* A Land whose drafts are not read has nothing to subscribe to: said under
 * the rows, at the anchor its row had, in one sentence for all of them. Nor one whose Gesetzesentwürfe are
 * not (Tirol): its Verordnungsentwürfe carry no Frist, so its calendar
 * would be empty. Its two addresses go on answering, with the reason. */
const laenderClosed = LAND_DRAFTS_MISSING.map((code) => gapDe('outOfScope', `${landDraftsClosedDe(code)}.`))

/* Until 11.12.2026 awaited with no deadline, so a cold list held the whole
 * page. 10 s, as the dashboard's Ministerialentwürfe: it reads the cached
 * lists of the Bund's feed. */
const { data: ministryData, error: ministryError } = useLateFetch<{ ministries: SubscribeMinistry[] }>(
  '/api/abonnieren/ministerien',
  () => ({}),
  { timeout: 10000, key: 'abonnieren' },
)
const ministryState = computed(() => halfState(true, ministryData.value, ministryError.value))
const ministries = computed(() =>
  ministryData.value?.ministries.map((m) => ({ ...m, ...feedUrlsOf(siteUrl, 'bund', m.code) })) ?? null)
/* While the list is on its way: the lists' words for a block not there yet. */
const MINISTRY_LOADING = blockStateLine('Die Ministerien', 'plural', 'loading')
const MINISTRY_GAP = gapDe(
  'unavailable',
  'die Liste der Ministerien. Die Abos eines Ministeriums gibt es auch über den Filter „Ministerien“ auf der Liste der Entwürfe des Bundes.',
)
</script>

<template>
  <div class="mx-auto w-full max-w-3xl">
    <h1 class="page-title">
      {{ PAGE_NAME_DE['/abonnieren'] }}
    </h1>
    <p class="mt-2 text-ink-secondary">
      Neue Entwürfe und ihre Fristen im Kalender oder Feed-Reader, den man
      ohnehin nutzt, ohne Registrierung. Jede Quelle ist ein eigenes Abo.
      <a href="#wie" class="link-inline">Was die Links tun</a>, steht am Ende der Seite.
    </p>

    <!-- Rows, not running text, a hairline between them (`SubscribeRow`).
         Top down, the way a law goes: the Bund, its ministries, its
         Parliament, then the Länder (maintainer, 11.12.2026). -->
    <section aria-labelledby="abo-bund" class="mt-8">
      <h2 id="abo-bund" class="card-heading">
        Bund
      </h2>
      <ul role="list" class="mt-1 divide-rows text-sm">
        <SubscribeRow :id="bund.anchor" :webcal-url="bund.webcalUrl" :google-cal-url="bund.googleCalUrl" :feed-url="bund.feedUrl">
          {{ bund.name }}
        </SubscribeRow>
      </ul>
    </section>

    <section id="ministerien" aria-labelledby="abo-ministerien" class="mt-8 scroll-mt-24">
      <h2 id="abo-ministerien" class="card-heading">
        Ministerien
      </h2>
      <p class="mt-1 text-sm text-ink-secondary">
        Nur die Entwürfe eines Ministeriums. Der Kalender trägt die Fristen
        seiner Begutachtungen ein; der RSS-Feed bringt alles, was die Liste
        der Entwürfe des Bundes zeigt, wenn dort dieses Ministerium gewählt
        ist. Genannt sind die Ministerien, die
        in den letzten zwölf Monaten einen Entwurf in Begutachtung geschickt
        haben; die Abos jedes anderen gibt es über den Filter „Ministerien“
        auf der
        <NuxtLink :to="BUND_DRAFTS_PATH" class="link-inline">Liste der Entwürfe des Bundes</NuxtLink>.
      </p>
      <ul v-if="ministries" role="list" class="mt-1 divide-rows text-sm">
        <SubscribeRow
          v-for="m in ministries"
          :key="m.code"
          :webcal-url="m.webcalUrl"
          :google-cal-url="m.googleCalUrl"
          :feed-url="m.feedUrl"
        >
          {{ m.name }}
        </SubscribeRow>
      </ul>
      <p v-else-if="ministryState === 'loading'" class="mt-2 text-sm text-ink-muted">
        {{ MINISTRY_LOADING }}
      </p>
      <GapNote v-else-if="ministryState === 'failed'" :text="MINISTRY_GAP" class="mt-2 text-sm" />
    </section>

    <!-- Its own group: these items publish no Frist, so a feed is all there
         is to subscribe to (23.11.2026). Two feeds by what an item is, never
         by where it stands (11.12.2026, `VORLAGEN_FEED_PARTS`): a Vorlage
         the plenary has debated stays in its feed while its window runs. -->
    <section id="parlament" aria-labelledby="abo-parlament" class="mt-8 scroll-mt-24">
      <h2 id="abo-parlament" class="card-heading">
        {{ SUBSCRIBE_DE.parlamentName }}
      </h2>
      <p class="mt-1 text-sm text-ink-secondary">
        Regierungsvorlagen und Anträge, zu denen gerade eine Stellungnahme
        möglich ist, bis zum Beschluss im Bundesrat. Eine Frist wird dafür
        nicht veröffentlicht, daher gibt es keinen Kalender.
      </p>
      <ul role="list" class="mt-1 divide-rows text-sm">
        <SubscribeRow id="regierungsvorlagen" :webcal-url="null" :google-cal-url="null" feed-url="/feed.xml?quelle=parlament&art=regierungsvorlagen">
          {{ SUBSCRIBE_DE.regierungsvorlagen }}
        </SubscribeRow>
        <SubscribeRow id="antraege" :webcal-url="null" :google-cal-url="null" feed-url="/feed.xml?quelle=parlament&art=antraege">
          {{ SUBSCRIBE_DE.antraege }}
        </SubscribeRow>
      </ul>
    </section>

    <!-- `#laender`: where the Länder's lists send a reader (`SUBSCRIBE_LAENDER_ANCHOR`). -->
    <section :id="SUBSCRIBE_LAENDER_ANCHOR" aria-labelledby="abo-laender" class="mt-8 scroll-mt-24">
      <h2 id="abo-laender" class="card-heading">
        Länder
      </h2>
      <ul role="list" class="mt-1 divide-rows text-sm">
        <SubscribeRow
          v-for="row in laender"
          :id="row.anchor"
          :key="row.code"
          :webcal-url="row.webcalUrl"
          :google-cal-url="row.googleCalUrl"
          :feed-url="row.feedUrl"
        >
          {{ row.name }}
        </SubscribeRow>
      </ul>
      <div v-for="code in LAND_DRAFTS_MISSING" :id="sourceSlug(code)" :key="code" class="scroll-mt-24" />
      <GapNotes :notes="laenderClosed" class="mt-2 text-sm text-ink-secondary" />
    </section>

    <!-- A filtered list's feed (22.12.2026): its link stands on the list
         (`SubscribeLinks`, `listFeedOfferOf`), so this says where and when. -->
    <section id="auswahl" aria-labelledby="abo-auswahl" class="mt-8 scroll-mt-24">
      <h2 id="abo-auswahl" class="card-heading">
        Eine gefilterte Liste als Feed
      </h2>
      <p class="mt-1 text-sm text-ink-secondary">
        Jede Liste der Entwürfe lässt sich auch so abonnieren, wie sie
        gefiltert ist, etwa nur ein Thema auf der
        <NuxtLink :to="BUND_DRAFTS_PATH" class="link-inline">Liste der Entwürfe des Bundes</NuxtLink>
        oder nur Verordnungen auf der
        <NuxtLink :to="LAENDER_DRAFTS_PATH" class="link-inline">Liste der Entwürfe der Länder</NuxtLink>.
        Sind Filter gesetzt, steht oben auf der Liste „{{ SUBSCRIBE_DE.listFeed }}: {{ SUBSCRIBE_DE.feedLink }}“.
        Das gibt es nur für eine Liste, die bis heute reicht: In einem
        abgeschlossenen Zeitraum kommt nichts Neues hinzu. Die Sortierung
        der Liste gilt im Feed nicht. Er zeigt die {{ RSS_MAX_ITEMS }} neuesten Einträge, den
        neuesten zuerst; ein Entwurf mit laufender Frist fällt dabei nie heraus.
      </p>
    </section>

    <ProseSection id="wie" heading="Was die Links tun">
      <dl class="space-y-3">
        <div>
          <dt class="font-medium text-ink">
            {{ SUBSCRIBE_DE.apple }}
          </dt>
          <dd>
            Öffnet das Kalenderprogramm auf dem Gerät und trägt die Fristen
            als Abo ein. Das Programm fragt die Adresse danach selbst
            regelmäßig ab, neue Entwürfe erscheinen ohne weiteres Zutun.
          </dd>
        </div>
        <div>
          <dt class="font-medium text-ink">
            {{ SUBSCRIBE_DE.google }}
          </dt>
          <dd>
            Öffnet Google Kalender im Browser, um dasselbe Abo dort
            hinzuzufügen.
          </dd>
        </div>
        <div>
          <dt class="font-medium text-ink">
            {{ SUBSCRIBE_DE.rss }}
          </dt>
          <dd>
            Eine Adresse für einen Feed-Reader: Jeder neue Entwurf erscheint
            dort als Eintrag.
          </dd>
        </div>
        <div>
          <dt class="font-medium text-ink">
            Von Hand
          </dt>
          <dd>
            Die Adresse hinter „{{ SUBSCRIBE_DE.apple }}“ kopieren und im
            Kalender als Abo eintragen. Nimmt ein Kalender sie nicht an,
            hilft es meist, <span class="whitespace-nowrap">webcal://</span>
            am Anfang durch <span class="whitespace-nowrap">https://</span>
            zu ersetzen.
          </dd>
        </div>
      </dl>
    </ProseSection>
  </div>
</template>
