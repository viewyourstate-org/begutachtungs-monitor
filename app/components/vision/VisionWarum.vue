<script setup lang="ts">
/**
 * „Warum man den Weg heute nur mühsam verfolgen kann": three findings for
 * who lives with laws and three for who makes them, the groups in the look
 * and the words of „Wem es nützt" (`VisionNutzen`). In each group one sheet
 * with a row per finding: its figure, what stands behind it and the goal.
 * The figure in the site's form for one that stands alone (`StatTiles`):
 * serif, on a line of its own, its words under it.
 *
 * Rows, not three cards side by side: the texts differ in length, and as
 * cards the shorter two ended in an empty band of up to 270 px.
 */
import { VISION_WARUM_DE as DE } from '~/utils/visionTexte'
</script>

<template>
  <div>
    <template v-for="(g, i) in DE.gruppen" :key="g.heading">
      <h3 class="text-lg font-semibold text-ink" :class="i ? 'mt-10' : 'mt-6'">{{ g.heading }}</h3>
      <div class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
        <article v-for="f in g.funde" :key="f.heading" class="px-5 py-5">
          <h4 class="card-heading">{{ f.heading }}</h4>
          <div class="mt-3 grid gap-x-8 gap-y-3 text-sm leading-relaxed md:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,4fr)]">
            <p class="text-base leading-relaxed text-ink">
              <span class="mb-2 block"><span class="font-heading text-5xl leading-none">{{ f.zahl }}</span><template v-if="f.von">{{ ' ' }}<span class="font-heading text-2xl text-ink-secondary">{{ f.von }}</span></template></span>
              {{ f.text }}
            </p>
            <div class="text-ink-secondary">
              <p v-if="typeof f.mehr === 'string'">{{ f.mehr }}</p>
              <p v-else>{{ f.mehr.before }}<NuxtLink v-if="f.mehr.link.href.startsWith('/')" :to="f.mehr.link.href" class="link-inline">{{ f.mehr.link.label }}</NuxtLink><ExternalLink v-else :href="f.mehr.link.href" class="link-inline">{{ f.mehr.link.label }}</ExternalLink>{{ f.mehr.after }}</p>
              <!-- One under the other: that no two are written alike shows only where they start on one line. -->
              <ul v-if="f.schreibweisen" role="list" class="mt-2 border-l-2 border-hairline-on-frame pl-3 text-ink">
                <li v-for="s in f.schreibweisen" :key="s">{{ s }}</li>
              </ul>
            </div>
            <p class="text-ink md:border-l md:border-hairline md:pl-8"><span class="font-semibold">{{ DE.ziel }}:</span> {{ f.ziel }}</p>
          </div>
        </article>
      </div>
    </template>
  </div>
</template>
