<script setup lang="ts">
/**
 * A text to copy for who works with an AI assistant (24.12.2026): the
 * address of this publisher's list, and what the assistant should ask
 * first. It is the person's own request, in their words, and stands here to
 * be read before it is copied. Instructions to an assistant on the page
 * itself were rejected: a good one takes a page's text as content, not as
 * an order, because that is how fraud works.
 */
import { visionListHref } from '~/utils/visionHaekchen'
import { VISION_ASSISTENT_DE as DE, visionAssistentText } from '~/utils/visionMelden'
import type { VisionStelle } from '#shared/utils/visionAddress'

const props = defineProps<{ stelle: { key: VisionStelle; name: string } }>()

const { siteUrl } = useRuntimeConfig().public
const text = computed(() => visionAssistentText(props.stelle, `${siteUrl}${visionListHref(props.stelle.key)}`))
</script>

<template>
  <Disclosure>
    <template #summary>{{ DE.summary }}</template>
    <div class="mt-2 max-w-3xl text-sm leading-relaxed text-ink-secondary">
      <p>{{ DE.lead }}</p>
      <div class="mt-3 space-y-2 rounded-xl border border-hairline bg-surface px-5 py-4 text-ink wrap-anywhere">
        <p v-for="absatz in text.split('\n\n')" :key="absatz">{{ absatz }}</p>
      </div>
      <CopyButton :text="text" :what="DE.was" class="mt-3">{{ DE.kopieren }}</CopyButton>
    </div>
  </Disclosure>
</template>
