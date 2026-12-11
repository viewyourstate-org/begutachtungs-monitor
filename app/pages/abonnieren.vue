<script setup lang="ts">
/**
 * „Fristen abonnieren" (11.12.2026): every subscription the monitor offers,
 * and what each kind of link does. Until then the links stood in a fold on
 * every list and the explanation on `/ueber` („Abonnieren"), which now
 * points here: each fact on one page.
 *
 * The links come first, one row per source in four groups, the
 * explanation after them (maintainer, 11.12.2026: with the explanation on
 * top and three lines per source „it takes quite long until I find what I
 * need"). A builder that chose sources before showing links was weighed
 * and not built: the feeds are one per source, never mixed (25.10.2026), so
 * it would only filter a list that fits a screen.
 *
 * The ministries are the ones that sent a draft within the last twelve
 * months (`subscribeMinistries`): the period's list still names ministries
 * of the government before, whose feeds stay empty. Their feed is RSS
 * alone; `kalender.ics` has no ministry scope. Should the list not load,
 * the group says so and where the feed still is, and the rest of the page
 * stands: it touches no other endpoint.
 *
 * Each row carries its anchor (`subscribeAnchorOf`), so the line on a list
 * leads to its own source. What is counted when a calendar or reader
 * fetches an address stands on `/datenschutz#feeds`, not here.
 */
import { LAND_CODES, SOURCE_NAME, type SourceCode } from '#shared/utils/laender'
import { gapDe } from '#shared/utils/gaps'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import type { SubscribeMinistry } from '#shared/utils/subscribeMinistries'
import { feedUrlsOf } from '~/composables/useFeedUrls'
import { SUBSCRIBE_DE, subscribeAnchorOf } from '~/utils/subscribe'
import GapNote from '~/components/ui/GapNote.vue'

usePageSeo({
  title: PAGE_NAME_DE['/abonnieren'],
  description:
    'Die Begutachtungsfristen des Bundes, jedes Ministeriums und jedes Landes als Kalender-Abo oder RSS-Feed, ohne Registrierung.',
})

const { siteUrl } = useRuntimeConfig().public
const rowOf = (code: SourceCode, name: string) => ({ code, name, anchor: subscribeAnchorOf(code), ...feedUrlsOf(siteUrl, code) })
const bund = rowOf('bund', 'Alle Entwürfe des Bundes')
const laender = LAND_CODES.map((code) => rowOf(code, SOURCE_NAME[code]))

const { data: ministryData, error: ministryError } = await useFetch<{ ministries: SubscribeMinistry[] }>(
  '/api/abonnieren/ministerien',
  { key: 'abonnieren-ministerien' },
)
const ministries = computed(() => ministryData.value?.ministries ?? null)
const MINISTRY_GAP = gapDe(
  'unavailable',
  'die Liste der Ministerien. Den Feed eines Ministeriums gibt es auch über den Filter „Ministerien“ auf der Liste der Entwürfe des Bundes.',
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

    <!-- Rows, not running text: a hairline between them, the name left and
         the links after it from `sm`, the name over the links below it.
         Links set apart by a gap, no dot (`docs/decisions/ui.md`); a plain
         <a> for `webcal://`, which opens an app, not a page
         (`SubscribeLinks`). -->
    <section aria-labelledby="abo-bund" class="mt-8">
      <h2 id="abo-bund" class="card-heading">
        Bund
      </h2>
      <ul role="list" class="mt-1 divide-rows text-sm">
        <li :id="bund.anchor" class="flex scroll-mt-24 flex-col gap-x-4 sm:flex-row sm:items-center">
          <span class="pt-2 text-ink sm:w-56 sm:shrink-0 sm:pt-0">{{ bund.name }}</span>
          <span class="flex flex-wrap gap-x-4">
            <a :href="bund.webcalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.apple }}</a>
            <ExternalLink :href="bund.googleCalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.google }}</ExternalLink>
            <ExternalLink :href="bund.feedUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.rss }}</ExternalLink>
          </span>
        </li>
      </ul>
    </section>

    <section id="ministerien" aria-labelledby="abo-ministerien" class="mt-8 scroll-mt-24">
      <h2 id="abo-ministerien" class="card-heading">
        Ministerien
      </h2>
      <p class="mt-1 text-sm text-ink-secondary">
        Nur die Entwürfe eines Ministeriums, als RSS-Feed; einen Kalender je
        Ministerium gibt es nicht. Genannt sind die Ministerien, die in den
        letzten zwölf Monaten einen Entwurf in Begutachtung geschickt haben.
        Jedes andere hat seinen Feed über den Filter „Ministerien“ auf der
        <NuxtLink to="/bund/entwuerfe" class="link-inline">Liste der Entwürfe des Bundes</NuxtLink>.
      </p>
      <ul v-if="ministries" role="list" class="mt-1 divide-rows text-sm">
        <li
          v-for="m in ministries"
          :key="m.code"
          class="flex items-center justify-between gap-x-4"
        >
          <span class="py-2 text-ink">{{ m.name }}</span>
          <ExternalLink
            :href="`/feed.xml?ressort=${encodeURIComponent(m.code)}`"
            class="inline-flex min-h-target shrink-0 items-center link-inline"
          >{{ SUBSCRIBE_DE.rss }}</ExternalLink>
        </li>
      </ul>
      <GapNote v-else-if="ministryError" :text="MINISTRY_GAP" class="mt-2 text-sm" />
    </section>

    <section aria-labelledby="abo-laender" class="mt-8">
      <h2 id="abo-laender" class="card-heading">
        Länder
      </h2>
      <ul role="list" class="mt-1 divide-rows text-sm">
        <li
          v-for="row in laender"
          :id="row.anchor"
          :key="row.code"
          class="flex scroll-mt-24 flex-col gap-x-4 sm:flex-row sm:items-center"
        >
          <span class="pt-2 text-ink sm:w-56 sm:shrink-0 sm:pt-0">{{ row.name }}</span>
          <span class="flex flex-wrap gap-x-4">
            <a :href="row.webcalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.apple }}</a>
            <ExternalLink :href="row.googleCalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.google }}</ExternalLink>
            <ExternalLink :href="row.feedUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.rss }}</ExternalLink>
          </span>
        </li>
      </ul>
    </section>

    <!-- Its own group: these items publish no Frist, so a feed is all there
         is to subscribe to (23.11.2026). -->
    <section id="parlament" aria-labelledby="abo-parlament" class="mt-8 scroll-mt-24">
      <h2 id="abo-parlament" class="card-heading">
        {{ SUBSCRIBE_DE.parlamentName }}
      </h2>
      <p class="mt-1 flex items-center justify-between gap-x-4 text-sm">
        <span class="py-2 text-ink">Vorlagen und Anträge, zu denen gerade eine Stellungnahme möglich ist; ohne veröffentlichte Frist, daher kein Kalender</span>
        <ExternalLink href="/feed.xml?quelle=parlament" class="inline-flex min-h-target shrink-0 items-center link-inline">
          {{ SUBSCRIBE_DE.rss }}
        </ExternalLink>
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
