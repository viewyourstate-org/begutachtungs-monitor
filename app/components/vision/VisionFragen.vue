<script setup lang="ts">
/**
 * „Sieben Fragen pro Station": each question with what it asks for, an
 * example, and whether an open standard exists for the answer. The example
 * of a law's text shows one word going and one coming, as the comparisons
 * of the site draw it (`DiffText`).
 */
import { VISION_FRAGEN, type VisionFrage } from '~/utils/visionBestand'
import { VISION_FRAGE_DE, VISION_FRAGEN_DE as DE, VISION_PARAGRAPH, VISION_STANDARD_DE } from '~/utils/visionTexte'

const fragen = (Object.keys(VISION_FRAGEN) as VisionFrage[]).map((key) => ({ key, name: VISION_FRAGEN[key], ...VISION_FRAGE_DE[key] }))
</script>

<template>
  <div>
    <ol role="list" class="mt-6 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
      <li v-for="f in fragen" :key="f.key" class="grid gap-x-8 gap-y-3 px-5 py-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <h3 class="card-heading">{{ f.name }}</h3>
          <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ f.text }}</p>
        </div>
        <div class="text-sm leading-relaxed">
          <p class="text-ink-secondary">{{ DE.beispiel }}</p>
          <p v-if="f.key === 'text'" class="text-ink"><DiffText :segments="VISION_PARAGRAPH" /></p>
          <p v-for="b in f.beispiel" :key="b" class="text-ink wrap-anywhere">{{ b }}</p>
          <p class="mt-2 text-ink-secondary"><span class="font-medium text-ink">{{ VISION_STANDARD_DE[f.standard] }}:</span> {{ f.dazu }}</p>
        </div>
      </li>
    </ol>
    <p class="mt-3 text-sm text-ink-secondary">{{ DE.fuss }}</p>
  </div>
</template>
