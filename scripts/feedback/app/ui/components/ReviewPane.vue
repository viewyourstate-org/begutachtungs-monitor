<script setup lang="ts">
/**
 * One entry at a time, as the terminal did it (03.12.2026): the original
 * on the left, the rewrite to keep on the right, the warnings under it as
 * they are typed. A decision goes to the next entry without one.
 *
 * The keys are the terminal's (b, x, s, n) and one more: r asks the model
 * again, which gives a different proposal, because the markers' random
 * word changes the request. In the text field Enter keeps, as the
 * terminal's „mit Enter übernehmen" did; the rewrite is one line anyway.
 *
 * `autocomplete="off"` on the text box is a guard, not a habit: Chrome
 * keeps no such field for a restored window, so even without private mode
 * the rewrite stays out of its session file (measured 03.12.2026,
 * `docs/decisions/legal.md`, „The reading app").
 */
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import EntryFacts from './EntryFacts.vue'
import OriginalText from './OriginalText.vue'
import ProposalState from './ProposalState.vue'
import UiButton from './UiButton.vue'
import WarningList from './WarningList.vue'
import { api } from '../api'
import { marksOf } from '../marks'
import { act, current, draftOf, drafts, state, view } from '../store'
import { T } from '../text'
import type { RewriteWarning, Staged } from '../../../types'

const reading = computed(() => state.value!.reading)
const entries = computed(() => reading.value.entries)
const entry = computed(() => entries.value.find((e) => e.n === current.value) ?? entries.value[0])
const position = computed(() => (entry.value ? entries.value.indexOf(entry.value) + 1 : 0))
const modelOk = computed(() => reading.value.model?.status === 'ok')
const allDecided = computed(() => entries.value.length > 0 && entries.value.every((e) => e.staged))
const field = ref<HTMLTextAreaElement | null>(null)

const draft = computed({
  get: () => (entry.value ? draftOf(entry.value) : ''),
  set: (text: string) => {
    if (entry.value) drafts.set(entry.value.name, text)
  },
})

/** The warnings of what stands in the field now, from the server's checks. */
const live = ref<RewriteWarning[]>([])
let checkTimer: ReturnType<typeof setTimeout> | undefined
watch([() => entry.value?.name, draft], ([name, text]) => {
  clearTimeout(checkTimer)
  if (!name) return
  if (!text.trim()) {
    live.value = []
    return
  }
  checkTimer = setTimeout(async () => {
    try {
      const checked = await api.check(name, text)
      if (name === entry.value?.name && text === draft.value) live.value = checked.warnings
    } catch {
      // The next keystroke checks again.
    }
  }, 200)
}, { immediate: true })
const nameMarks = computed(() => marksOf(live.value, ['name']))

function go(step: number): void {
  const list = entries.value
  const next = list[position.value - 1 + step]
  if (next) current.value = next.n
}

/** After a decision: the next entry without one, after this, then from the start. */
function goOn(): void {
  const list = entries.value
  const from = position.value
  const next = [...list.slice(from), ...list.slice(0, from)].find((e) => !e.staged)
  if (next) current.value = next.n
}

async function decide(staged: Staged | null, advance = true): Promise<void> {
  const e = entry.value
  if (!e) return
  if (await act(() => api.stage(e.name, staged))) {
    if (advance) goOn()
  }
}
const keep = () => decide({ kind: 'keep', text: draft.value })
const drop = () => decide({ kind: 'drop' })
const later = () => decide(null)
const undo = () => decide(null, false)
async function again(): Promise<void> {
  const e = entry.value
  if (!e || !modelOk.value) return
  drafts.delete(e.name)
  await act(() => api.propose([e.name]))
}
async function clear(): Promise<void> {
  if (!entry.value) return
  drafts.set(entry.value.name, '')
  await nextTick()
  field.value?.focus()
}

/** Enter keeps, unless it ends a composition (a dead key, an input method). */
function onEnter(event: KeyboardEvent): void {
  if (event.isComposing) return
  event.preventDefault()
  void keep()
}

