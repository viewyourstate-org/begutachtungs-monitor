<script setup lang="ts">
/**
 * „Fristen abonnieren" (11.12.2026): every subscription the monitor offers,
 * one section per source, and what each kind of link does. Until then the
 * links stood in a fold on every list and the explanation on `/ueber`
 * („Abonnieren"), which now points here: each fact on one page.
 *
 * A source's section carries its anchor (`subscribeAnchorOf`), so the line
 * on a list leads to its own source. The calendar's address stands written
 * out for whoever enters it by hand: a calendar without the `webcal://`
 * handler still takes it. What is counted when a calendar or reader fetches
 * the address stands on `/datenschutz#feeds`, not here.
 */
import { SOURCE_CODES } from '#shared/utils/laender'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { feedUrlsOf } from '~/composables/useFeedUrls'
import { SUBSCRIBE_DE, subscribeAnchorOf, subscribeSourceNameDe } from '~/utils/subscribe'

usePageSeo({
  title: PAGE_NAME_DE['/abonnieren'],
  description:
    'Die Begutachtungsfristen des Bundes und jedes Landes als Kalender-Abo oder RSS-Feed, ohne Registrierung.',
})

const { siteUrl } = useRuntimeConfig().public
const rows = SOURCE_CODES.map((code) => ({
  code,
  anchor: subscribeAnchorOf(code),
  name: subscribeSourceNameDe(code),
  ...feedUrlsOf(siteUrl, code),
}))
</script>

<template>
  <div class="mx-auto w-full max-w-2xl">
    <h1 class="page-title">
      {{ PAGE_NAME_DE['/abonnieren'] }}
    </h1>
    <p class="mt-2 text-ink-secondary">
      Neue Entwürfe und ihre Fristen kommen in den Kalender oder den
      Feed-Reader, den man ohnehin nutzt. Ohne Registrierung, für den Bund
      und jedes Land einzeln.
    </p>

    <ProseSection id="wie" heading="Was die Links tun" first>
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
            Jeder Kalender, der Abos kennt, nimmt auch die Adresse unter den
            Links, als Kalender-Abo eingetragen.
          </dd>
        </div>
      </dl>
      <p>
        Einen Feed nur für ein Ministerium gibt es auf der
        <NuxtLink to="/bund/entwuerfe" class="link-inline">Liste der Entwürfe des Bundes</NuxtLink>,
        sobald dort ein Ministerium gewählt ist.
      </p>
    </ProseSection>

    <ProseSection id="quellen" heading="Abos nach Quelle">
      <!-- Rows, not running text: no bullets (`prose-flow` sets them at zero specificity). -->
      <ul role="list" class="list-none divide-y divide-hairline pl-0">
        <li
          v-for="row in rows"
          :id="row.anchor"
          :key="row.code"
          class="scroll-mt-24 py-3"
        >
          <h3 class="font-medium text-ink">
            {{ row.name }}
          </h3>
          <!-- A gap between the links, no dot (`docs/decisions/ui.md`); a
               plain <a> for `webcal://`, which opens an app, not a page
               (`SubscribeLinks`). -->
          <p class="-my-1 flex flex-wrap gap-x-4 text-sm">
            <a :href="row.webcalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.apple }}</a>
            <ExternalLink :href="row.googleCalUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.google }}</ExternalLink>
            <ExternalLink :href="row.feedUrl" class="inline-flex min-h-target items-center link-inline">{{ SUBSCRIBE_DE.rss }}</ExternalLink>
          </p>
          <p class="text-sm text-ink-muted">
            Adresse des Kalenders: <span class="select-all break-all text-ink-secondary">{{ row.icsDisplayUrl }}</span>
          </p>
        </li>
        <!-- Its own row, after the sources: these items publish no Frist, so a
             feed is all there is to subscribe to (23.11.2026). -->
        <li id="parlament" class="scroll-mt-24 py-3">
          <h3 class="font-medium text-ink">
            {{ SUBSCRIBE_DE.parlamentName }}
          </h3>
          <p class="text-sm">
            <ExternalLink href="/feed.xml?quelle=parlament" class="tap-target link-inline">
              {{ SUBSCRIBE_DE.rss }}
            </ExternalLink>
            – Vorlagen und Anträge, zu denen gerade eine Stellungnahme möglich ist; ohne veröffentlichte Frist, daher kein Kalender
          </p>
        </li>
      </ul>
    </ProseSection>
  </div>
</template>
