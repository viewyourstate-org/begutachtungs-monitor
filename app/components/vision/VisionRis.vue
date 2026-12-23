<script setup lang="ts">
/**
 * „Das RIS: Mit fertigen Gesetzen geht es schon", with a small table of two
 * rows: the Gesetzblätter of all ten are there, drafts and Vorlagen only
 * the Bund's. In the marks of the overview.
 */
import { VISION_STELLEN } from '~/utils/visionBestand'
import { VISION_RIS_DE as DE } from '~/utils/visionTexte'
</script>

<template>
  <div class="mt-3 grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-6 md:grid-cols-[minmax(0,1fr)_auto]">
    <div>
      <p v-for="a in DE.absaetze" :key="a" class="mt-3 leading-relaxed text-ink-secondary first:mt-0">{{ a }}</p>
    </div>
    <table class="w-full max-w-md border-separate border-spacing-0 self-start rounded-xl border border-hairline bg-surface text-sm">
      <caption class="pb-2 text-left font-medium text-ink">{{ DE.bild }}</caption>
      <thead>
        <tr>
          <td class="border-b border-hairline" />
          <th scope="col" class="w-32 border-b border-hairline px-3 py-2 text-left align-bottom text-xs font-medium text-ink-secondary hyphens-manual">{{ DE.oben }}</th>
          <th scope="col" class="border-b border-hairline px-3 py-2 text-left align-bottom text-xs font-medium text-ink-secondary hyphens-manual">{{ DE.unten }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(s, i) in VISION_STELLEN" :key="s.key">
          <th scope="row" class="py-1.5 pr-3 pl-4 text-left font-medium text-ink" :class="i > 0 && 'border-t border-hairline'">{{ s.name }}</th>
          <td class="px-3 py-1.5" :class="i > 0 && 'border-t border-hairline'">
            <span class="inline-flex items-center gap-2"><VisionMark :mark="s.key === 'bund' ? 'ja' : 'fehlt'" /> <span class="sr-only">{{ s.key === 'bund' ? DE.steht : DE.fehlt }}</span></span>
          </td>
          <td class="px-3 py-1.5" :class="i > 0 && 'border-t border-hairline'">
            <span class="inline-flex items-center gap-2"><VisionMark mark="ja" /> <span class="sr-only">{{ DE.steht }}</span></span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
