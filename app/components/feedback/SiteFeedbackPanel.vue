<script setup lang="ts">
/**
 * The form of „Feedback zum Monitor" and its foot band, the inside of a
 * white sheet (01.12.2026): in the dialog under its head band, on
 * `/feedback` in a card of its own, because what one operates is a white
 * card (`FactList`'s box grammar). One component, so the two cannot drift
 * apart. The sheet itself (edge, corners, head) is the caller's.
 *
 * The foot says what a reader has to know before sending
 * (`SiteFeedbackNote`) and goes once the thanks stand in place of the form.
 */
withDefaults(defineProps<{
  /** What the section's credit line called ours; only from „Fehler melden". */
  claim?: string
  /** Whether the reader can see the form (`SiteFeedbackForm`). */
  active?: boolean
}>(), { active: true })

const text = defineModel<string>({ default: '' })
const sent = ref(false)
</script>

<template>
  <div>
    <SiteFeedbackForm v-model="text" v-model:sent="sent" class="p-4" :claim="claim" :active="active" />
    <SiteFeedbackNote v-if="!sent" class="border-t border-hairline px-4 py-3" />
  </div>
</template>
