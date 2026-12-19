import type { InjectionKey, Ref } from 'vue'
import { isSiteFeedbackOn } from '#shared/utils/siteFeedback'

/**
 * „Feedback zum Monitor": whether the dialog is open, what it was opened
 * for, and the text typed so far (30.11.2026). Provided once by the layout,
 * so the floating button, the dialog and „Fehler melden" in a section's
 * credit line share it without a store (the project keeps none on purpose).
 *
 * THE DRAFT LIVES IN MEMORY ONLY. A reader may close the dialog, look at
 * the page again and reopen it with the text still there; the layout stays
 * mounted across client-side navigation, so it survives that too. It is
 * written nowhere else, no localStorage, sessionStorage, cookie or
 * IndexedDB: `/datenschutz` says the site keeps nothing in the browser
 * but the reader's own „Gelesen" marks.
 * A reload ends it, and a sent entry clears it.
 */
export interface SiteFeedbackContext {
  /** `runtimeConfig.public.siteFeedback` as `isSiteFeedbackOn` reads it; off, nothing of the feature renders. */
  enabled: boolean
  isOpen: Readonly<Ref<boolean>>
  /** What the section's credit line called ours, when „Fehler melden" opened it. */
  claim: Readonly<Ref<string | undefined>>
  draft: Ref<string>
  open: (claim?: string) => void
  close: () => void
}

const SITE_FEEDBACK: InjectionKey<SiteFeedbackContext> = Symbol('siteFeedback')

/** Called once, in the layout. */
export function provideSiteFeedback(): SiteFeedbackContext {
  const enabled = isSiteFeedbackOn(useRuntimeConfig().public.siteFeedback)
  const isOpen = ref(false)
  const claim = ref<string>()
  const draft = ref('')

  const context: SiteFeedbackContext = {
    enabled,
    isOpen: readonly(isOpen),
    claim: readonly(claim),
    draft,
    open(forClaim) {
      if (!enabled) return
      claim.value = forClaim
      isOpen.value = true
    },
    close() {
      isOpen.value = false
    },
  }

  // A link inside the dialog (the page „Feedback zum Monitor") leads away;
  // the dialog must not stay open over the next page.
  const route = useRoute()
  watch(() => route.path, () => context.close())

  provide(SITE_FEEDBACK, context)
  return context
}

/** The layout's context; `null` where no layout provides one (the failure page). */
export function useSiteFeedback(): SiteFeedbackContext | null {
  return inject(SITE_FEEDBACK, null)
}
