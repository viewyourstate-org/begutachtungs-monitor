<script setup lang="ts">
/**
 * One proposal of the Commission that left the Commission —
 * `/eu-recht/vorschlag/2026/780`, by its COM number (step 3 of the EU
 * cycle, 15.11.2026): its procedure as far as the Cellar records it, and
 * the consultation behind it from the Commission's portal.
 *
 * THE DETAIL PAGES' GRAMMAR (`docs/decisions/ui.md`, „The detail pages"),
 * on their skeleton (`DetailPage`): the head (`DraftHeader`), the state
 * card of every detail page (`ProcedureCard`) with the EU rail in it
 * (`EuRail`), then a section per reached station in the rail's order
 * (`EuStationSection`). Every word comes from `euVorschlagView`.
 *
 * THE DOOR STANDS TWICE. While the portal holds an open feedback period on
 * this proposal, a door card under the state card leads to it, as on an
 * initiative's page, and the same door stands once more at the end of
 * „Vorschlag": the skeleton draws both from the view's `doors`.
 *
 * THE STRONGER ADDRESS WINS. Where the Cellar's dossier names exactly one
 * act the proposal produced and the monitor has that act's page, this
 * address answers 301 there (`EuVorschlagResponse.redirect`); with several
 * acts the page stays and links each.
 */
import type { EuVorschlagResponse } from '#shared/types'
import { EU_PROPOSAL_PATH_WORD, euPath, euProposalAddress } from '#shared/utils/eu'
import { EU_VORHABEN_PATH, LEVEL_PAGE_NAME_DE } from '#shared/utils/levelPaths'
import { todayIso } from '#shared/utils/format'
import { EU_VORSCHLAG_DE as DE, euVorschlagView } from '~/utils/euVorschlag'
import { allRoutesLink } from '~/utils/spine'
import { EU_WEGE_LINK, euWegFor, wegHref } from '~/utils/wege'

definePageMeta({
  // One address per proposal: a number with leading zeros („0780", as the
  // CELEX writes it) 301s to the plain one; anything else still 404s below.
  middleware: [
    (to) => {
      const year = String(to.params.year ?? '')
      const raw = String(to.params.number ?? '')
      const plain = raw.replace(/^0+(?=\d)/, '')
      if (raw !== plain && euProposalAddress(year, plain, todayIso()) !== null) {
        return navigateTo({ path: euPath(EU_PROPOSAL_PATH_WORD, year, plain), query: to.query, hash: to.hash }, { redirectCode: 301 })
      }
    },
  ],
})

const route = useRoute()
const address = euProposalAddress(String(route.params.year), String(route.params.number), todayIso())
if (!address) throw createError({ statusCode: 404, statusMessage: 'Vorschlag nicht gefunden', fatal: true })
const reference = `COM(${address.year}) ${address.number}`

const { data, status, error, refresh } = await useFetch<EuVorschlagResponse>(`/api/eu-recht/vorschlag/${address.year}/${address.number}`, { lazy: true })

/* The proposal became exactly one act the monitor has a page for: that page
 * is the stronger address. On the server the answer is there before the
 * page renders; on a click it arrives later, and the watcher follows. */
if (data.value?.redirect) await navigateTo(data.value.redirect, { redirectCode: 301 })
watch(() => data.value?.redirect, (to) => {
  if (to) navigateTo(to, { replace: true })
})

/* `today` decides whether the feedback period is still open; the Vienna day, so server and client agree. */
const view = computed(() => (data.value && !data.value.redirect ? euVorschlagView(data.value, todayIso()) : null))

/* The Cellar proved there is no such number (404): said in the page, not as an error to retry; a crawler still gets the status. */
const unknown = computed(() => (error.value as { statusCode?: number } | null)?.statusCode === 404)
if (import.meta.server && unknown.value) {
  const event = useRequestEvent()
  if (event) setResponseStatus(event, 404)
}

usePageSeo({
  title: () => view.value?.title ?? DE.seo.fallbackTitle,
  description: () => (view.value ? DE.seo.description(reference, view.value.status) : DE.seo.fallbackDescription),
})

const back = EU_VORHABEN_PATH

/* The state card's way out (16.11.2026): the EU's ways, with the row of the
 * act the consultation behind the proposal foresees, where the portal names
 * one (`euWegFor`). */
const routesLink = computed(() => {
  const c = data.value?.consultation
  const id = c?.state === 'gefunden' ? euWegFor({ source: 'portal', actType: c.initiative.actType ?? null }) : null
  return allRoutesLink(id ? wegHref(id) : EU_WEGE_LINK.href)
})
</script>

<template>
  <DetailPage
    :status="status"
    :error="error"
    :data="view"
    :loading-label="DE.loading"
    :back="{ to: back, label: DE.back }"
    :doors="view?.doors"
    :replaced="unknown"
    @retry="refresh()"
  >
    <template #replacement>
      <h1 class="page-title">
        {{ LEVEL_PAGE_NAME_DE[EU_VORHABEN_PATH] }}
      </h1>
      <EmptyState class="mt-10" :title="DE.unknown(reference)" :description="DE.unknownDescription">
        <NuxtLink :to="back" class="link-quiet font-medium">{{ DE.back }}</NuxtLink>
      </EmptyState>
    </template>
    <template #header="{ data: page }">
      <DraftHeader :title="page.title">
        <template #source>
          <!-- The source link and the citation side by side, as on every detail page. -->
          <span class="inline-flex flex-wrap items-center gap-x-4">
            <ExternalLink :href="page.eurLexUrl" class="link-inline tap-target">{{ DE.source }}</ExternalLink>
            <CiteButton :text="page.citation" subject="Den Vorschlag" />
          </span>
        </template>
        <template #identity>
          <span class="text-sm font-medium text-ink-muted">{{ page.identity }}</span>
        </template>
        <p v-if="page.titleNote" class="mt-1 text-sm text-ink-muted">
          {{ page.titleNote }}
        </p>
      </DraftHeader>
    </template>
    <template #state="{ data: page }">
      <!-- The state card of every detail page, with the EU rail. -->
      <ProcedureCard :status="page.status" :link="routesLink">
        <template #rail>
          <EuRail class="mt-4" :stations="page.stations" :label="page.heading" />
        </template>
      </ProcedureCard>
    </template>
    <template #default="{ data: page }">
      <EuStationSection v-for="sec in page.sections" :key="sec.id" :section="sec" />
    </template>
  </DetailPage>
</template>
