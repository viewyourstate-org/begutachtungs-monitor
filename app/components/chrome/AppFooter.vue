<script setup lang="ts">
/**
 * A colophon, not a marketing surface, with one exception named below. The subscription box that used to sit
 * here was the fifth copy of one invitation, and it carried `mark-wash` — the
 * tone `main.css` reserves for „what became of the input". The invitation now
 * stands on the list, where the need arises.
 *
 * What remains, one reason per line:
 *   - „Quellen und Lizenzen" (`/quellen`, a page of its own since 16.11.2026; before, „… im Impressum") — the pointer, no longer the
 *     naming (03.10.2026). The two sources stood here by name on every page;
 *     they are named where their material actually shows (the draft page's
 *     credit lines, under each section), and what may be claimed per source
 *     stands once, on that page. The licence was never stated here: it
 *     differs per dataset, and a blanket claim would cover the
 *     Begutachtungsverfahren's data too. This link is still a licence
 *     condition, not a courtesy: on the pages without credit lines — the
 *     lists, which show facts, not documents — it is the CC-BY attribution
 *     for the RIS rows, which CC BY 4.0 § 3 a (2) expressly allows to be a
 *     link to the page carrying it;
 *   - „Kein amtliches Angebot" — the load-bearing line on a .at address about
 *     ministries;
 *   - „Über das Projekt" (29.11.2026) — the project page, whose header label
 *     gave way to „Daten" (`AppHeader`);
 *   - „Feedback und Änderungen" (01.12.2026; „Feedback zum Monitor" until
 *     22.12.2026), only where the feature is on —
 *     the way to write to the monitor that is there on every page: without
 *     script, on a page too short to scroll, and while the floating button
 *     is still hidden (it appears only once the reader has scrolled). A
 *     plain link to the page, not the dialog;
 *   - source code — AGPL § 13 requires offering users the source on network
 *     interaction: this link is the implementation, not an extra;
 *   - „Am Monitor mitwirken" with the address: the invitation to work with
 *     the project, on every page, because the people it is for arrive on a
 *     draft's page from a feed or a search and never see the start page
 *     (maintainer, 17.11.2026). It names no price and promises nothing.
 *     A heading, one sentence of asks and the address, no link to a longer
 *     text: rows under every page would stand beside the doors into lawmaking
 *     and be read as one of them. Until 11.12.2026 it was one line, „Am
 *     Monitor mitwirken: eine Funktion …", and that lead in bold before a
 *     colon is the grammar of a gap sentence (`GapNote`), so it read as one
 *     more note under the last section. It is also the contact line
 *     („Kontakt: …" stood in the colophon until 17.11.2026): the project's
 *     addressees should not have to go to the Impressum first. „Am Monitor",
 *     not a bare „Mitmachen": on this site that word means taking part in
 *     lawmaking. No header label for it: a sixth does not fit at 320 px
 *     (`AppHeader`);
 *   - „Projekt unterstützen" — a pointer to /ueber, not a donate button:
 *     the ask, its channels and the no-deductibility caveat stand together
 *     there; the footer carries the pointer, not the pitch;
 *   - Impressum/Datenschutz — § 25 Abs 1 MedienG, „ständig leicht und
 *     unmittelbar auffindbar".
 *
 * No longer here: the word „Prototyp". It devalued the metadata, which are an
 * unaltered mirror of the official interface, while not warning about the
 * text comparison, where an error can actually arise. The caveat now stands
 * concretely in the Impressum, the real limits in the status section on
 * /ueber. Nor „Anliegen an das Parlament" (15. to 16.11.2026): it stood here
 * while the section had no header label; it has one since, and a colophon
 * repeats no navigation. For the same reason „Genauigkeit" and „Datenlage"
 * (in whose place „Vision" stands since 23.12.2026) left on 29.11.2026,
 * when the header's „Daten" came to lead to them (`/daten`). „Quellen und Lizenzen" stays: it is the CC BY attribution
 * above, a licence condition on every page, not a way to a page.
 */

