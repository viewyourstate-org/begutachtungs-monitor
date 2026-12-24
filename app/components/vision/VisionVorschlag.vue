<script setup lang="ts">
/**
 * Our proposal for the common data structure (`visionDatenstruktur.ts`,
 * 24.12.2026): what every document holds, then what each kind adds, as the
 * rows of „Fragen und Einwände" are: closed, the names of the entries;
 * opened, what stands in each. Under it an example as a file, and the
 * standards by name.
 */
import { VISION_VORSCHLAG, VISION_VORSCHLAG_DE as DE } from '~/utils/visionDatenstruktur'
import { VISION_STANDARDS_DE as STANDARDS } from '~/utils/visionZiel'

const namen = (felder: readonly { name: string }[]) => felder.map((f) => f.name).join(' · ')
</script>

<template>
  <div>
    <div class="@container mt-6 divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface">
      <details v-for="d in VISION_VORSCHLAG" :key="d.key" class="group/vorschlag">
        <summary class="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)] gap-x-2 px-5 py-3.5 focus-ring-off hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
          <UIcon name="i-lucide-chevron-down" class="mt-1 size-4 shrink-0 text-ink-muted transition-transform group-open/vorschlag:rotate-180" aria-hidden="true" />
          <span class="gap-x-6 @[44rem]:grid @[44rem]:grid-cols-[14rem_minmax(0,1fr)]">
            <span class="block font-semibold text-ink">{{ d.name }}<span v-if="d.struktur" class="block text-sm font-normal text-ink-secondary">{{ d.struktur }}</span></span>
            <span class="mt-0.5 block leading-relaxed text-ink-secondary @[44rem]:mt-0">{{ namen(d.felder) }}</span>
          </span>
        </summary>
        <div class="space-y-3 border-t border-hairline bg-page py-4 pr-5 pl-11 text-sm leading-relaxed text-ink-secondary">
          <dl class="space-y-2">
            <div v-for="f in d.felder" :key="f.name" class="grid gap-x-6 @[44rem]:grid-cols-[14rem_minmax(0,1fr)]">
              <dt class="font-medium text-ink">{{ f.name }}<span v-if="f.neu" class="font-normal text-ink-secondary"> ({{ DE.neu }})</span></dt>
              <dd>{{ f.text }}</dd>
            </div>
          </dl>
          <p v-if="d.dazu">{{ d.dazu }}</p>
        </div>
      </details>
    </div>
    <p class="mt-3 text-sm leading-relaxed text-ink-secondary">{{ DE.pflicht }} {{ DE.neuText }}</p>
    <Disclosure class="mt-4">
      <template #summary>{{ DE.beispiel.summary }}</template>
      <p class="mt-2 text-sm text-ink-secondary">{{ DE.beispiel.text }}</p>
      <div class="mt-3 grid gap-4 lg:grid-cols-2">
        <div v-for="b in DE.beispiel.dateien" :key="b.name" class="min-w-0">
          <h3 class="font-sans text-sm font-semibold text-ink">{{ b.name }}</h3>
          <pre class="mt-2 rounded-xl border border-hairline bg-surface px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap text-ink wrap-anywhere"><code>{{ b.text }}</code></pre>
        </div>
      </div>
    </Disclosure>
    <Disclosure class="mt-1">
      <template #summary>{{ STANDARDS.heading }}</template>
      <dl class="mt-3 divide-y divide-hairline rounded-xl border border-hairline bg-surface">
        <div v-for="s in STANDARDS.liste" :key="s.name" class="grid gap-x-8 px-5 py-4 text-sm leading-relaxed sm:grid-cols-[9rem_minmax(0,1fr)]">
          <dt class="card-heading">{{ s.name }}</dt>
          <dd class="text-ink-secondary">{{ s.text }} <ExternalLink :href="s.link.href" class="link-inline">{{ s.link.label }}</ExternalLink></dd>
        </div>
      </dl>
    </Disclosure>
  </div>
</template>
