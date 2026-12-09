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
 *   - „Feedback zum Monitor" (01.12.2026), only where the feature is on —
 *     the way to write to the monitor that is there on every page: without
 *     script, on a page too short to scroll, and while the floating button
 *     is still hidden (it appears only once the reader has scrolled). A
 *     plain link to the page, not the dialog;
 *   - source code — AGPL § 13 requires offering users the source on network
 *     interaction: this link is the implementation, not an extra;
 *   - „Am Monitor mitwirken" with the address, the first line and the one
 *     line here in the text's size (maintainer, 17.11.2026): the invitation
 *     to work with the project, on every page, because the people it is for
 *     arrive on a draft's page from a feed or a search and never see the
 *     start page. One sentence and the address, no link to a longer text
 *     and no section: a block of rows under every page would stand beside
 *     the doors into lawmaking and be read as one of them. It is also the
 *     contact line („Kontakt: …" stood in the colophon until then): the
 *     project's addressees should not have to go to the Impressum first.
 *     „Am Monitor", not a bare „Mitmachen": on this site that word means
 *     taking part in lawmaking. No header label for it: a sixth does not
 *     fit at 320 px (`AppHeader`);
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
 * repeats no navigation. For the same reason „Datenlage" and „Genauigkeit"
 * left on 29.11.2026, when the header's „Daten" came to lead to them
 * (`/daten`). „Quellen und Lizenzen" stays: it is the CC BY attribution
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
  <footer class="border-t border-hairline">
    <div class="page-frame py-8">
      <p class="mb-5 leading-relaxed text-ink-secondary">
        <strong class="font-semibold text-ink">{{ COOPERATION_DE.heading }}:</strong>
        {{ COOPERATION_DE.line }}
        <!-- Always on a line of its own (maintainer, 17.11.2026): at the
             end of the sentence it broke wherever the width put it, once
             at its own hyphen. `block` on a wrapper, so the link is as wide
             as the address and not the line. -->
        <span class="block">
          <a :href="contact.mailtoWith(COOPERATION_DE.subject)" class="link-inline whitespace-nowrap">{{ contact.email }}</a>
        </span>
      </p>
      <!-- Two lines since 29.11.2026 (maintainer): one row of links in one
           grammar, and the one statement apart. Until then three rows took
           three separators (a full stop, middle dots, a gap). The row is
           one list, so a screen reader hears it as one, and its links are
           set apart by a gap, not a dot: the underline already marks where
           a link ends (`docs/decisions/ui.md`, „A middle dot separates
           plain facts"). Every link keeps the target size the Impressum's
           had, but as layout, not as `tap-target`: that utility cancels
           its height with negative margins, so once the row wraps, a
           lower line's targets cover the lower half of the line above
           and take its clicks. Here each line is as tall as its targets,
           and one `-my-2` on the block keeps the footer's outer rhythm.
           The statement takes a line of the same height, so it stands at
           the distance the link lines keep from each other. -->
      <div class="-my-2 flex flex-col text-sm leading-relaxed text-ink-muted">
        <nav aria-label="Fußzeile">
          <ul class="flex flex-wrap items-center gap-x-5">
            <li v-for="link in footerLinks" :key="link.label">
              <ExternalLink v-if="link.href" :href="link.href" class="inline-flex min-h-target items-center link-muted">{{ link.label }}</ExternalLink>
              <NuxtLink v-else :to="link.to!" class="inline-flex min-h-target items-center link-muted">{{ link.label }}</NuxtLink>
            </li>
          </ul>
        </nav>
        <p class="flex min-h-target items-center">Kein amtliches Angebot.</p>
      </div>
    </div>
  </footer>
</template>
