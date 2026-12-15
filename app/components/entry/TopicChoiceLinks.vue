<script setup lang="ts">
/**
 * The topics of everything open for a Stellungnahme on `/bund`
 * (15.12.2026): a chip per topic with how many Ministerialentwürfe,
 * Vorlagen and Initiativanträge carry it, „Noch ohne Thema" last while one
 * is untagged, each leading to the Bund's list under „Stellungnahme
 * möglich" with that topic (`bundTopicLinks`). The way from „where can I
 * take part" to „where can I take part on my topic", whatever the station.
 *
 * BEHIND ONE BUTTON, CLOSED AT EVERY WIDTH (maintainer, 15.12.2026). Open,
 * the 21 chips of that day took five lines on a laptop and fourteen on a
 * 390 px phone above the first draft, the weight the homepage's
 * always-open topics were rejected for (`docs/decisions/lists.md`). The
 * list's grammar (`TopicChips`): a button with a chevron, the panel in
 * place below it, edged by a rule on its left. „Nach Thema", the action,
 * not „Themen: alle", a filter's state: nothing on this page is filtered.
 * One start at every width, so the server renders what the browser shows;
 * plain component state after that, never stored or written to the
 * address. Rejected the same day: a row of chips per station (it repeats a
 * topic up to three times and asks a newcomer to tell the stations apart
 * before choosing a topic), and the five largest topics with „Alle Themen"
 * (an order by size hides the small topics a reader with a niche concern
 * looks for).
 *
 * Drawn as the choice „Land" on `/laender` is (`ChipLinks`), with one
 * difference that the line under the chips says: a Land holds each draft
 * once, a topic does not. A row may carry several topics or none yet, and
 * the Verordnungsentwürfe carry none, so the numbers do not add up to the
 * block's rows.
 *
 * The button stands from the first paint, also while a source is on its
 * way, so it does not push the stations down when the Vorlagen and Anträge
 * arrive in the browser; opened then, the panel says the topics are still
 * loading, and no number stands before every source answered. A source
 * that failed, or Ministerialentwürfe whose topics were not at hand, are
 * named in a gap sentence inside the panel, beside the numbers they
 * qualify; where no chip stands at all, the sentences stand alone, without
 * a button.
 */
import type { StellungTopics } from '~/utils/levelPages'
import { BUND_TOPICS_DE, bundTopicLinks, openTopicsUnknownDe } from '~/utils/topics'

const props = defineProps<{
  topics: StellungTopics
}>()

const ready = computed(() => (props.topics.status === 'ready' ? props.topics : null))
const links = computed(() => (ready.value ? bundTopicLinks(ready.value.topics) : []))
const unknown = computed(() => openTopicsUnknownDe(ready.value?.topics.unknown ?? 0))
const notes = computed(() => [...(ready.value?.gaps ?? []), ...(unknown.value ? [unknown.value] : [])])

const expanded = ref(false)
const panelId = useId()
</script>

<template>
  <div v-if="!ready || links.length" class="flex min-w-0 flex-wrap items-center gap-2">
    <UButton
      color="neutral"
      variant="outline"
      class="min-h-target"
      :aria-expanded="expanded"
      :aria-controls="panelId"
      @click="expanded = !expanded"
    >
      {{ BUND_TOPICS_DE.button }}
      <UIcon
        name="i-lucide-chevron-down"
        class="size-4 shrink-0 text-ink-muted transition-transform"
        :class="expanded && 'rotate-180'"
        aria-hidden="true"
      />
    </UButton>
    <div v-if="expanded" :id="panelId" class="basis-full border-l-2 border-baseline pl-3">
      <p v-if="!ready" class="text-sm text-ink-muted" role="status">
        {{ BUND_TOPICS_DE.loading }}
      </p>
      <template v-else>
        <ChipLinks :label="BUND_TOPICS_DE.label" :links="links" />
        <div class="mt-2 space-y-1 text-sm text-ink-muted">
          <p>{{ BUND_TOPICS_DE.counts }}</p>
          <GapNote v-for="n in notes" :key="n" :text="n" />
        </div>
      </template>
    </div>
  </div>
  <!-- No chip at all: the gap sentences alone, so a missing row is never silence. -->
  <div v-else-if="ready && notes.length" class="space-y-1 text-sm text-ink-muted">
    <GapNote v-for="n in notes" :key="n" :text="n" />
  </div>
</template>
