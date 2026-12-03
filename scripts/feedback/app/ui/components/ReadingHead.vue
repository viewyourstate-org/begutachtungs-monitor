<script setup lang="ts">
/** The title, what this reading is (branch, entries, model), and the three steps. */
import { computed } from 'vue'
import { state, view } from '../store'
import { T } from '../text'
import type { View } from '../api'

const STEPS: readonly View[] = ['uebersicht', 'durchgehen', 'abschliessen']
const app = computed(() => state.value)
const facts = computed(() => {
  const s = app.value
  if (!s) return []
  const r = s.reading
  return [T.branch(s.branch), T.entries(r.entries.length || (r.result ? r.result.kept.length + r.result.dropped + r.result.left : 0)), T.model(r.model?.name ?? null, r.model?.status ?? null)]
})
/** Once applied, the originals are gone: only the last step is left. */
const open = computed(() => app.value?.reading.phase === 'open')
</script>

<template>
  <header class="border-b border-hairline pt-6 pb-3">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-3xl">
          {{ T.title }}
        </h1>
        <p class="mt-1 text-sm text-ink-secondary">
          <span v-for="(fact, i) in facts" :key="i">{{ i ? ' ·\u00A0' : '' }}{{ fact }}</span>
        </p>
        <p v-if="app" class="text-sm break-all text-ink-secondary">
          {{ T.where(app.reading.where) }}
        </p>
        <p v-if="app?.trial" class="mt-1 text-sm">
          <mark>{{ T.trial }}</mark>
        </p>
      </div>
      <nav :aria-label="T.stepsLabel">
        <ol class="flex gap-1">
          <li v-for="(step, i) in STEPS" :key="step">
            <button
              type="button"
              class="min-h-9 border-b-2 px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              :class="view === step ? 'border-ink font-semibold text-ink' : 'border-transparent text-ink-secondary hover:enabled:bg-hover'"
              :aria-current="view === step ? 'step' : undefined"
              :disabled="!open && step !== 'abschliessen'"
              @click="view = step"
            >
              {{ i + 1 }}. {{ T.steps[step] }}
            </button>
          </li>
        </ol>
      </nav>
    </div>
  </header>
</template>
