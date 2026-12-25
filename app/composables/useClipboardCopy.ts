import type { ComputedRef, Ref } from 'vue'
import { repeatable } from '~/utils/copyText'

/** The way before `navigator.clipboard`: a field that holds the text, selected and copied. The focus goes back to where it was. */
function copyFromField(text: string): boolean {
  const back = document.activeElement
  const field = document.createElement('textarea')
  field.value = text
  field.readOnly = true
  field.style.cssText = 'position:fixed;top:0;opacity:0'
  document.body.append(field)
  field.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    field.remove()
    if (back instanceof HTMLElement) back.focus({ preventScroll: true })
  }
}

/**
 * Copy a string, and say that it happened (22.10.2026) — the mechanics of
 * `CiteButton`, shared since the e-mail address of a Land's draft became
 * copyable too (`CopyButton`).
 *
 * `copied` holds for 2,5 s, for the button's label; `announcement` is what a
 * status region says, empty when mounted and filled afterwards, so a screen
 * reader hears the result and not only the click. It repeats what was copied,
 * if that is one line (`repeatable`).
 *
 * Where the browser refuses the clipboard (an insecure context, a denied
 * permission) the older way copies from a field that holds the text
 * (25.12.2026). Until then a browser prompt held it for a manual copy, which is
 * left for where that fails too: its one line loses the paragraphs of a prompt
 * on `/vision`, and Chrome cuts what stands in it.
 */
export function useClipboardCopy(
  text: () => string,
  describe: { prompt: string; done: string },
): { copied: Ref<boolean>; announcement: ComputedRef<string>; copy: () => Promise<void> } {
  const copied = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  async function copy() {
    try {
      await navigator.clipboard.writeText(text())
    } catch {
      if (!copyFromField(text())) {
        window.prompt(describe.prompt, text())
        return
      }
    }
    copied.value = true
    clearTimeout(timer)
    timer = setTimeout(() => { copied.value = false }, 2500)
  }

  onBeforeUnmount(() => clearTimeout(timer))

  return {
    copied,
    announcement: computed(() => (copied.value ? [describe.done, repeatable(text())].filter(Boolean).join(': ') : '')),
    copy,
  }
}