import { isSiteFeedbackOn } from '#shared/utils/siteFeedback'
import { COOPERATION_DE } from '~/utils/contact'
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { SITE_FEEDBACK_PATH } from '~/utils/siteFeedback'

const contact = useContact()
const siteFeedback = isSiteFeedbackOn(useRuntimeConfig().public.siteFeedback)

/* In the order a reader looks for them: the project and the way to write
   to it, the sources it credits, the two pages the law asks for, then
   support and the code. */
const footerLinks: readonly { label: string; to?: string; href?: string }[] = [
  { label: PAGE_NAME_DE['/ueber'], to: '/ueber' },
  ...(siteFeedback ? [{ label: PAGE_NAME_DE[SITE_FEEDBACK_PATH], to: SITE_FEEDBACK_PATH }] : []),
  { label: PAGE_NAME_DE['/quellen'], to: '/quellen' },
  { label: PAGE_NAME_DE['/impressum'], to: '/impressum' },
  { label: PAGE_NAME_DE['/datenschutz'], to: '/datenschutz' },
  { label: 'Projekt unterstützen', to: '/ueber#support' },
  { label: 'Quellcode auf GitHub', href: 'https://github.com/viewyourstate-org/begutachtungs-monitor' },
]
</script>

<template>
  <!-- The header's surface and hairline (maintainer, 11.12.2026), so the
       footer stands apart from the content without being the heaviest
       block on it. Not its yellow marker rule: that stands in the header
       only (maintainer, 11.12.2026). A dark band, as most civic sites have, was
       mocked and turned down for that reason: under a light header the
       colophon outweighed the page. For the same reason the heading stands
       one step above the body text and below the titles of the start
       page's cards: at their size it read as one more door. Two columns from `sm`: the invitation
       on the left, the links on the right, then the one statement under a
       hairline. -->
  <footer class="border-t border-hairline bg-surface">
    <div class="page-frame pt-8 pb-8 sm:pt-10">
      <div class="flex flex-wrap items-start justify-between gap-x-16 gap-y-8">
        <div class="max-w-[30rem] flex-[1_1_22rem]">
          <h2 class="text-lg leading-snug font-semibold text-ink">{{ COOPERATION_DE.heading }}</h2>
          <p class="mt-2 leading-relaxed text-ink-secondary">{{ COOPERATION_DE.line }}</p>
          <p class="mt-4 font-medium">
            <a :href="contact.mailtoWith(COOPERATION_DE.subject)" class="link-inline whitespace-nowrap">{{ contact.email }}</a>
          </p>
        </div>
        <!-- One list, so a screen reader hears it as one; its links are set
             apart by a gap, not a dot: the underline already marks where a
             link ends (`docs/decisions/ui.md`, „A middle dot separates
             plain facts"). Each link is as tall as its target, as layout,
             not `tap-target`: that utility cancels its height with negative
             margins, so the lower row's targets would cover the upper's.
             On a phone the links run in a wrapping row, as they did before
             11.12.2026: two columns there wrap the labels at 320 px and
             part „Quellcode auf GitHub" from its arrow. From `sm` two
             columns, each as wide as its longest label. -->
        <nav aria-label="Fußzeile" class="-my-2">
          <ul class="flex flex-wrap gap-x-5 text-sm leading-snug text-ink-muted sm:grid sm:grid-cols-[repeat(2,max-content)] sm:gap-x-10">
            <li v-for="link in footerLinks" :key="link.label">
              <ExternalLink v-if="link.href" :href="link.href" class="inline-flex min-h-target items-center link-muted">{{ link.label }}</ExternalLink>
              <NuxtLink v-else :to="link.to!" class="inline-flex min-h-target items-center link-muted">{{ link.label }}</NuxtLink>
            </li>
          </ul>
        </nav>
      </div>
      <p class="mt-10 border-t border-hairline pt-5 text-sm text-ink-muted">Kein amtliches Angebot.</p>
    </div>
  </footer>
</template>
