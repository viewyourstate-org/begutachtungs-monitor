<script setup lang="ts">
/**
 * The vision's third part, „Wer was ändern kann" (24.12.2026): what brings
 * the most, what each of the ten has done and what is missing, as a
 * checklist, our proposal for the common data structure under the standards
 * it uses, what has been decided already, and the worries with their answers.
 * The page to send to a Ministerium, a Land or a Landtag
 * (`?quelle=tirol#liste`): it says what they could do without the two parts
 * before it. The checklist took the place of thirteen changes at the example
 * of one Land on 24.12.2026 (`docs/decisions/vision.md`).
 *
 * THE PROPOSAL FOLLOWS THE LIST AND THE WORRIES CLOSE THE PAGE (maintainer,
 * 24.12.2026): the proposal is the list's yardstick, and a section of answers
 * reads as an end. For a day the proposal came last, as the part for who
 * builds it, with a list between that pointed far down to it.
 *
 * UNDER THE PROPOSAL, AN OFFER TO TALK ABOUT IT (maintainer, 24.12.2026): the
 * structure takes an agreement of ten, and a page alone brings nobody
 * together.
 */
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_CHANGES_PATH } from '#shared/utils/visionAddress'
import { VISION_BROCKEN_DE } from '~/utils/visionBrocken'
import { VISION_VORSCHLAG_DE } from '~/utils/visionDatenstruktur'
import { VISION_LISTE_DE } from '~/utils/visionHaekchen'
import { VISION_WAS_TUN_ID } from '~/utils/visionMelden'
import { VISION_TEILE_DE } from '~/utils/visionTexte'
import { VISION_BEGONNEN_DE, VISION_EINWAENDE_DE } from '~/utils/visionZiel'

const DE = VISION_TEILE_DE.aendern
const LISTE = VISION_LISTE_DE.lead
const GESPRAECH = VISION_VORSCHLAG_DE.gespraech
const route = useRoute()
/** With the query: a bare hash would drop it, and with it whose list is chosen. */
const zumVorschlag = computed(() => ({ query: route.query, hash: '#vorschlag' }))
const zumSchreiben = computed(() => ({ query: route.query, hash: `#${VISION_WAS_TUN_ID}` }))
usePageSeo({ title: PAGE_NAME_DE[VISION_CHANGES_PATH], description: DE.description })
</script>

<template>
  <VisionRahmen teil="aendern" :lead="DE.lead">
    <ProseSection id="prioritaet" :heading="VISION_BROCKEN_DE.heading">
      <p v-for="absatz in VISION_BROCKEN_DE.lead" :key="absatz">{{ absatz }}</p>
      <VisionBrocken />
    </ProseSection>

    <ProseSection id="liste" :heading="VISION_LISTE_DE.heading">
      <p>{{ LISTE.before }}<NuxtLink :to="zumVorschlag" class="link-inline">{{ LISTE.link }}</NuxtLink>{{ LISTE.after }}</p>
      <VisionListe />
    </ProseSection>

    <ProseSection id="vorschlag" :heading="VISION_VORSCHLAG_DE.heading">
      <p>{{ VISION_VORSCHLAG_DE.lead }}</p>
      <VisionVorschlag />
      <PageSubsection id="gespraech" :heading="GESPRAECH.heading" class="mt-10">
        <p class="-mt-2 leading-relaxed text-ink-secondary">{{ GESPRAECH.text.before }}<NuxtLink :to="zumSchreiben" class="link-inline">{{ GESPRAECH.text.link }}</NuxtLink>{{ GESPRAECH.text.after }}</p>
      </PageSubsection>
    </ProseSection>

    <ProseSection id="begonnen" :heading="VISION_BEGONNEN_DE.heading">
      <p>{{ VISION_BEGONNEN_DE.lead }}</p>
      <VisionBegonnen />
    </ProseSection>

    <ProseSection id="einwaende" :heading="VISION_EINWAENDE_DE.heading">
      <p>{{ VISION_EINWAENDE_DE.lead }}</p>
      <VisionEinwaende />
    </ProseSection>
  </VisionRahmen>
</template>
