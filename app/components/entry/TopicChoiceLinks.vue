<script setup lang="ts">
/**
 * The topics of the open Ministerialentwürfe on `/bund` (15.12.2026): a
 * chip per topic with its count, „Noch ohne Thema" last while a draft is
 * untagged, each leading to the Bund's list of running Begutachtungen
 * under that topic (`bundTopicLinks`). The way from „what is open" to
 * „what is open on my topic", which otherwise stands behind the closed
 * button „Themen" of `/bund/entwuerfe`.
 *
 * Drawn as the choice „Land" on `/laender` is (`ChipLinks`), with one
 * difference that the line under the chips says: a Land holds each draft
 * once, a topic does not. A draft may carry several topics or none yet,
 * and only Ministerialentwürfe carry one, so the numbers do not add up to
 * the block's total.
 *
 * It stands in the block „Begutachtung", between its sentence and its
 * box, not in the page's head as the Länder's choice does: the topics
 * concern the Ministerialentwürfe in Begutachtung, not the Parliament's
 * stations or the Anliegen under it.
 *
 * Nothing while the dashboard is on its way or failed, and nothing where
 * no Ministerialentwurf is open: the box right under it says each of
 * those. Without the map that carries the topics, a gap sentence in the
 * chips' place; drafts whose topics were not read are counted in one.
 */
import type { HalfState } from '~/utils/draftFilters'
import { BUND_TOPICS_DE, bundTopicLinks, openTopicsUnknownDe, type OpenTopics } from '~/utils/topics'

const props = defineProps<{
  state: HalfState
  topics: OpenTopics | null | undefined
}>()

const links = computed(() => (props.topics ? bundTopicLinks(props.topics) : []))
const unknown = computed(() => openTopicsUnknownDe(props.topics?.unknown ?? 0))
const unavailable = computed(() => props.state === 'ready' && props.topics?.available === false)
</script>

<template>
  <div v-if="state === 'ready' && topics && (links.length || unavailable || unknown)">
    <GapNote v-if="unavailable" :text="BUND_TOPICS_DE.unavailable" class="text-sm text-ink-muted" />
    <template v-else>
      <ChipLinks v-if="links.length" :label="BUND_TOPICS_DE.label" :links="links" />
      <div class="mt-2 space-y-1 text-sm text-ink-muted">
        <p v-if="links.length">
          {{ BUND_TOPICS_DE.counts }}
        </p>
        <GapNote v-if="unknown" :text="unknown" />
      </div>
    </template>
  </div>
</template>
