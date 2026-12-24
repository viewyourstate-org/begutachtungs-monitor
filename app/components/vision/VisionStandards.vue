<script setup lang="ts">
/**
 * The standards by name, folded, on `/vision/aenderungen`: right under the
 * table that names them first (`VisionEndzustand`; maintainer, 24.12.2026),
 * and only there. Until that day they stood under our proposal, two
 * sections after a reader had met the names.
 */
import { VISION_STANDARDS_DE as DE } from '~/utils/visionZiel'
</script>

<template>
  <Disclosure>
    <template #summary>{{ DE.heading }}</template>
    <dl class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
      <div v-for="s in DE.liste" :key="s.name" class="grid gap-x-8 px-5 py-4 text-sm leading-relaxed sm:grid-cols-[9rem_minmax(0,1fr)]">
        <dt class="card-heading">{{ s.name }}</dt>
        <dd class="text-ink-secondary">{{ s.text }} <ExternalLink :href="s.link.href" class="link-inline">{{ s.link.label }}</ExternalLink></dd>
      </div>
    </dl>
  </Disclosure>
</template>
