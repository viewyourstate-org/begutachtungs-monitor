<script setup lang="ts">
/**
 * „Vorhaben der EU" (10.12.2026), one step below the EU's own page
 * (`EU_PATH`), to which the back link leads. Where one can take part now
 * (step 3 of the EU cycle, 15.11.2026): the Commission's open feedback
 * windows on its portal, with their heading and the anchor `eu-fenster`
 * (`EuFensterList`, its own fetch and its own states). The header's lede
 * is one sentence and the link to the EU's ways (`LEDE`, `WEGE_LEAD`).
 *
 * The name is the list's own word for its rows, „Vorhaben". Until the
 * same day the page was „EU-Recht in Österreich" and held three lists
 * more: the directives to transpose, the acts drafts carry out and the
 * acts drafts only restate. They count drafts of the Bund and the Länder,
 * so they went back to a page of their own, `EU_COUNTRY_PATH`; the
 * European Citizens' Initiatives, which come from the people and not from
 * the Commission, stand on `/eu/anliegen`. The EU's page names all three.
 */
import { EU_VORHABEN_PATH, LEVEL_PAGE_NAME_DE, levelBackDe } from '#shared/utils/levelPaths'
import { EU_WEGE_LINK } from '~/utils/wege'

const TITLE = LEVEL_PAGE_NAME_DE[EU_VORHABEN_PATH]
const BACK = levelBackDe('eu')

/* The lede: one sentence on what the page holds, and the way to the EU's
 * ways on a line of its own (16.11.2026). What the list shows, its own
 * lede says. */
const LEDE = 'Woran man sich bei Vorhaben der EU-Kommission gerade beteiligen kann.'
const WEGE_LEAD = 'So entsteht EU-Recht: '

usePageSeo({
  title: TITLE,
  description: 'Wozu die Europäische Kommission gerade Rückmeldungen entgegennimmt.',
})
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <!-- Back to the level's page (10.12.2026), which names the EU's other pages. -->
    <BackLink :to="BACK.to" :label="BACK.label" />
    <!-- A list page, so the list's frame (`/bund/entwuerfe`): its width, and
         the title with its lede in a header. -->
    <header>
      <h1 class="page-title">
        {{ TITLE }}
      </h1>
      <p class="mt-2 text-ink-secondary">
        {{ LEDE }}
      </p>
      <p class="mt-2 text-ink-secondary">
        {{ WEGE_LEAD }}<!-- The EU's ways (16.11.2026): the EU's group of `/wege` since 10.12.2026.
        --><NuxtLink :to="EU_WEGE_LINK.href" class="link-inline">{{ EU_WEGE_LINK.label }}</NuxtLink>
      </p>
    </header>

    <EuFensterList />
  </div>
</template>
