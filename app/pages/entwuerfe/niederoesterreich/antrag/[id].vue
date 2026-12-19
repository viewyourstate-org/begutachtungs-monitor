<script setup lang="ts">
/**
 * A Landtag motion of the Land (`LandAntragPage`, 19.12.2026):
 * `/entwuerfe/niederoesterreich/antrag/<id>`. One file per Land, as the drafts' and the laws' pages.
 */
definePageMeta({
  validate: (route) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(route.params.id ?? '')) && String(route.params.id).length <= 80,
})
const route = useRoute()
</script>

<template>
  <LandAntragPage land="noe" :antrag-id="String(route.params.id)" />
</template>
