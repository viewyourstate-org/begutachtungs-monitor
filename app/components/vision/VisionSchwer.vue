<script setup lang="ts">
/**
 * „Was es schwer macht": the largest worry first, to lose control, with
 * three answers side by side, then six more hurdles each with what could be
 * done, then the decisions one could build on, oldest first. Columns on the
 * page's ground under a line each, not sheets: it is text to read.
 */
import { VISION_SCHWER_DE as DE } from '~/utils/visionTexte'
</script>

<template>
  <div>
    <h3 class="mt-6 text-lg font-semibold text-ink">{{ DE.kontrolle.heading }}</h3>
    <p class="mt-2 leading-relaxed text-ink-secondary">{{ DE.kontrolle.text }}</p>
    <!-- From `lg` the three share their rows, so the sentence each comes to stands on one line. -->
    <div class="mt-6 grid gap-x-8 gap-y-8 lg:grid-cols-3 lg:gap-y-0">
      <article v-for="k in DE.kontrolle.karten" :key="k.heading" class="border-t-2 border-ink pt-3 lg:row-span-3 lg:grid lg:grid-rows-subgrid">
        <h4 class="card-heading">{{ k.heading }}</h4>
        <div>
          <p v-for="a in k.absaetze" :key="a" class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ a }}</p>
        </div>
        <p class="mt-3 leading-relaxed font-medium text-ink">{{ k.schluss }}</p>
      </article>
    </div>
    <p class="mt-6 leading-relaxed text-ink-secondary">{{ DE.kontrolle.danach }}</p>

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.huerden.heading }}</h3>
    <ul role="list" class="mt-4 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="h in DE.huerden.liste" :key="h.heading" class="border-t border-hairline-on-frame pt-3">
        <h4 class="card-heading">{{ h.heading }}</h4>
        <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ h.text }}</p>
        <p class="mt-2 text-sm leading-relaxed text-ink"><span class="font-semibold">{{ DE.huerden.ansatz }}:</span> {{ h.ansatz }}</p>
      </li>
    </ul>

    <h3 class="mt-10 text-lg font-semibold text-ink">{{ DE.anknuepfen.heading }}</h3>
    <p class="mt-2 leading-relaxed text-ink-secondary">{{ DE.anknuepfen.text }}</p>
    <ol role="list" class="mt-3 divide-y divide-hairline">
      <li v-for="a in DE.anknuepfen.liste" :key="a.name" class="grid gap-x-8 gap-y-1 py-3.5 sm:grid-cols-[4rem_minmax(0,1fr)] lg:grid-cols-[4rem_minmax(0,1fr)_17rem]">
        <p class="font-heading text-lg leading-snug font-semibold text-ink tabular-nums">{{ a.jahr }}</p>
        <div class="leading-relaxed">
          <h4 class="card-heading">{{ a.name }}</h4>
          <p class="text-ink-secondary">{{ a.text }}</p>
        </div>
        <p class="text-sm leading-relaxed text-ink-secondary sm:col-start-2 lg:col-start-3 lg:pt-0.5">{{ a.gilt }}</p>
      </li>
    </ol>
  </div>
</template>
