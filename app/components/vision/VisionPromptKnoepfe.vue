<script setup lang="ts">
/**
 * „Prompt kopieren" and „Prompt ansehen" at a box of the checklist
 * (`VisionListenDetail`), the pair „Was kann ich tun?" has (`VisionKopiertext`)
 * in the quiet look: dozens stand in one list.
 *
 * NOBODY COPIES WHAT THEY COULD NOT READ (maintainer, 25.12.2026). For some
 * hours the button stood alone, since the text is read where it is pasted; but
 * whether one trusts it is decided before that.
 *
 * A button and no `details` as there: what it opens spans the whole line, and
 * stands in another cell than the button.
 */
import { VISION_PROMPT_DE as DE } from '~/utils/visionMelden'

defineProps<{
  text: string
  /** Whose prompt it is, for a screen reader: the words on the buttons are the same at every box. */
  fuer: string
  /** The id of what „Prompt ansehen" opens. */
  controls: string
}>()
const offen = defineModel<boolean>({ required: true })
</script>

<template>
  <div class="-ml-2 flex flex-wrap gap-x-1 gap-y-2">
    <CopyButton :text="text" :what="DE.was" :name="`${DE.kopieren}: ${fuer}`" quiet>{{ DE.kopieren }}</CopyButton>
    <span class="-my-1 inline-flex">
      <UButton size="xs" color="neutral" variant="ghost" :aria-label="`${DE.ansehen}: ${fuer}`" :aria-expanded="offen" :aria-controls="offen ? controls : undefined" @click="offen = !offen">
        <UIcon name="i-lucide-chevron-down" class="size-4 shrink-0 text-ink-muted transition-transform" :class="offen && 'rotate-180'" aria-hidden="true" />
        {{ DE.ansehen }}
      </UButton>
    </span>
  </div>
</template>
