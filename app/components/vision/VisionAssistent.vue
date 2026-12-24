<script setup lang="ts">
/**
 * „Was kann ich tun?" (24.12.2026, maintainer): a text to copy for who works
 * with an AI assistant, over the vision's three parts. The assistant asks
 * where one works and what one can move there, and helps to begin.
 *
 * AS EARLY AS THE LEAD ALLOWS: right after it, when a reader knows the idea
 * and not yet the thirty boxes. In the frame, so on all three parts at the
 * same place; whoever is sent the third gets it too. It stood under the
 * checklist first, for the publisher chosen there; now the assistant asks.
 * Without an assistant the way on is the row of parts below.
 *
 * It is the person's own request, in their words, and can be read before it
 * is copied. Instructions to an assistant on the page itself were rejected:
 * a good one takes a page's text as content, not as an order, because that
 * is how fraud works.
 */
import { VISION_CHANGES_PATH, VISION_PATH } from '#shared/utils/visionAddress'
import { VISION_ASSISTENT_DE as DE, visionAssistentText } from '~/utils/visionMelden'

const { siteUrl } = useRuntimeConfig().public
const { email } = useContact()
const text = visionAssistentText({ vision: `${siteUrl}${VISION_PATH}`, aenderungen: `${siteUrl}${VISION_CHANGES_PATH}` }, email)
</script>

<template>
  <section aria-labelledby="assistent-heading" class="rounded-xl border border-hairline bg-surface px-5 py-4">
    <div class="gap-x-8 sm:flex sm:items-center sm:justify-between">
      <div>
        <h2 id="assistent-heading" class="card-heading">{{ DE.heading }}</h2>
        <p class="mt-1 text-sm leading-relaxed text-ink-secondary">{{ DE.lead }}</p>
      </div>
      <CopyButton :text="text" :what="DE.was" class="mt-3 shrink-0 sm:mt-0">{{ DE.kopieren }}</CopyButton>
    </div>
    <Disclosure tone="secondary" class="mt-1">
      <template #summary>{{ DE.ansehen }}</template>
      <!-- The rule of a help text (`TermNote`): what opened, set off from the box's own words. -->
      <div class="mt-1 mb-1 max-w-3xl space-y-2 border-l-4 border-baseline pl-4 text-sm leading-relaxed text-ink wrap-anywhere">
        <p v-for="absatz in text.split('\n\n')" :key="absatz">{{ absatz }}</p>
      </div>
    </Disclosure>
  </section>
</template>
