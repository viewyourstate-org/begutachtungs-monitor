<script setup lang="ts">
import type { LandCode } from '#shared/types'
import { laenderFailedTerm } from '~/utils/draftFilters'
import { blockStateLine } from '~/utils/lateBlocks'
import { LIST_STATE_DE } from '~/utils/listState'

/**
 * The chosen Länder's request failed as a whole (06.12.2026): one gap
 * sentence for all of them, with the way to ask again.
 *
 * Without an answer no Land's own state is known, so the page must not say
 * of each Land that it could not be reached. Asking again usually works:
 * the browser gives up after its budget, the server goes on reading and
 * fills its cache meanwhile.
 *
 * While asked again it says so in the late blocks' words („… werden noch
 * geladen."), and the button is gone: a second press would cancel the
 * request it started and run the budget out again.
 */
const props = defineProps<{
  laender: readonly LandCode[]
  /** What the half brings, in the plural: „Entwürfe", „Kundmachungen". */
  what?: string
  retrying?: boolean
}>()
const emit = defineEmits<{ retry: [] }>()

/* The button goes while the Länder are asked again, so the focus moves to
 * the line that says so instead of falling to the page (WCAG 2.4.3). */
const box = useTemplateRef<HTMLElement>('box')
function retry(): void {
  box.value?.focus()
  emit('retry')
}

const term = computed(() => laenderFailedTerm(props.laender, props.what))
const retryingLine = computed(() => {
  const subject = term.value.charAt(0).toUpperCase() + term.value.slice(1)
  return blockStateLine(subject, 'plural', 'loading')
})
</script>

<template>
  <div ref="box" tabindex="-1" aria-live="polite" class="rounded">
    <p v-if="retrying">{{ retryingLine }}</p>
    <GapNote v-else kind="unavailable">
      {{ term }} –
      <button type="button" class="link-inline font-medium" @click="retry">{{ LIST_STATE_DE.retryInline }}</button>.
    </GapNote>
  </div>
</template>
