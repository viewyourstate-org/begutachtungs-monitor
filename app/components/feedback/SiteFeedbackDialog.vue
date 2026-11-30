<script setup lang="ts">
/**
 * The dialog „Feedback zum Monitor" opens in (30.11.2026), from the button
 * at the foot of every page or from „Fehler melden" in a credit line.
 *
 * THE BROWSER'S OWN <dialog>, with `showModal()`: it makes the page behind
 * inert, keeps the focus inside, closes on Esc and puts the focus back.
 * No focus-trap library and no Nuxt UI modal, which would bring a second
 * way to do what the element does. The focus is also put back by hand on
 * close: Safari does not focus a button on click, so the browser's own
 * return would land on the page, not on „Fehler melden".
 *
 * THE FOCUS GOES TO THE HEADING, not to the field: the notice under it has
 * to be read first, and on a phone a focused field brings up the keyboard
 * over it.
 *
 * THE FORM STAYS MOUNTED once the dialog was first opened (01.12.2026); a
 * closed <dialog> shows nothing. Mounted only while open, a send that the
 * reader closed the dialog on finished in an unmounted form: the sent text
 * stayed and no thanks came. `active` tells the form whether it is seen.
 *
 * Below `sm` a sheet across the bottom of the screen, from `sm` a centred
 * box; never wider or taller than the screen, its content scrolls inside.
 * A click on the backdrop closes it, which is harmless: the text stays
 * (`draft`). No animation.
 *
 * PLACED BY THE SCREEN, NOT BY THE PAGE (01.12.2026, WCAG 1.4.12). With
 * larger text spacing at 320 px the dialog stood 336 px wide and its end,
 * the failure line under „Senden", below the screen. Inside, the address
 * and the heading now wrap. Outside, a phone's browser widens the layout
 * viewport to the widest line of the page behind (the footer's address,
 * a long law's name), and a fixed element's `100 %` and `bottom: 0` follow
 * that, not the screen. So the box is placed and sized by `min(100%,
 * 100dvw)` and `min(100%, 100dvh)`: the screen where the page is wider,
 * the page where a scrollbar makes it narrower than the screen.
 */
import { SITE_FEEDBACK_DE } from '~/utils/siteFeedback'

const feedback = useSiteFeedback()
const COPY = SITE_FEEDBACK_DE
const headingId = useId()

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const heading = useTemplateRef<HTMLElement>('heading')
let opener: HTMLElement | null = null

/** Set on the first opening and never unset: from then on the form stays. */
const opened = ref(false)

watch(() => feedback?.isOpen.value, (open) => {
  const el = dialog.value
  if (!el) return
  if (open && !el.open) {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    opened.value = true
    el.showModal()
    // The heading is outside the form and there already.
    heading.value?.focus()
  } else if (!open && el.open) {
    el.close()
  }
})

/** Esc, „Schließen" and the backdrop all end here. */
function onClose() {
  feedback?.close()
  if (opener?.isConnected) opener.focus()
  opener = null
}

/* The backdrop is the <dialog> element itself, outside its inner box.
   Pressed AND released there: a text selection dragged out of the field
   must not close it. */
let pressedOnBackdrop = false
function onPointerDown(event: PointerEvent) {
  pressedOnBackdrop = event.target === dialog.value
}
function onClick(event: MouseEvent) {
  if (pressedOnBackdrop && event.target === dialog.value) dialog.value?.close()
  pressedOnBackdrop = false
}
</script>

<template>
  <!-- Rendered closed on the server: a closed <dialog> shows nothing. -->
  <dialog
    v-if="feedback?.enabled"
    ref="dialog"
    :aria-labelledby="headingId"
    class="inset-auto top-[min(100%,100dvh)] left-0 m-0 max-h-[min(100%,100dvh)] w-[min(100%,100dvw)] max-w-none -translate-y-full overflow-y-auto overscroll-contain rounded-t-xl border border-b-0 border-hairline bg-surface p-0 text-ink backdrop:bg-ink/40 sm:top-[min(50%,50dvh)] sm:left-[min(50%,50dvw)] sm:max-h-[calc(min(100%,100dvh)-2rem)] sm:w-[calc(min(100%,100dvw)-2rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:border-b print:hidden"
    @close="onClose"
    @pointerdown="onPointerDown"
    @click="onClick"
  >
    <div class="px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
      <div class="flex items-start justify-between gap-4">
        <h2 :id="headingId" ref="heading" tabindex="-1" class="card-heading mt-1.5 min-w-0 rounded text-lg">
          {{ COPY.name }}
        </h2>
        <UButton color="neutral" variant="ghost" class="-mr-2 shrink-0" @click="dialog?.close()">
          {{ COPY.close }}
        </UButton>
      </div>
      <SiteFeedbackForm
        v-if="opened"
        v-model="feedback.draft.value"
        class="mt-3"
        :claim="feedback.claim.value"
        :active="feedback.isOpen.value"
        closable
        @close="dialog?.close()"
      />
    </div>
  </dialog>
</template>
