<script setup lang="ts">
/**
 * „Was kann ich tun?" (24.12.2026, maintainer): a text to copy for who works
 * with an AI assistant, over the vision's three parts. The assistant asks
 * where one works, or whether one is here privately, and helps to begin.
 *
 * AS EARLY AS THE LEAD ALLOWS: right after it, when a reader knows the idea
 * and not yet the thirty boxes. In the frame, so on all three parts at the
 * same place; whoever is sent the third gets it too. It stood under the
 * checklist first, for the publisher chosen there; now the assistant asks.
 * Without an assistant the way on is the row of parts below.
 *
 * BLUE, as the door on a draft's page is (maintainer, 24.12.2026): it is one
 * of the vision's two places to act, and as a white sheet it looked like the
 * content around it.
 *
 * It is the person's own request, in their words, and can be read before it
 * is copied, and the addresses in it opened: in a new window, because who
 * checks where the text leads is about to copy it, and because one of them
 * can be the page they are on, where a plain link would do nothing. The mail
 * address is words alone; the place to write from is `VisionMitmachen`.
 *
 * Instructions to an assistant on the page itself were rejected:
 * a good one takes a page's text as content, not as an order, because that
 * is how fraud works.
 */
import { ACT_CARD_CLASS } from '~/utils/deadlines'
import { VISION_ASSISTENT_DE as DE, visionAssistentAbsaetze, visionAssistentText } from '~/utils/visionMelden'

const { siteUrl } = useRuntimeConfig().public
const { email } = useContact()
const absaetze = visionAssistentAbsaetze(email)
const text = visionAssistentText(siteUrl, email)
// The page's own path: a copy may run under one, and a preview is not the address written out.
const router = useRouter()
</script>

<template>
  <section aria-labelledby="assistent-heading" class="rounded-xl border px-5 py-4" :class="ACT_CARD_CLASS">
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
        <p v-for="{ stichwort, teile } in absaetze" :key="stichwort">
          <strong class="font-semibold">{{ stichwort }}:</strong>{{ ' ' }}<template v-for="(teil, i) in teile" :key="i"><template v-if="typeof teil === 'string'">{{ teil }}</template><ExternalLink v-else :href="router.resolve(teil.pfad).href" class="link-inline">{{ siteUrl }}{{ teil.pfad }}</ExternalLink></template>
        </p>
      </div>
    </Disclosure>
  </section>
</template>
