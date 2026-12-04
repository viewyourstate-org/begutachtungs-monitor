<script setup lang="ts">
/**
 * One entry in the overview: the original beside the model's proposal,
 * with one click to keep the proposal, to drop the entry or to go through
 * it. A dropped entry shrinks to a line that can be taken back; nothing is
 * carried out before „Abschließen" (`reading.ts`).
 *
 * Keeping here (04.12.2026, maintainer) keeps the proposal as the card
 * shows it, beside its original and its warnings: one click for one
 * entry, as „b" in „Durchgehen". When it is offered: `cardKeep.ts`.
 *
 * An action takes away the button that was pressed, so focus moves on
 * by hand (WCAG 2.4.3): after keeping or dropping to the „Rückgängig"
 * that appears, after taking a decision back to the entry's heading.
 */
import { computed, nextTick, ref } from 'vue'
import EntryFacts from './EntryFacts.vue'
import MarkedText from './MarkedText.vue'
import OriginalText from './OriginalText.vue'
import ProposalState from './ProposalState.vue'
import UiButton from './UiButton.vue'
import WarningList from './WarningList.vue'
import { cardKeep } from '../cardKeep'
import { marksOf } from '../marks'
import { act, current, drafts, view } from '../store'
import { api } from '../api'
import { T } from '../text'
import type { ReadingEntry, Staged } from '../../../types'

const props = defineProps<{ entry: ReadingEntry; modelOn: boolean }>()

const proposal = computed(() => props.entry.proposal.state === 'ready' ? props.entry.proposal : null)
/** A name the model carried over is marked where it came from too. */
const nameMarks = computed(() => proposal.value ? marksOf(proposal.value.warnings, ['name']) : [])
const excerpt = computed(() => {
  const line = props.entry.text.replace(/\s+/g, ' ').trim()
  return line.length > 90 ? `„${line.slice(0, 90)} …“` : `„${line}“`
})

const offer = computed(() => cardKeep(props.entry, drafts.get(props.entry.name)))

const heading = ref<HTMLElement | null>(null)
const undoButton = ref<InstanceType<typeof UiButton> | null>(null)

async function decide(staged: Staged | null): Promise<void> {
  if (!(await act(() => api.stage(props.entry.name, staged)))) return
  await nextTick()
  if (staged) (undoButton.value?.$el as HTMLElement | undefined)?.focus()
  else heading.value?.focus()
}
function keep(): void {
  const p = proposal.value
  if (p) void decide({ kind: 'keep', text: p.text })
}
const drop = () => void decide({ kind: 'drop' })
const undo = () => void decide(null)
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
    <UiButton ref="undoButton" @click="undo">
      {{ T.undo }}
    </UiButton>
  </article>

  <article v-else class="rounded-md border border-hairline bg-surface">
    <header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline px-4 py-2">
      <div class="min-w-0">
        <h3 ref="heading" tabindex="-1" class="font-semibold">
          {{ T.entryNo(entry.n) }}
        </h3>
        <EntryFacts :entry="entry" />
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <UiButton @click="open">
          {{ T.open }}
        </UiButton>
        <UiButton v-if="offer === 'keep'" @click="keep">
          {{ T.keep }}
        </UiButton>
        <UiButton @click="drop">
          {{ T.drop }}
        </UiButton>
        <span v-if="offer === 'edited'" class="text-sm text-ink-secondary">
          {{ T.editedInReview }}
        </span>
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
      <UiButton ref="undoButton" @click="undo">
        {{ T.undo }}
      </UiButton>
    </footer>
  </article>
</template>
