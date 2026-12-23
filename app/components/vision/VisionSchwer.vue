<script setup lang="ts">
/**
 * „Was es schwer macht": the largest worry first, to lose control, with
 * three answers side by side, then six more hurdles each with what could be
 * done, then the decisions one could build on, oldest first.
 */
import { VISION_SCHWER_DE as DE } from '~/utils/visionTexte'
</script>

<template>
  <div>
    <h3 class="mt-6 text-lg font-semibold text-ink">{{ DE.kontrolle.heading }}</h3>
    <p class="mt-2 max-w-prose leading-relaxed text-ink-secondary">{{ DE.kontrolle.text }}</p>
    <div class="mt-4 grid gap-3 lg:grid-cols-3">
      <article v-for="k in DE.kontrolle.karten" :key="k.heading" class="flex flex-col rounded-xl border border-hairline bg-surface px-5 py-4">
        <h4 class="card-heading">{{ k.heading }}</h4>
        <p v-for="a in k.absaetze" :key="a" class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ a }}</p>
        <div class="grow" />
        <p class="mt-4 border-t border-hairline pt-3 text-sm leading-relaxed font-medium text-ink">{{ k.schluss }}</p>
      </article>
    </div>
    <p class="mt-4 max-w-prose leading-relaxed text-ink-secondary">{{ DE.kontrolle.danach }}</p>

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.huerden.heading }}</h3>
    <ul role="list" class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
      <li v-for="h in DE.huerden.liste" :key="h.heading" class="grid gap-x-8 gap-y-2 px-5 py-4 sm:grid-cols-2">
        <div>
          <h4 class="card-heading">{{ h.heading }}</h4>
          <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ h.text }}</p>
        </div>
        <p class="text-sm leading-relaxed text-ink"><span class="font-semibold">{{ DE.huerden.ansatz }}:</span> {{ h.ansatz }}</p>
      </li>
    </ul>

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.anknuepfen.heading }}</h3>
    <p class="mt-2 max-w-prose leading-relaxed text-ink-secondary">{{ DE.anknuepfen.text }}</p>
    <ol role="list" class="mt-3 divide-y divide-hairline">
      <li v-for="a in DE.anknuepfen.liste" :key="a.name" class="grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[4rem_minmax(0,1fr)]">
        <p class="font-semibold text-ink tabular-nums">{{ a.jahr }}</p>
        <div class="leading-relaxed">
          <h4 class="card-heading">{{ a.name }}</h4>
          <p class="text-ink-secondary">{{ a.text }}</p>
          <p class="text-sm text-ink-secondary">{{ a.gilt }}</p>
        </div>
      </li>
    </ol>
  </div>
</template>
