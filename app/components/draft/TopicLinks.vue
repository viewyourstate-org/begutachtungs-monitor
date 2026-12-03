<script setup lang="ts">
/**
 * The topics Parliament assigned a draft, in its header under the ministry
 * (03.12.2026): „Thema: Bildung" / „Themen: Bildung, Soziales". Each topic
 * leads into the period's list under it — the way from one draft to „more
 * like this", as the ministry's name leads into its own list
 * (`MinistryLinks`).
 *
 * The topic is Parliament's tag, not the monitor's reading; „laut
 * Parlament" left the lead on 03.12.2026 (maintainer's decision), which now
 * speaks as the list's tick boxes do. Links inside a sentence take commas, never a middle
 * dot (`docs/decisions/ui.md`) — semicolons where a label carries a comma
 * of its own (`topicSeparator`), and `link-inline`, the byline's link, with
 * no `tap-target` for the reason `MinistryLinks` gives.
 *
 * Renders nothing for a draft without topics: untagged and unknown both
 * leave the header as it was, since neither is something to say here.
 */
import { topicLeadDe, topicLinkFor, topicSeparator } from '~/utils/topics'

const props = defineProps<{
  topics: readonly string[]
  gp: string
}>()

const links = computed(() => props.topics.map((label) => topicLinkFor(label, props.gp)))
const separator = computed(() => topicSeparator(props.topics))
</script>

<template>
  <p v-if="links.length">
    {{ topicLeadDe(links.length) }}<template v-for="(t, i) in links" :key="t.label">
      <NuxtLink
        :to="t.to"
        :aria-label="t.title"
        :title="t.title"
        class="link-inline"
      >{{ t.label }}</NuxtLink><template v-if="i < links.length - 1">{{ separator }}</template>
    </template>
  </p>
</template>
