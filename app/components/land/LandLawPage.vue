<script setup lang="ts">
import { landBackDe } from '#shared/utils/levelPaths'
import { wegHref } from '~/utils/wege'
import type { BgblLawsResponse, LandCode, LandLawDetail } from '#shared/types'
import type { Fact } from '~/components/ui/FactList.vue'
import type { ComparisonId, StationId } from '~/utils/spine'
import { allRoutesLink, landFirstTextToLgbl, landLawStations } from '~/utils/spine'
import { LAND_NAME, landLawName, landLawPath } from '#shared/utils/laender'
import { citeLineDe } from '#shared/utils/citations'
import { risSource } from '#shared/utils/provenance'
import { fassungSources } from '~/utils/geltendeFassung'
import { LAND_LAW_TEXT_UNREAD_DE, landFassungFacts, landLawPartsUnreadDe, landLawTerm, landLawUnitName } from '~/utils/landLaw'
import { landSecondLawDe } from '~/utils/landDraftFacts'
import { landStationAnchors, landStationView } from '~/utils/landStationView'

/**
 * A Landesgesetz without a draft in the Land's register (10.11.2026), behind `/laender/<land>/gesetze/<year>/<nr>`
 * — from RIS alone, for every Land.
 *
 * The Land draft page's frame and the Bund's page of a law without a
 * Begutachtung in one: header, the procedure
 * card (its first station the Begutachtung, pale where none is known),
 * „Das Gesetz", then the sections of a Land draft's page after its
 * Begutachtung (`LandStationSections`, 06.12.2026): „Die Regierungsvorlage"
 * where the law came as one, „Im Landtag", „Im Landesgesetzblatt". What RIS does not
 * hold for this Land or year, the section says in one neutral sentence —
 * never a gap left blank that would read as „none".
 *
 * A law that a draft of the register joins to has its story on the draft's
 * page: the page moves there (301), as a Vorlage with a Ministerialentwurf
 * does on the Bund's side.
 */
const props = defineProps<{
  land: LandCode
  year: string
  nr: string
}>()

/* The way back leads to the Land's own list. */
const back = computed(() => landBackDe(props.land))

const url = computed(() => `/api/laender/${props.land}/lgbl/${props.year}/${props.nr}`)
const { data, error, refresh, status } = await useFetch<LandLawDetail>(url, { lazy: true })

const notFound = () => createError({ statusCode: 404, statusMessage: 'Gesetz nicht gefunden', fatal: true })
if (error.value?.statusCode === 404) throw notFound()
watch(error, (e) => {
  if (e?.statusCode === 404) showError(notFound())
})

if (data.value?.draftPath) await navigateTo(data.value.draftPath, { redirectCode: 301, replace: true })
watch(() => data.value?.draftPath, (path) => {
  if (path) navigateTo(path, { replace: true })
})

/* The Landtag documents of a Salzburg law may still be being read
   (`pending`): ask again, a bounded number of times, as the list does. */
const RETRY_MS = 20_000
const RETRIES = 3
let retries = 0
let timer: ReturnType<typeof setTimeout> | undefined
watch(data, (d) => {
  clearTimeout(timer)
  const b = d?.law.begutachtung
  if (!import.meta.client || b?.kind !== 'silent' || b.reason !== 'pending' || retries >= RETRIES) return
  retries++
  timer = setTimeout(() => void refresh(), RETRY_MS)
}, { immediate: true })
onUnmounted(() => clearTimeout(timer))

const landName = computed(() => LAND_NAME[props.land])
const law = computed(() => data.value?.law ?? null)
const heading = computed(() => (law.value ? landLawName(law.value) : 'Landesgesetz'))
const secondOf = computed(() => data.value?.secondOf ?? null)
const secondSentence = computed(() => (secondOf.value ? landSecondLawDe(secondOf.value) : null))
/* None for a draft's second law: it has its draft. */
const lawTerm = computed(() => (law.value && !secondOf.value ? landLawTerm(law.value) : null))
const citeAs = computed(() => (law.value ? `${law.value.nr} (${landName.value})` : ''))
/* The law's address in the comparison API (`LandLawDiffSection`): its page's own. */
const lawNumber = computed(() => `lgbl/${props.year}/${props.nr}`)

