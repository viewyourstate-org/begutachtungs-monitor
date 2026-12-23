<script setup lang="ts">
/* „Feedback zum Monitor": the dialog's state, shared by the button, the
   dialog and „Fehler melden" in the pages' credit lines
   (`useSiteFeedback`). Here, because the layout stays mounted across
   client-side navigation, and a text typed so far survives it. The
   missing-page variant of `error.vue` renders this layout too. */
provideSiteFeedback()
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:border focus:border-hairline focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-ink"
    >
      Zum Inhalt springen
    </a>
    <AppHeader />
    <WorkshopBanner />
    <!-- The layout owns page padding; pages only set their own max width. -->
    <main id="main" class="page-frame flex-1 py-8 sm:py-12">
      <slot />
    </main>
    <!-- The page's last strip is the footer's white, the room the
         feedback button keeps below it included (12.12.2026): on the
         page's ground that room read as a gap under the footer. -->
    <div class="bg-surface">
      <AppFooter />
      <!-- „Feedback zum Monitor" (30.11.2026): after the footer, so on a
           short screen, where it stops floating, it stands at the page's
           end. Both render nothing while the feature is off. -->
      <SiteFeedbackButton />
    </div>
    <SiteFeedbackDialog />
  </div>
</template>
