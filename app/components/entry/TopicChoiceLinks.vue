<script setup lang="ts">
/**
 * The topics of everything open for a Stellungnahme on `/bund`
 * (15.12.2026): a chip per topic with how many Ministerialentwürfe,
 * Vorlagen and Initiativanträge carry it, „Noch ohne Thema" last while one
 * is untagged, each leading to the Bund's list under „Stellungnahme
 * möglich" with that topic (`bundTopicLinks`). The way from „where can I
 * take part" to „where can I take part on my topic", which otherwise
 * stands behind the closed button „Themen" of `/bund/entwuerfe`.
 *
 * Drawn as the choice „Land" on `/laender` is (`ChipLinks`), with one
 * difference that the line under the chips says: a Land holds each draft
 * once, a topic does not. A row may carry several topics or none yet, and
 * the Verordnungsentwürfe carry none, so the numbers do not add up to the
 * block's rows.
 *
 * It stands directly under the block „Stellung nehmen"'s sentence, above
 * its stations, since it counts all three of them (`stellungTopicsOf`).
 *
 * Nothing while a source is on its way: the stations' boxes under it say
 * that. A source that failed, or Ministerialentwürfe whose topics were not
 * at hand, are named in a gap sentence; rows whose topics were not read
 * are counted in one.
 */
import type { StellungTopics } from '~/utils/levelPages'
import { BUND_TOPICS_DE, bundTopicLinks, openTopicsUnknownDe } from '~/utils/topics'

const props = defineProps<{
  topics: StellungTopics
}>()

const ready = computed(() => (props.topics.status === 'ready' ? props.topics : null))
const links = computed(() => (ready.value ? bundTopicLinks(ready.value.topics) : []))
const unknown = computed(() => openTopicsUnknownDe(ready.value?.topics.unknown ?? 0))
const gaps = computed(() => ready.value?.gaps ?? [])
</script>

<template>
  <div v-if="ready && (links.length || gaps.length || unknown)">
    <ChipLinks v-if="links.length" :label="BUND_TOPICS_DE.label" :links="links" />
    <div class="space-y-1 text-sm text-ink-muted" :class="{ 'mt-2': links.length > 0 }">
      <p v-if="links.length">
        {{ BUND_TOPICS_DE.counts }}
      </p>
      <GapNote v-for="g in gaps" :key="g" :text="g" />
      <GapNote v-if="unknown" :text="unknown" />
    </div>
  </div>
</template>
