<script setup lang="ts">
/**
 * „Vor allem zwei Wege führen zu einem Gesetz": the way over the government
 * and the way over members of parliament as two lines side by side that
 * meet at the parliament (maintainer, 23.12.2026: where they meet has to be
 * seen), in the marks of `/wege` (`VisionStation`).
 *
 * THE ROWS ARE SHARED (subgrid), so „Antrag" stands level with the
 * Regierungsvorlage however long the texts are: both are what goes to the
 * parliament. Beside the draft and the Begutachtung the right line is
 * dashed, with the words that this way has neither. The corner between the
 * two halves is the border of one box, from the left line's middle to the
 * right line's (6 px and 8 px into the marks' 14 px column); no drawing, so
 * nothing has to be measured.
 *
 * Aloud, each way is a list under its heading, then the stretch both share
 * under its own name.
 */
import { VISION_WEGE_DE as DE } from '~/utils/visionTexte'
</script>

<template>
  <div class="mt-6 rounded-xl border border-hairline bg-surface px-5 pt-4 pb-5">
    <!-- 1rem between the lines' columns on a phone, 2.5rem from `sm`: the corner reaches over it. Below 360 px a long word of the running text can be wider than its half, so there it is hyphenated. -->
    <div class="grid grid-cols-[minmax(0,6fr)_minmax(0,5fr)] gap-x-(--lanes) max-[22.5rem]:hyphens-auto max-[22.5rem]:[hyphenate-limit-chars:10_4_4] [--lanes:1rem] sm:grid-cols-2 sm:[--lanes:2.5rem]">
      <section class="row-span-5 grid grid-cols-1 grid-rows-subgrid">
        <h3 class="pb-4 card-heading">{{ DE.regierung.name }}</h3>
        <ol role="list" class="row-span-4 grid grid-cols-1 grid-rows-subgrid">
          <VisionStation v-for="(s, i) in DE.regierung.stationen" :key="s.name" :station="s" :weiter="i < DE.regierung.stationen.length - 1 ? 'station' : 'ende'" />
        </ol>
      </section>
      <section class="col-start-2 row-span-5 grid grid-cols-1 grid-rows-subgrid">
        <h3 class="pb-4 card-heading">{{ DE.abgeordnete.name }}</h3>
        <p class="relative row-span-2 row-start-3 pl-6.5 text-sm leading-relaxed text-ink-secondary">
          <span class="absolute top-0 -bottom-2 left-1.5 border-l-2 border-dashed border-ink" aria-hidden="true" />
          {{ DE.abgeordnete.ohne }}
        </p>
        <ol role="list" class="row-start-5">
          <VisionStation v-for="s in DE.abgeordnete.stationen" :key="s.name" :station="s" weiter="ende" />
        </ol>
      </section>
      <!-- Where the two meet. -->
      <div class="relative h-7" aria-hidden="true">
        <span class="absolute top-0 -bottom-3 left-1.5 border-l-2 border-ink" />
        <span class="absolute top-0 left-1.5 h-4 rounded-br-2xl border-r-2 border-b-2 border-ink" style="right: calc(-0.5rem - var(--lanes))" />
      </div>
    </div>
    <ol role="list" :aria-label="DE.gemeinsam.name">
      <VisionStation v-for="(s, i) in DE.gemeinsam.stationen" :key="s.name" :station="s" :weiter="i < DE.gemeinsam.stationen.length - 1 ? 'station' : undefined" />
    </ol>
  </div>
</template>
