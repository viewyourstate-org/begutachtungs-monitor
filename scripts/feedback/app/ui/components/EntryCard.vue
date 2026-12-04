<script setup lang="ts">
/**
 * One entry in the overview: the original beside the model's proposal,
 * with one click to keep the proposal, to drop the entry or to go through
 * it. A dropped entry shrinks to a line that can be taken back; nothing is
 * carried out before „Abschließen" (`reading.ts`).
 *
 * Keeping here (04.12.2026, maintainer) keeps the proposal as the card
 * shows it, beside its original and its warnings: one click for one
 * entry, as „b" in „Durchgehen". Not offered where nothing could be kept
 * (no concern, an empty proposal), nor where the text was changed in
 * „Durchgehen" and not kept there: the card would show one text and keep
 * another.
 */
import { computed } from 'vue'
import EntryFacts from './EntryFacts.vue'
import MarkedText from './MarkedText.vue'
import OriginalText from './OriginalText.vue'
import ProposalState from './ProposalState.vue'
import UiButton from './UiButton.vue'
import WarningList from './WarningList.vue'
import { marksOf } from '../marks'
import { act, current, drafts, view } from '../store'
import { api } from '../api'
import { T } from '../text'
import type { ReadingEntry } from '../../../types'

const props = defineProps<{ entry: ReadingEntry; modelOn: boolean }>()

const proposal = computed(() => props.entry.proposal.state === 'ready' ? props.entry.proposal : null)
/** A name the model carried over is marked where it came from too. */
const nameMarks = computed(() => proposal.value ? marksOf(proposal.value.warnings, ['name']) : [])
const excerpt = computed(() => {
  const line = props.entry.text.replace(/\s+/g, ' ').trim()
  return line.length > 90 ? `„${line.slice(0, 90)} …“` : `„${line}“`
})

const keepable = computed(() => {
  const p = proposal.value
  if (!p || props.entry.staged?.kind === 'keep') return false
  if (p.warnings.some((w) => w.kind === 'no-concern' || w.kind === 'empty')) return false
  const typed = drafts.get(props.entry.name)
  return typed === undefined || typed === p.text
})

const keep = () => {
  const p = proposal.value
  if (p) void act(() => api.stage(props.entry.name, { kind: 'keep', text: p.text }))
}
const drop = () => act(() => api.stage(props.entry.name, { kind: 'drop' }))
const undo = () => act(() => api.stage(props.entry.name, null))
function open(): void {
  current.value = props.entry.n
  view.value = 'durchgehen'
}
</script>

<template>
  <article
    v-if="entry.staged?.kind === 'drop'"
    class="flex items-center justify-between gap-4 rounded-md border border-hairline bg-frame px-4 py-2"
  >
    <p class="min-w-0 truncate text-sm text-ink-secondary">
      <span class="font-semibold text-ink">{{ T.entryNo(entry.n) }}</span>
      {{ ' ·\u00A0' }}{{ T.dropped }}: {{ excerpt }}
    </p>
    <UiButton @click="undo">
      {{ T.undo }}
    </UiButton>
  </article>

  <article v-else class="rounded-md border border-hairline bg-surface">
    <header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline px-4 py-2">
      <div class="min-w-0">
        <h3 class="font-semibold">
          {{ T.entryNo(entry.n) }}
        </h3>
        <EntryFacts :entry="entry" />
      </div>
      <div class="flex flex-wrap gap-2">
        <UiButton @click="open">
          {{ T.open }}
        </UiButton>
        <UiButton v-if="keepable" @click="keep">
          {{ T.keep }}
        </UiButton>
        <UiButton @click="drop">
          {{ T.drop }}
        </UiButton>
      </div>
    </header>
    <div class="grid gap-6 p-4 md:grid-cols-2">
      <OriginalText :entry="entry" :marks="nameMarks" />
      <div>
        <p class="text-sm">
          <span class="font-semibold">{{ T.proposal }}</span>
          <span class="text-ink-secondary"> ({{ T.proposalNote }})</span>
        </p>
        <div class="mt-2">
          <template v-if="proposal">
            <p class="break-words">
              <MarkedText :text="proposal.text" :marks="marksOf(proposal.warnings)" />
            </p>
            <WarningList class="mt-3" :warnings="proposal.warnings" />
          </template>
          <ProposalState v-else :proposal="entry.proposal" :model-on="modelOn" />
        </div>
      </div>
    </div>
    <footer v-if="entry.staged?.kind === 'keep'" class="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-4 py-2">
      <p class="min-w-0 text-sm break-words">
        <span class="font-semibold">{{ T.keptAs }}</span> {{ entry.staged.text }}
      </p>
      <UiButton @click="undo">
        {{ T.undo }}
      </UiButton>
    </footer>
  </article>
</template>