function onKey(event: KeyboardEvent): void {
  if (event.metaKey || event.ctrlKey || event.altKey) return
  const target = event.target as HTMLElement | null
  if (target?.closest('textarea, input, select')) return
  const actions: Record<string, () => unknown> = {
    b: keep,
    x: drop,
    s: later,
    r: again,
    n: clear,
    e: () => field.value?.focus(),
    ArrowLeft: () => go(-1),
    ArrowRight: () => go(1),
  }
  const run = actions[event.key]
  if (!run) return
  event.preventDefault()
  void run()
}
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
  clearTimeout(checkTimer)
})
</script>

<template>
  <section v-if="entry" aria-labelledby="review-head">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 id="review-head" class="text-2xl">
          {{ T.reviewHead(position, entries.length) }}
        </h2>
        <EntryFacts class="mt-1" :entry="entry" />
      </div>
      <div class="flex gap-2">
        <UiButton key-hint="←" :disabled="position <= 1" @click="go(-1)">
          {{ T.previous }}
        </UiButton>
        <UiButton key-hint="→" :disabled="position >= entries.length" @click="go(1)">
          {{ T.next }}
        </UiButton>
      </div>
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-2">
      <div class="rounded-md bg-frame p-4">
        <OriginalText :entry="entry" :marks="nameMarks" />
      </div>

      <div class="rounded-md border border-hairline bg-surface p-4">
        <label for="rewrite" class="text-sm">
          <span class="font-semibold">{{ T.rewrite }}</span>
          <span class="text-ink-secondary"> ({{ T.proposalNote }})</span>
        </label>
        <ProposalState
          v-if="entry.proposal.state !== 'ready' && !draft"
          class="mt-2"
          :proposal="entry.proposal"
          :model-on="reading.model !== null"
        />
        <textarea
          id="rewrite"
          ref="field"
          v-model="draft"
          rows="5"
          lang="de"
          spellcheck="true"
          autocomplete="off"
          class="mt-2 block w-full rounded-md border border-baseline bg-surface p-2 hover:border-hover-edge"
          aria-describedby="rewrite-hint"
          @keydown.enter.exact="onEnter"
          @keydown.esc="field?.blur()"
        />
        <p id="rewrite-hint" class="mt-1 text-sm text-ink-secondary">
          {{ T.rewriteHint }} {{ T.chars(draft.length, entry.text.length) }}
        </p>
        <WarningList class="mt-3" :warnings="live" />

        <div class="mt-4 flex flex-wrap gap-2">
          <UiButton variant="primary" key-hint="B" @click="keep">
            {{ T.keep }}
          </UiButton>
          <UiButton key-hint="X" @click="drop">
            {{ T.drop }}
          </UiButton>
          <UiButton key-hint="S" @click="later">
            {{ T.later }}
          </UiButton>
          <UiButton key-hint="R" :disabled="!modelOk" @click="again">
            {{ T.again }}
          </UiButton>
          <UiButton key-hint="N" @click="clear">
            {{ T.clear }}
          </UiButton>
        </div>

        <p class="mt-3 text-sm" aria-live="polite">
          {{ entry.staged ? T.decided[entry.staged.kind] : T.decided.none }}
          <button v-if="entry.staged" type="button" class="font-medium text-link underline hover:decoration-2" @click="undo">
            {{ T.undo }}
          </button>
        </p>
      </div>
    </div>

    <div v-if="allDecided" class="mt-6 flex flex-wrap items-center gap-3">
      <p>{{ T.allDecided }}</p>
      <UiButton variant="primary" @click="view = 'abschliessen'">
        {{ T.toFinish }}
      </UiButton>
    </div>
    <p class="mt-6 text-sm text-ink-secondary">
      {{ T.keysHint }}
    </p>
  </section>
  <p v-else>
    {{ T.nothingWaits }}
  </p>
</template>