const stations = computed(() => (data.value ? landLawStations(data.value.law, data.value.procedure, data.value.comparisons, data.value.secondOf) : []))
const changesLaw = computed(() => (data.value?.comparisons ?? []).some(([a, b]) => a === 'vorher' && b === 'nachher'))
/* The sections after the Begutachtung, as on a Land draft's page
   (`LandStationSections`, 06.12.2026): „Die Regierungsvorlage" where the law
   came as one, „Im Landtag", „Im Landesgesetzblatt" — and the rail links
   into exactly those. The Kundmachung is the law itself; the record is the
   committee's report where it was read (Salzburg), else RIS's fields, which
   the frame says whole and which are not folded as the Landtag's record. */
const stationView = computed(() => {
  const d = data.value
  return landStationView({
    procedure: d?.procedure ?? null,
    stage: d ? { station: 'bgbl', label: 'Kundgemacht', detail: d.law.nr, date: d.law.date, url: d.law.url } : null,
    page: 'law',
    recordFrom: d?.procedureFrom === 'bericht' ? 'landtag' : 'ris',
  })
})
const anchors = computed<Partial<Record<StationId, string>>>(() => landStationAnchors(stationView.value))
/* The first text against the Kundmachung, the Vorlage's or the Antrag's, stands under „Im Landtag". */
const comparisonAnchors = computed<Partial<Record<ComparisonId, string>>>(() =>
  (landFirstTextToLgbl(data.value?.comparisons ?? []) ? { parlament: '#textvergleich-landtag' } : {}))

/* The laws it changed, at their geltende Fassung — lazy, client-side, as on
   the Bund's page (`BgblStationSection`). */
const { data: fassung, error: fassungError } = useFetch<BgblLawsResponse>(() => `${url.value}/geltende-fassung`, { lazy: true, server: false })
const fassungRows = computed<Fact[]>(() => landFassungFacts(fassung.value, law.value?.date ?? null))
const fassungCredits = computed(() => fassungSources(fassung.value))

useSeoMeta({
  title: () => (law.value ? `${heading.value} (${law.value.nr})` : 'Landesgesetz'),
  description: () => (law.value ? `${law.value.typ} des Landes ${landName.value}, ${law.value.nr}: Verlauf im Landtag und Text, wie kundgemacht.` : undefined),
  ogTitle: () => law.value?.title ?? 'Landesgesetz',
})
</script>

