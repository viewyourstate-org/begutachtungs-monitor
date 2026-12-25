<script setup lang="ts">
/**
 * The Bund's drafts and laws (10.12.2026): the list that was `/entwuerfe`,
 * with the Bund as its only source (`DraftListView`), one step below the
 * Bund's own page (`BUND_PATH`), which names the level's pages and to
 * which the back link leads.
 *
 * The old mixed list's address redirects here with its query, and an old
 * shared link may still name sources (`?quellen=bund,sbg`): such a link is
 * sent on, once and for good, to the level its sources name
 * (`listPathOfSources`), the parameter dropped and every other kept.
 */
import type { LandCode } from '#shared/types'
import { SOURCE_PARAM } from '#shared/utils/laender'
import { BUND_DRAFTS_PATH, levelBackDe, listPathOfSources } from '#shared/utils/levelPaths'
import { PAGE_NAME_DE, PAGE_SEARCH_TITLE_DE } from '#shared/utils/pageNames'
import { firstQueryValue } from '#shared/utils/queryParams'
import { BUND_LIST_DE } from '~/utils/draftListCopy'

definePageMeta({
  middleware: [
    (to) => {
      if (to.query[SOURCE_PARAM] === undefined) return
      const { [SOURCE_PARAM]: sources, ...query } = to.query
      return navigateTo({ path: listPathOfSources(firstQueryValue(sources)), query, hash: to.hash }, { redirectCode: 301 })
    },
  ],
})

// The search title says in a reader's words what the list holds; the H1,
// the header and every link keep the page's name (08.12.2026,
// `docs/decisions/ui.md`).
usePageSeo({
  title: PAGE_SEARCH_TITLE_DE[BUND_DRAFTS_PATH],
  description: BUND_LIST_DE.description,
})

const BACK = levelBackDe('bund')

/* One array for the page's life: a new one per render would be a new source set. */
const NO_LAENDER: readonly LandCode[] = []
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <DraftListView :bund="true" :laender="NO_LAENDER">
      <template #head="{ ministry, feed }">
        <!-- Back to the level's page (10.12.2026), which names the Bund's other pages. -->
        <BackLink :to="BACK.to" :label="BACK.label" />
        <header>
          <h1 class="page-title">
            {{ PAGE_NAME_DE[BUND_DRAFTS_PATH] }}
          </h1>
          <p class="mt-2 text-ink-secondary">
            {{ BUND_LIST_DE.lede }}
          </p>
          <div class="mt-2">
            <SubscribeLinks source="bund" :ministry="ministry" :feed="feed" />
          </div>
        </header>
      </template>
    </DraftListView>
  </div>
</template>
