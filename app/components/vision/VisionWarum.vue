<script setup lang="ts">
/**
 * „Warum man den Weg heute nur mühsam verfolgen kann": three findings, each
 * a sheet with its figure or its picture, what stands behind it, and the
 * goal under a line of its own.
 */
import { VISION_WARUM_DE as DE } from '~/utils/visionTexte'

const SHEET = 'flex flex-col rounded-xl border border-hairline bg-surface px-5 py-4'
const ZIEL = 'mt-4 border-t border-hairline pt-3 text-sm leading-relaxed text-ink'
</script>

<template>
  <div class="mt-6 grid gap-3 lg:grid-cols-3">
    <article :class="SHEET">
      <h3 class="card-heading">{{ DE.orte.heading }}</h3>
      <p class="mt-2 leading-relaxed text-ink"><span class="text-2xl font-semibold tabular-nums">{{ DE.orte.zahl }}</span> {{ DE.orte.text }}</p>
      <p class="mt-2 text-sm leading-relaxed text-ink-secondary">
        {{ DE.orte.mehr.before }}<ExternalLink :href="DE.orte.mehr.link.href" class="link-inline">{{ DE.orte.mehr.link.label }}</ExternalLink>{{ DE.orte.mehr.after }}
      </p>
      <div class="grow" />
      <p :class="ZIEL"><span class="font-semibold">{{ DE.ziel }}:</span> {{ DE.orte.ziel }}</p>
    </article>
    <article :class="SHEET">
      <h3 class="card-heading">{{ DE.weg.heading }}</h3>
      <!-- The way with its gap: between the Begutachtung and the Vorlage the
           line is dotted, and the words say what is missing there. -->
      <ol role="list" class="mt-3 text-sm">
        <li v-for="(s, i) in DE.weg.stationen" :key="s" class="relative flex gap-3" :class="i < DE.weg.stationen.length - 1 && 'pb-3'">
          <span
            v-if="i < DE.weg.stationen.length - 1"
            class="absolute top-3 -bottom-2.5 left-[0.28125rem]"
            :class="i === 0 ? 'border-l-2 border-dotted border-ink' : 'border-l border-hairline-on-frame'"
            aria-hidden="true"
          />
          <span class="relative mt-1.5 size-2.5 shrink-0 rounded-full bg-ink forced-colors:border" aria-hidden="true" />
          <span class="text-ink">{{ s }}<span v-if="i === 1" class="block text-ink-secondary">{{ DE.weg.luecke }}</span></span>
        </li>
      </ol>
      <p class="mt-3 leading-relaxed text-ink">{{ DE.weg.text }}</p>
      <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ DE.weg.mehr }}</p>
      <div class="grow" />
      <p :class="ZIEL"><span class="font-semibold">{{ DE.ziel }}:</span> {{ DE.weg.ziel }}</p>
    </article>
    <article :class="SHEET">
      <h3 class="card-heading">{{ DE.richtlinie.heading }}</h3>
      <p class="mt-2 leading-relaxed text-ink"><span class="text-2xl font-semibold tabular-nums">{{ DE.richtlinie.zahl }}</span> {{ DE.richtlinie.text }}</p>
      <p class="mt-2 text-sm leading-relaxed text-ink-secondary">{{ DE.richtlinie.mehr }}</p>
      <ul role="list" class="mt-1 text-sm leading-relaxed text-ink">
        <li v-for="s in DE.richtlinie.schreibweisen" :key="s">{{ s }}</li>
      </ul>
      <div class="grow" />
      <p :class="ZIEL"><span class="font-semibold">{{ DE.ziel }}:</span> {{ DE.richtlinie.ziel }}</p>
    </article>
  </div>
</template>
