<script setup lang="ts">
/**
 * A folded sub-section: the house <details> with the heading IN the
 * <summary> and the chevron on the right (04.10.2026; written out four
 * times — the draft page's two „Dokumente", the RIS page's, and the folded
 * parts of the Kurzinformation).
 *
 * The heading in the summary since 18.09.2026: the page's outline must not
 * depend on what the reader happens to have open, and a screen-reader jump
 * through the headings has to find the section closed too. Heading content
 * is allowed in <summary>. Native, so find-in-page opens it and nothing
 * above it moves when it opens.
 *
 * No border-t since 03.10.2026: the full-width hairline was the strongest
 * line inside a section and outranked the section boundary; the summary's
 * hover ground and the chevron carry the fold alone.
 *
 * `size`: `lg` is a station's sub-section (the h3 of `PageSubsection`),
 * `base` the face the folded parts of the Kurzinformation had until
 * 03.12.2026 (no fold uses it since), `sm` a label below a sub-section's
 * h3: the folded parts of the source's summary, in the face of the open
 * ones and of the reasoning's headings (03.12.2026). The row
 * keeps its target height whatever the size: `min-h-target` and `py-3`
 * set it, not the text.
 *
 * `level`: the heading's element, h3 unless the fold stands under an h3
 * sub-section (03.12.2026: the parts of the Kurzinformation, under „Worum
 * geht es?" inside „Der Entwurf"). The face follows `size`, never the level.
 *
 * `toggle` says whether the fold is now open — for a fold whose content is
 * read only when a reader opens it.
 */
const SIZE_CLASS = { lg: 'text-lg', base: 'text-base', sm: 'text-sm' } as const

const emit = defineEmits<{ toggle: [open: boolean] }>()
const onToggle = (event: Event) => emit('toggle', (event.target as HTMLDetailsElement).open)

withDefaults(
  defineProps<{
    heading: string
    /** For an anchor that points at the heading (`/bund/entwuerfe/[id]#dokumente`). */
    headingId?: string
    size?: 'lg' | 'base' | 'sm'
    /** The heading level: 3 for a station's sub-section, 4 under an h3 sub-section. */
    level?: 3 | 4
    /** Opens the fold from outside — a search with hits inside (`/eu-recht`). Closing it stays the reader's. */
    open?: boolean
  }>(),
  { headingId: undefined, size: 'lg', level: 3, open: false },
)
</script>

<template>
  <details class="group/fold" :open="open || undefined" @toggle="onToggle">
    <summary
      class="-mx-3 flex min-h-target cursor-pointer list-none items-center justify-between gap-3 rounded px-3 py-3 hover:bg-hover [&::-webkit-details-marker]:hidden"
    >
      <component :is="`h${level}`" :id="headingId" class="font-semibold text-ink" :class="SIZE_CLASS[size]">
        {{ heading }}
      </component>
      <UIcon
        name="i-lucide-chevron-down"
        class="size-4 shrink-0 text-ink-muted transition-transform group-open/fold:rotate-180"
        aria-hidden="true"
      />
    </summary>
    <slot />
  </details>
</template>
