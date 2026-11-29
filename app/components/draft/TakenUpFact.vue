<script setup lang="ts">
/**
 * „Sagt die Regierungsvorlage, was sie übernommen hat?", the check in „Die
 * Regierungsvorlage" (29.11.2026, maintainer: one fact line in the
 * station's frame, opening its passages in place; since the same day under
 * `/zahlen`'s question, with its yardstick and the way to its section,
 * `CountedCheck`). Whether the Vorlage's Erläuterungen say which
 * suggestions from the Begutachtung were followed, as the Nationalrat asked
 * in 2017; what each case says is `takenUpView`
 * (`shared/utils/bedingungen.ts`), in the words of `/zahlen#uebernommen`.
 *
 * The fact, a quiet line of who read it or that it was only searched, and
 * one `Disclosure` with the passages where there are any; else the link to
 * the Erläuterungen. Passages nobody read that might name a person are
 * counted and not quoted (`withheld`).
 *
 * Passages are plain text, as the server cut them; no link from a passage to
 * a single Stellungnahme, and no word on what one achieved.
 */
import { CHECK_DE, checkLinkDe, type TakenUpView } from '#shared/utils/bedingungen'

defineProps<{
  view: TakenUpView
  /** The draft's period, for the link's text (`checkLinkDe`). */
  gp: string
}>()
</script>

<template>
  <CountedCheck :yardstick="CHECK_DE.uebernommen.yardstick" :to="`/zahlen#${CHECK_DE.uebernommen.anchor}`" :link-text="checkLinkDe('uebernommen', gp)">
    <GapNote v-if="view.gap" :text="view.gap" />
    <p v-else>{{ view.line }}</p>
    <p v-if="view.how" class="mt-0.5 text-ink-secondary">{{ view.how }}</p>
    <Disclosure v-if="!view.gap && view.summary" size="sm" tone="secondary" class="mt-1">
      <template #summary>{{ view.summary }}</template>
      <figure class="mt-2 pb-2">
        <p class="text-ink-secondary">{{ view.passagesNote }}</p>
        <ul role="list" class="mt-2 space-y-2">
          <li v-for="(p, i) in view.passages" :key="i">
            <blockquote class="text-ink">„{{ p }}“</blockquote>
          </li>
        </ul>
        <figcaption v-if="view.source" class="mt-2 text-xs text-ink-muted">
          <ExternalLink :href="view.source.url" class="link-muted">{{ view.source.label }}</ExternalLink>
        </figcaption>
        <p v-if="view.more" class="mt-2 text-ink-secondary">{{ view.more }}</p>
        <p v-if="view.withheld" class="mt-2 text-ink-secondary">{{ view.withheld }}</p>
      </figure>
    </Disclosure>
    <template v-else>
      <p v-if="view.withheld" class="mt-1 text-ink-secondary">{{ view.withheld }}</p>
      <p v-if="view.source" class="mt-1">
        <ExternalLink :href="view.source.url" class="link-inline">{{ view.source.label }}</ExternalLink>
      </p>
    </template>
  </CountedCheck>
</template>
