<script setup lang="ts">
/**
 * The lines of a checklist on `/vision/aenderungen`, by who is responsible
 * (`VisionListe`; a file of its own since the shared part is a list of its
 * own, 24.12.2026): the columns' names, then a line per document, its
 * boxes, how many of them are ticked, and what it opens.
 *
 * WHAT A LINE OPENS IS IN THE PAGE, HIDDEN, for every line: a program that
 * fetches the address gets the whole list with its words, not the closed
 * lines alone. One line is open at a time, over both lists: it is the
 * address's (`?dokument=vorlage`).
 *
 * THE COLUMNS' NAMES STAY IN SIGHT while one reads down the list, in both
 * lists (maintainer, 24.12.2026): the head is sticky to the window, as in
 * every table on a `TableFrame`. On a narrow sheet the boxes stand under one
 * another and there are no columns to name.
 *
 * A CLOSED LINE SAYS WHAT THERE IS AND WHAT IS NOT, by its boxes alone. What
 * a document is in today („Website und PDF") stood in brackets behind the
 * structure until the opened line said it under „Heute" (maintainer,
 * 24.12.2026).
 *
 * WHO CAN FILL HOW MANY OF THE EMPTY BOXES stands under each one's name
 * (maintainer, 24.12.2026), where its own lines begin, then whose the boxes
 * closed to programs are to open. What to begin with is marked at the boxes
 * (`visionListenzeichen`; maintainer, 24.12.2026): as a line of links here it
 * was the third text in a row over boxes that had not begun yet. The sentence
 * on the closed boxes has the same blue ground where the one named can open
 * them (maintainer, 24.12.2026).
 *
 * THE COUNT is of the boxes beside it (maintainer, 24.12.2026), and there is
 * none for a publisher as a whole.
 */
import { VISION_DOC_PARAM, visionZeileId, type VisionStelle } from '#shared/utils/visionAddress'
import { VISION_LISTE_DE as DE, VISION_LISTENZEILEN, visionGezaehlt, visionListenzeichen, type VisionListengruppe } from '~/utils/visionHaekchen'
import { VISION_FUER_ALLE_ID } from '~/utils/visionMelden'
import { VISION_ANFANG_CLASS, VISION_LISTE_COLUMNS, visionAbschnittTo, visionOpenAt, visionToggleTo, visionZeileTo } from '~/utils/visionZeilen'

const props = defineProps<{
  /** The columns' names, the structure's aside. */
  kopf: { zeile: string; angaben: string }
  gruppen: readonly VisionListengruppe[]
  /** Whose list it is; none for what is done once for all ten. */
  stelle?: VisionStelle
}>()

/* What is done once for all ten has no structure, and its entries take that column too. */
const mitStruktur = computed(() => props.gruppen.some((g) => g.zeilen.some((z) => z.struktur)))

/* Who can fill how many: only for a publisher's own, since in the shared list nobody waits for another. */
const mitWerKann = computed(() => props.gruppen.map((g) => ({ ...g, werKann: props.stelle ? DE.werKann(g) : null })))

const route = useRoute()
const offen = computed(() => visionOpenAt(route.query[VISION_DOC_PARAM], VISION_LISTENZEILEN))
const isOpen = (key: string) => offen.value === key
const toggleTo = (key: string) => visionToggleTo(route.query, VISION_DOC_PARAM, key, offen.value)
const stay = useStayPut(() => offen.value)
</script>