<template>
  <DetailPage
    :status="status"
    :error="error"
    :data="data"
    loading-label="Gesetz wird geladen …"
    :back="back"
    @retry="refresh()"
  >
    <template #loading="{ label }">
      <DraftSkeleton :label="label" :back="back" />
    </template>
    <template #header="{ data: detail }">
      <DraftHeader :title="heading">
        <template #source>
          <span class="inline-flex flex-wrap items-center gap-x-4">
            <ExternalLink v-if="detail.law.url" :href="detail.law.url" class="link-inline tap-target">Im RIS ansehen</ExternalLink>
            <CiteButton
              :text="citeLineDe(citeAs, detail.law.title, detail.law.url ?? landLawPath(land, detail.law))"
              subject="Das Gesetz"
            />
          </span>
        </template>
        <template #identity>
          <span class="text-sm font-medium text-ink-muted">
            <span class="text-ink">{{ detail.law.typ }}</span> · Land {{ landName }}
          </span>
        </template>
        <p v-if="detail.law.title !== heading" class="mt-1 text-sm text-ink-secondary">
          {{ detail.law.title }}
        </p>
      </DraftHeader>
    </template>
    <template #state>
      <!-- What is known about a Begutachtung before the law stands once,
           as the card's first station (`landLawBegutachtungFacts`): pale
           where none took place or none can be told. -->
      <ProcedureCard
        status="Gesetz geworden"
        :stations="stations"
        :anchors="anchors"
        :comparison-anchors="comparisonAnchors"
        :link="allRoutesLink(wegHref(secondOf ? 'landesgesetz' : 'landesgesetz-ohne-entwurf'))"
      >
        <!-- The word the list files the law under, opening in place
             (`landLawTerm`); none for a law before the register's reach. -->
        <template v-if="lawTerm || secondOf" #footer>
          <div class="mt-3 flex flex-wrap items-center text-sm text-ink-secondary">
            <TermNote v-if="lawTerm" :term="lawTerm" />
            <!-- A draft's second law (`secondOf`): the draft's page follows the first, so this page stays and leads there.
                 On a phone without the title, which the rail above names and links (maintainer, 26.12.2026). -->
            <p v-if="secondOf && secondSentence">{{ secondSentence.before }}<span class="max-sm:hidden">{{ ' ' }}<NuxtLink :to="secondOf.path" class="link-inline">„{{ secondOf.title }}“</NuxtLink></span>{{ secondSentence.after }}</p>
          </div>
        </template>
      </ProcedureCard>
    </template>
    <template #default="{ data: detail }">
      <DetailSection id="gesetz" heading="Das Gesetz">
        <!-- What it changes: the Artikel of a package name each law;
             a law without Artikel names its law in the title — no
             reader of ours derives more, and the page says so. -->
        <!-- What it changed, created or repealed, each law at its
             geltende Fassung — as RIS's consolidation itself ties them
             to this Landesgesetzblatt (`landKonsLaws.ts`), never a name
             read off a title. Lazy, as on the Bund's page. -->
        <PageSubsection heading="Was das Gesetz ändert">
          <div v-if="fassung">
            <FactList :facts="fassungRows">
              <template v-if="fassung.laws.length" #value-fassung>
                <GeltendeFassungList :laws="fassung.laws" noun="Gesetze" />
              </template>
            </FactList>
            <SectionCredits v-if="fassungCredits.length" :sources="fassungCredits" :marked="false">
              <span v-if="fassung.laws.length">Verlinkt in der heute geltenden Fassung</span>
            </SectionCredits>
          </div>
          <GapNote v-else-if="fassungError" kind="unavailable" text="welche Gesetze es ändert. Das Rechtsinformationssystem hat nicht geantwortet." class="text-sm text-ink-secondary" />
          <div v-else class="h-12 animate-pulse rounded-xl bg-hairline motion-reduce:animate-none" aria-hidden="true" />
        </PageSubsection>
        <!-- What the law changed, § by §: the wording before it against
             the wording it brought, both from RIS, where the
             Landesgesetzblatt's instructions name the § — the white
             card every other comparison of the site is. The
             instructions themselves stay in the fold below. -->
        <LandLawDiffSection v-if="changesLaw" :land="land" :number="lawNumber" from="vorher" to="nachher" />
        <FoldSection v-if="detail.text?.length" :heading="`Gesetzestext, wie kundgemacht (${detail.text.reduce((n, g) => n + g.units.length, 0)})`">
          <div class="space-y-6 pb-2 text-sm">
            <GapNote v-if="detail.unreadText.length" kind="unreadable" class="text-ink-secondary">
              {{ landLawPartsUnreadDe(detail.unreadText) }}
              <ExternalLink v-if="detail.law.url" :href="detail.law.url" class="link-inline">Im RIS ansehen</ExternalLink>
            </GapNote>
            <div v-for="(g, i) in detail.text" :key="i">
              <h4 v-if="g.article" class="font-semibold text-ink">{{ g.article }}</h4>
              <!-- Its name a heading, not a list's term: an Artikel's plain text has none. -->
              <div v-for="(u, j) in g.units" :key="j" :class="j ? 'mt-3' : 'mt-2'">
                <component :is="g.article ? 'h5' : 'h4'" v-if="landLawUnitName(u)" class="font-medium text-pretty text-ink">{{ landLawUnitName(u) }}</component>
                <p class="mt-0.5 whitespace-pre-line text-ink-secondary">{{ u.text }}</p>
              </div>
            </div>
          </div>
        </FoldSection>
        <GapNote v-else-if="detail.text" kind="unreadable" class="text-sm text-ink-secondary">
          {{ LAND_LAW_TEXT_UNREAD_DE }}
          <ExternalLink v-if="detail.law.url" :href="detail.law.url" class="link-inline">Im RIS ansehen</ExternalLink>
        </GapNote>
        <GapNote v-else kind="unavailable" text="der Text dieses Gesetzes; er steht im Rechtsinformationssystem unter dem Link oben." class="text-sm text-ink-secondary" />
        <SectionCredits v-if="detail.text?.length" :sources="[risSource('Gesetzestext')]" :marked="false" />
      </DetailSection>

      <!-- The stations after the Begutachtung, the sections a Land draft's
           page has (06.12.2026): the Vorlage, the Landtag, the Kundmachung. -->
      <LandStationSections
        :view="stationView"
        :landtag="detail.landtag"
        :land-name="landName"
        :land="land"
        :number="lawNumber"
        :comparisons="detail.comparisons"
        kind="gesetz"
        :cite-as="citeAs"
        :law="{ route: detail.law.route, materials: detail.materials, materialsText: detail.materialsText }"
      />
    </template>
  </DetailPage>
</template>
