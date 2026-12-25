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
 * THE PROPOSAL FOLLOWS THE LIST (maintainer, 24.12.2026): it is the list's
 * yardstick. For a day it came last, as the part for who builds it, with a
 * list between that pointed far down to it.
 *
 * THE WORRIES STAND AFTER „WAS KANN ICH TUN?" (maintainer, 25.12.2026): who
 * has none should not have to pass ten of them to learn what one can do, and
 * who has some looks for them.
 */
import { PAGE_NAME_DE } from '#shared/utils/pageNames'
import { VISION_CHANGES_PATH } from '#shared/utils/visionAddress'
import { VISION_BROCKEN_DE } from '~/utils/visionBrocken'
import { VISION_VORSCHLAG_DE } from '~/utils/visionDatenstruktur'
import { VISION_LISTE_DE } from '~/utils/visionHaekchen'
import { VISION_GESPRAECH_ID } from '~/utils/visionMelden'
import { VISION_TEILE_DE } from '~/utils/visionTexte'
import { VISION_BEGONNEN_DE, VISION_EINWAENDE_DE } from '~/utils/visionZiel'

const DE = VISION_TEILE_DE.aendern
const LISTE = VISION_LISTE_DE.lead
const VORSCHLAG = VISION_VORSCHLAG_DE
const route = useRoute()
/** With the query: a bare hash would drop it, and with it whose list is chosen. */
const zumVorschlag = computed(() => ({ query: route.query, hash: '#vorschlag' }))
const zumGespraech = computed(() => ({ query: route.query, hash: `#${VISION_GESPRAECH_ID}` }))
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
      <p>{{ VISION_LISTE_DE.promptLead }}</p>
      <VisionListe />
    </ProseSection>

    <ProseSection id="vorschlag" :heading="VORSCHLAG.heading">
      <p>{{ VORSCHLAG.recherche.lead }}</p>
      <ul>
        <li v-for="r in VORSCHLAG.recherche.liste" :key="r.wo"><strong class="font-semibold text-ink">{{ r.wo }}:</strong> {{ r.text }} <ExternalLink :href="r.link.href" class="link-inline">{{ r.link.label }}</ExternalLink></li>
      </ul>
      <p>{{ VORSCHLAG.lead.before }}<NuxtLink :to="zumGespraech" class="link-inline">{{ VORSCHLAG.lead.link }}</NuxtLink>{{ VORSCHLAG.lead.after }}</p>
      <VisionVorschlag />
    </ProseSection>

    <ProseSection id="begonnen" :heading="VISION_BEGONNEN_DE.heading">
      <p>{{ VISION_BEGONNEN_DE.lead }}</p>
      <VisionBegonnen />
    </ProseSection>

    <template #danach>
      <ProseSection id="einwaende" :heading="VISION_EINWAENDE_DE.heading">
        <p>{{ VISION_EINWAENDE_DE.lead }}</p>
        <VisionEinwaende />
      </ProseSection>
    </template>
  </VisionRahmen>
</template>