<template>
  <div class="sticky top-0 z-10 hidden border-b border-hairline bg-surface px-5 py-2.5 text-xs font-semibold text-ink-secondary" :class="VISION_LISTE_COLUMNS" aria-hidden="true">
    <span class="pl-6">{{ kopf.zeile }}</span><span v-if="mitStruktur">{{ DE.struktur }}</span><span :class="!mitStruktur && 'col-span-2'">{{ kopf.angaben }}</span>
  </div>
  <section v-for="(g, gi) in mitWerKann" :key="g.name" :class="gi > 0 && 'border-t border-hairline'">
    <div class="px-5 pt-4 pb-1">
      <h4 class="card-heading">{{ g.name }}</h4>
      <p v-if="g.dazu" class="text-sm leading-relaxed text-ink-secondary">{{ g.dazu }}</p>
      <p v-if="g.werKann" class="text-sm leading-relaxed text-ink-secondary">{{ g.werKann.before }}<NuxtLink v-if="g.werKann.link" :to="g.werKann.link.zeile ? visionZeileTo(route.query, g.werKann.link.zeile) : visionAbschnittTo(route.query, VISION_FUER_ALLE_ID)" class="link-inline">{{ g.werKann.link.label }}</NuxtLink>{{ g.werKann.after ?? '' }}.</p>
      <p v-if="g.sperre" class="text-sm leading-relaxed" :class="g.sperre.selbst ? [VISION_ANFANG_CLASS, 'mt-1.5 mb-1 w-fit text-ink'] : 'text-ink-secondary'">{{ g.sperre.worte }}</p>
    </div>
    <ul role="list" class="pb-2">
      <li v-for="z in g.zeilen" :id="visionZeileId(z.key)" :key="z.key" :data-deep-link="isOpen(z.key) || undefined" class="scroll-mt-4 @[44rem]:scroll-mt-12">
        <div class="relative px-5 py-3 text-sm leading-snug text-ink hover:bg-hover" :class="VISION_LISTE_COLUMNS">
          <div class="flex items-start gap-2">
            <UIcon name="i-lucide-chevron-down" class="mt-0.5 size-4 shrink-0 text-ink-muted transition-transform" :class="isOpen(z.key) && 'rotate-180'" aria-hidden="true" />
            <!-- The count stands under the name, on a phone at the line's end. -->
            <div class="flex min-w-0 grow flex-wrap justify-between gap-x-3 @[44rem]:block">
              <NuxtLink
                :to="toggleTo(z.key)"
                replace
                :aria-expanded="isOpen(z.key) ? 'true' : 'false'"
                :aria-controls="`${visionZeileId(z.key)}-details`"
                class="scroll-mt-4 font-medium focus-ring-off @[44rem]:scroll-mt-14 after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-accent"
                @click="stay"
              >{{ z.name }}</NuxtLink>
              <p class="text-ink-secondary tabular-nums @[44rem]:mt-0.5">{{ DE.gezaehlt(visionGezaehlt(z)) }}</p>
            </div>
          </div>
          <!-- On a phone the entries stand under the structure they belong in. -->
          <VisionPunkt v-if="z.struktur" :stand="visionListenzeichen(z.struktur)" :name="z.struktur.name" class="mt-2.5 ml-6 font-medium @[44rem]:mt-0 @[44rem]:ml-0" />
          <!-- Only a word too long for a phone's column is hyphenated („Verfahrensnummer"). Beside the structure there is room for two columns of entries only on a wide sheet: before, „Stellungnahmen" ran over the edge. -->
          <ul role="list" class="mt-2.5 ml-6 grid hyphens-auto [hyphenate-limit-chars:16] grid-cols-1 content-start gap-x-5 gap-y-2 @[22rem]:grid-cols-2 @[44rem]:mt-0 @[44rem]:ml-0" :class="z.struktur ? '@[44rem]:grid-cols-1 @[52rem]:grid-cols-2' : '@[44rem]:col-span-2'">
            <li v-for="a in z.angaben" :key="a.key">
              <VisionPunkt :stand="visionListenzeichen(a)" :name="a.name"><span v-if="a.seit || a.zahl" class="text-ink-secondary"> ({{ a.zahl ?? `${DE.seit} ${a.seit}` }})</span></VisionPunkt>
            </li>
          </ul>
        </div>
        <div :id="`${visionZeileId(z.key)}-details`" :hidden="!isOpen(z.key)" class="my-1 border-y border-hairline bg-page px-5 py-4">
          <VisionListenDetail :zeile="z" :stelle="stelle" :gruppe="g" :offen="isOpen(z.key)" />
        </div>
      </li>
    </ul>
  </section>
</template>
