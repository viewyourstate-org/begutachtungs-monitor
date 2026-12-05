<script setup lang="ts">
import type { DoorAction } from '~/utils/pageDoors'

/**
 * The buttons of a door (`PageDoor.actions`), all solid: Parliament's two
 * forms (`StatementFormDoors`), a link (`DoorButton`), or an address to
 * copy (`CopyButton`, a Land's office that takes Stellungnahmen by mail).
 * Every action is of one weight, so none steps back (15.11.2026).
 * No wrapper: the buttons join the row of the card they stand in.
 */
defineProps<{ actions: DoorAction[] }>()
</script>

<template>
  <template v-for="(action, i) in actions" :key="i">
    <StatementFormDoors v-if="action.kind === 'forms'" :item-url="action.itemUrl" />
    <DoorButton v-else-if="action.kind === 'link'" :href="action.href">{{ action.label }}</DoorButton>
    <CopyButton v-else :text="action.text" :what="action.what">{{ action.label }}</CopyButton>
  </template>
</template>
