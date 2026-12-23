<script setup lang="ts">
/**
 * „Aufgaben für den Weg vor dem Gesetzblatt" on `/vision/aufgaben`
 * (24.12.2026): who has something to do on the way, each task beside the
 * standard it needs, and under it who does it already and the change that
 * says it in full at the example. It holds for the Bund and every Land;
 * `VisionStrecken` below has the standard in the same place, at the line's
 * end. The standards themselves are folded under it, for who puts them in
 * place.
 */
import { visionAenderungTo } from '~/utils/visionAenderungen'
import { VISION_AUFGABEN, VISION_AUFGABEN_DE as DE, VISION_STANDARDS_DE as STANDARDS } from '~/utils/visionZiel'

/* Who, and beside it the tasks; a task and its standard share the same cut in the head and in every line. */
const GROUP = 'grid gap-x-8 lg:grid-cols-[13rem_minmax(0,1fr)]'
const TASK = 'gap-x-8 sm:grid sm:grid-cols-[minmax(0,1fr)_8.5rem]'
</script>

<template>
  <div>
    <div class="mt-6 rounded-xl border border-hairline bg-surface">
      <div class="hidden border-b border-hairline px-5 py-2.5 text-xs font-semibold text-ink-secondary lg:grid" :class="GROUP" aria-hidden="true">
        <span>{{ DE.spalten.wer }}</span>
        <span :class="TASK"><span>{{ DE.spalten.aufgabe }}</span><span>{{ DE.spalten.standard }}</span></span>
      </div>
      <ol role="list" class="divide-y divide-hairline">
        <li v-for="g in VISION_AUFGABEN" :key="g.wer" class="gap-y-3 px-5 py-5" :class="GROUP">
          <div>
            <h3 class="card-heading">{{ g.wer }}</h3>
            <p class="text-sm leading-relaxed text-ink-secondary">{{ g.rolle }}</p>
          </div>
          <ul role="list" class="space-y-4">
            <li v-for="a in g.aufgaben" :key="a.was" :class="TASK">
              <p class="leading-relaxed text-ink">{{ a.was }}</p>
              <p class="mt-0.5 text-sm leading-relaxed text-ink-secondary"><span class="sm:sr-only">{{ DE.spalten.standard }}: </span><VisionStandards :namen="a.standards" class="font-medium text-ink" /></p>
              <p class="mt-0.5 text-sm leading-relaxed text-ink-secondary">{{ DE.schon }}: {{ a.schon }}. <span class="whitespace-nowrap">{{ DE.mehr }}: <NuxtLink :to="visionAenderungTo(a.nr)" replace class="link-inline">Nr. {{ a.nr }}</NuxtLink></span></p>
            </li>
          </ul>
        </li>
      </ol>
    </div>
    <p v-for="f in DE.fuss" :key="f" class="mt-3 text-sm leading-relaxed text-ink-secondary">{{ f }}</p>
    <Disclosure class="mt-4">
      <template #summary>{{ STANDARDS.heading }}</template>
      <dl class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
        <div v-for="s in STANDARDS.liste" :key="s.name" class="px-5 py-4 text-sm leading-relaxed" :class="GROUP">
          <dt class="card-heading">{{ s.name }}</dt>
          <dd class="text-ink-secondary">{{ s.text }} <ExternalLink :href="s.link.href" class="link-inline">{{ s.link.label }}</ExternalLink></dd>
        </div>
      </dl>
    </Disclosure>
  </div>
</template>
