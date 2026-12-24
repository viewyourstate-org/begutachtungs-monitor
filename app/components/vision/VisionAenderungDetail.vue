<script setup lang="ts">
/**
 * What an opened line of „Wer was ändern kann" says (`VisionStrecken`): the
 * change today and in the goal, who does it already, what it needs, its
 * format, course and legal basis, the same seven for every change. A
 * „Nr. 10" in the text leads to that change (`VisionText`).
 */
import { VISION_AENDERN_DE as DE, VISION_BRAUCHT_DE, type VisionAenderung } from '~/utils/visionAenderungen'

/** `desLandes`: „Heute" is the example's Land, not everyone's (`VisionInstitution`). */
const props = defineProps<{ aenderung: VisionAenderung; desLandes?: boolean }>()

const zeilen = computed((): { was: string; text: readonly { lead?: string; text: string }[] }[] => {
  const a = props.aenderung
  return [
    { was: props.desLandes ? DE.felder.heuteDort : DE.felder.heute, text: [{ text: a.heute }] },
    { was: DE.felder.ziel, text: [{ lead: a.ort, text: a.neu }] },
    { was: DE.felder.schon, text: [{ text: a.schon }] },
    { was: DE.felder.braucht, text: [{ text: VISION_BRAUCHT_DE[a.braucht] }, ...(a.dazu ? [{ text: a.dazu }] : [])] },
    { was: DE.felder.format, text: typeof a.format === 'string' ? [{ text: a.format }] : a.format },
    { was: DE.felder.ablauf, text: [{ text: a.ablauf }] },
    { was: DE.felder.grundlage, text: [{ text: a.grundlage }] },
  ]
})
</script>

<template>
  <dl class="space-y-2 text-sm leading-relaxed text-ink-secondary">
    <div v-for="z in zeilen" :key="z.was" class="grid gap-x-6 @[40rem]:grid-cols-[8.5rem_minmax(0,1fr)]">
      <dt class="font-medium text-ink">{{ z.was }}</dt>
      <dd>
        <p v-for="t in z.text" :key="t.text"><span v-if="t.lead" class="font-medium text-ink">{{ t.lead }}: </span><VisionText :text="t.text" /></p>
      </dd>
    </div>
  </dl>
</template>
