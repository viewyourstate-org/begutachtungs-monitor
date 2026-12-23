<script setup lang="ts">
/**
 * „Sieben Fragen pro Station": each question with what it asks for, an
 * example, and whether an open standard exists for the answer, three
 * columns under one head from `lg`. The example stands as a specimen, on
 * the frame's grey; the one of a law's text shows a word going and a word
 * coming, as the comparisons of the site draw it (`DiffText`). The
 * standard stands by its name, as large as the question, with what it is
 * for below; its state is a mark of the tables that follow. Where no
 * standard exists the goal stands under it, with a link that opens the
 * change that holds it in full.
 */
import { VISION_AENDERUNGEN, visionAenderungTo } from '~/utils/visionAenderungen'
import { VISION_FRAGEN, type VisionFrage } from '~/utils/visionBestand'
import type { VisionMarkKind } from '~/utils/visionMarks'
import { VISION_FRAGE_DE, VISION_FRAGEN_DE as DE, VISION_PARAGRAPH, type VisionStandard } from '~/utils/visionTexte'

const fragen = (Object.keys(VISION_FRAGEN) as VisionFrage[]).map((key) => ({ key, name: VISION_FRAGEN[key], ...VISION_FRAGE_DE[key] }))
const titelOf = (nr: number) => VISION_AENDERUNGEN.find((a) => a.nr === nr)!.titel
const route = useRoute()
const MARK: Record<VisionStandard, VisionMarkKind> = { vorhanden: 'ja', zusage: 'teils', fehlt: 'fehlt' }
const COLUMNS = 'grid gap-x-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,4fr)]'
</script>

<template>
  <div>
    <div class="mt-6 rounded-xl border border-hairline bg-surface">
      <div class="hidden border-b border-hairline px-5 py-2.5 text-xs font-semibold text-ink-secondary lg:grid" :class="COLUMNS" aria-hidden="true">
        <span>{{ DE.frage }}</span><span>{{ DE.beispiel }}</span><span>{{ DE.standard }}</span>
      </div>
      <ol role="list" class="divide-y divide-hairline">
        <li v-for="f in fragen" :key="f.key" class="gap-y-3 px-5 py-5" :class="COLUMNS">
          <div>
            <h3 class="card-heading">{{ f.name }}</h3>
            <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ f.text }}</p>
          </div>
          <div class="text-sm leading-relaxed">
            <p class="mb-1 text-ink-secondary lg:sr-only">{{ DE.beispiel }}</p>
            <div class="space-y-1 rounded-md bg-frame px-3 py-2 text-ink">
              <p v-if="f.key === 'text'"><DiffText :segments="VISION_PARAGRAPH" /></p>
              <!-- An address breaks at its slashes. -->
              <p v-for="b in f.beispiel" :key="b" class="wrap-anywhere"><template v-for="(teil, i) in b.split('/')" :key="i"><template v-if="i">/<wbr></template>{{ teil }}</template></p>
            </div>
          </div>
          <div class="text-sm leading-relaxed text-ink-secondary">
            <p class="mb-1 lg:sr-only">{{ DE.standard }}</p>
            <div class="flex items-start gap-2">
              <VisionMark :mark="MARK[f.standard]" class="mt-1.5 shrink-0" />
              <div>
                <p class="card-heading">{{ f.standardName }}</p>
                <p class="mt-1">{{ f.dazu }}</p>
                <p v-if="f.ziel" class="mt-2"><span class="font-semibold text-ink">{{ DE.ziel }}:</span> {{ f.ziel.text }} <NuxtLink :to="visionAenderungTo(route.query, f.ziel.aenderung)" class="link-inline">{{ titelOf(f.ziel.aenderung) }}</NuxtLink>.</p>
              </div>
            </div>
          </div>
        </li>
      </ol>
    </div>
    <p class="mt-3 text-sm text-ink-secondary">{{ DE.fuss }}</p>
  </div>
</template>
