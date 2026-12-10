<script setup lang="ts">
/**
 * The EU's Anliegen (10.12.2026): the half „Anliegen" of the EU's switch
 * „Entwürfe | Anliegen" (`LevelSwitch`), beside `/eu`. Anliegen come from
 * the people, not from the Commission, so the European Citizens'
 * Initiatives left the EU's page of drafts for a page of their own, as the
 * Bund's Anliegen stand on `/bund/anliegen`.
 *
 * The list is `EuEciList` as it stood on `/eu-recht`: its own fetch, its
 * own states, its credit line, and a link's `?q=` seeding its search
 * (`useArrivalQuery`). Its section keeps the id `eu-buergerinitiativen`:
 * an old deep link still lands on the list, and the heading's anchor
 * stays.
 *
 * The other EU Anliegen, the petition to the European Parliament, is not
 * read — the portal offers no interface and refuses programs — so the page
 * says so under the list, in the words of `/datenlage` (`EP_PETITION_DE`),
 * with the way to the portal.
 */
import { EP_PETITION_DE } from '#shared/utils/datenlageAnliegen'
import { EU_ANLIEGEN_PATH, LEVEL_PAGE_NAME_DE } from '#shared/utils/levelPaths'
import { EP_PETITIONEN } from '#shared/utils/quellenAdressen'
import { EU_ANLIEGEN_PAGE_DE as DE } from '~/utils/euEciList'

const TITLE = LEVEL_PAGE_NAME_DE[EU_ANLIEGEN_PATH]

usePageSeo({ title: TITLE, description: DE.lede })
</script>

<template>
  <div class="mx-auto w-full max-w-4xl">
    <!-- Entwürfe | Anliegen (`LevelSwitch`): this page is the EU's Anliegen.
         Placed as on `/bund`, before the header, so neither half moves. -->
    <LevelSwitch level="eu" current="anliegen" class="mb-6" />
    <header>
      <h1 class="page-title">{{ TITLE }}</h1>
      <p class="mt-2 text-ink-secondary">{{ DE.definition }} {{ DE.lede }}</p>
    </header>

    <EuEciList />

    <!-- The petition to the European Parliament: not followed, said with
         the way to its portal (`EP_PETITION_DE`, one wording with
         `/datenlage`). -->
    <GapNote kind="outOfScope" class="mt-10 text-ink-secondary">
      {{ EP_PETITION_DE.object }} {{ EP_PETITION_DE.linked }}:
      <ExternalLink :href="EP_PETITIONEN.href" class="link-inline">{{ EP_PETITIONEN.label }}</ExternalLink>. {{ EP_PETITION_DE.reason }}
    </GapNote>
  </div>
</template>
