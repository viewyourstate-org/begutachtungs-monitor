<script setup lang="ts">
import type { LandAntrag, LandAntragDetail, LandCode } from '#shared/types'
import type { Fact } from '~/components/ui/FactList.vue'
import type { Station } from '~/utils/spine'
import { landBackDe } from '#shared/utils/levelPaths'
import { LAND_NAME, landLawPath, landShortTitle } from '#shared/utils/laender'
import { LAND_ANTRAG_DE, landAntragStateDe, lgblCitationDe } from '#shared/utils/landAntraege'
import { draftStationLabel } from '#shared/utils/draftStations'
import { deputiesBylineDe } from '#shared/utils/clubs'
import { citeLineDe } from '#shared/utils/citations'
import { formatDateDe } from '#shared/utils/format'
import { LAND_ANTRAG_JOINS_UNREAD_DE, LAND_ANTRAG_NO_KLUB_DE } from '~/utils/landAntraege'
import { risSource } from '#shared/utils/provenance'
import { begutachtungStation } from '~/utils/spine'

/**
 * A Landtag's Initiativantrag that carries a draft law (19.12.2026), behind
 * `/entwuerfe/<land>/antrag/<id>`: the smallest page in the skeleton of
 * every detail page (`DetailPage`, skill `detail-pages`; `docs/decisions/ui.md`,
 * „A Landtag motion's page"). Every motion in a list has a page, as every law
 * has (`docs/decisions/lists.md`, „Every law gets a page; no row links out").
 *
 * The Bund's Antrag page and a Land's draft page in the same places
 * (20.12.2026, maintainer: "align it to the regular drafts"). Header:
 * „Initiativantrag 22-2004 · Landtag Steiermark", the short name as the
 * heading where the title ends with one and the whole title under it (a
 * Land's draft), and who brought it in on a line of its own by the Klubs
 * the register names, never a deputy (`deputiesBylineDe`, the Bund
 * Antrag's wording; `docs/decisions/legal.md`). The state card with the
 * whole path, as on the Bund's motion: Begutachtung and Regierungsvorlage
 * pale, the Landtag, the Landesgesetzblatt. One chapter, „Im Landtag": the
 * facts frame in the order of a Land draft's „Im Landtag" and the
 * register's own page. No text of the motion: decision 3A shows title,
 * number, dates, state and Klubs, and reads the text only to measure it.
 *
 * A motion that became a law has its story on the law's page, or on its
 * draft's: the page moves there (301), as a Land's law with a draft does.
 */
const props = defineProps<{
  land: LandCode
  antragId: string
}>()

const back = computed(() => landBackDe(props.land))
const landName = computed(() => LAND_NAME[props.land])

const { data, error, refresh, status } = await useFetch<LandAntragDetail>(() => `/api/laender/${props.land}/antrag/${props.antragId}`, { lazy: true })

const notFound = () => createError({ statusCode: 404, statusMessage: 'Antrag nicht gefunden', fatal: true })
if (error.value?.statusCode === 404) throw notFound()
watch(error, (e) => {
  if (e?.statusCode === 404) showError(notFound())
})

/* Became a law: the law's page, or its draft's, stands for it (301). */
if (data.value?.movedTo) await navigateTo(data.value.movedTo, { redirectCode: 301, replace: true })
watch(() => data.value?.movedTo, (path) => {
  if (path) navigateTo(path, { replace: true })
})

const antrag = computed(() => data.value?.antrag ?? null)
const state = computed(() => (antrag.value ? landAntragStateDe(antrag.value, data.value?.join) : null))
/* The Landesgesetzblatt: the law RIS holds, which has a page (the join's), else
   the number the register names, as text — RIS may not list it yet, and its
   page would answer 404 (review, 19.12.2026). */
const joinedLaw = computed(() => data.value?.join?.law ?? null)
const lgbl = computed(() => joinedLaw.value ?? antrag.value?.lgbl ?? null)
const credits = computed(() => (joinedLaw.value ? [risSource('Landesgesetzblatt')] : []))
/* The tie is the monitor's where RIS names the motion or its report; the register's where it names the Landesgesetzblatt itself. */
const tieBy = computed(() => data.value?.join?.by ?? null)
const ownTie = computed(() => tieBy.value === 'route' || tieBy.value === 'key')
/* The byline under the title, only where the register names a Klub: a
   motion without one may be a committee's, and „Abgeordnete" would then
   claim too much; the row „Klubs" says why none is named. */
const byline = computed(() => (antrag.value?.clubs?.length ? deputiesBylineDe(antrag.value.clubs) : null))
/* The short name as the heading where the title ends with one, as on a Land's draft (`landShortTitle`). */
const shortTitle = computed(() => (antrag.value ? landShortTitle(antrag.value.title) : null))
const identity = computed(() => (antrag.value ? `${LAND_ANTRAG_DE.one} ${antrag.value.number}` : LAND_ANTRAG_DE.one))

/* The rail: the whole path, as on the Bund's motion (20.12.2026; until
   then only the stations that happened). The Begutachtung pale: the
   monitor does not know whether a draft of the Land preceded the motion
   (one that did would have moved the page to the draft's). The
   Regierungsvorlage pale with its reason: the law came in as a motion.
   The Landtag with the motion's day, then the register's state on a line
   of its own; the Landesgesetzblatt once promulgated, still ahead while
   the motion is open or passed, never where the Landtag ended it. */
const ENDED: ReadonlySet<LandAntrag['state']> = new Set(['rejected', 'withdrawn', 'ended'])
const stations = computed<Station[]>(() => {
  const a = antrag.value
  if (!a || !state.value) return []
  const promulgated = a.state === 'promulgated'
  const ended = ENDED.has(a.state)
  const { label, detail } = state.value
  /* The state with its day where line 2 dates it („Ausschussbericht vom 12.11.2026"), the register's word where it is unknown. */
  const now = promulgated ? null : a.state === 'unknown' ? detail ?? label : detail && /^(?:am|vom) /.test(detail) ? `${label} ${detail}` : label
  const arrival = [LAND_ANTRAG_DE.one, a.date ? formatDateDe(a.date) : null].filter((f): f is string => !!f)
  return [
    begutachtungStation(['nicht feststellbar', 'ob ein Entwurf des Landes vorausging, ist hier nicht belegt'], 'unknown'),
    { id: 'rv', name: draftStationLabel('rv'), state: 'never', facts: ['keine', LAND_ANTRAG_DE.page], comparison: null, trail: 'not-walked' },
    { id: 'parlament', name: draftStationLabel('parlament', 'land'), state: promulgated || ended ? 'done' : 'current', facts: [], factLines: [arrival, ...(now ? [[now]] : [])], comparison: null },
    { id: 'bgbl', name: draftStationLabel('bgbl', 'land'), state: promulgated ? 'done' : ended ? 'never' : 'open', facts: promulgated && lgbl.value ? [lgblCitationDe(lgbl.value)] : [], comparison: null },
  ]
})

/* The facts frame: what the register says of the motion, each where it says it. */
const facts = computed<Fact[]>(() => {
  const a = antrag.value
  if (!a) return []
  const stand = a.stateLabel ? `${a.stateLabel}${a.stateDate ? `, ${formatDateDe(a.stateDate)}` : ''}` : (state.value?.label ?? '')
  /* The order of a Land draft's „Im Landtag" and the Bund's „Im Parlament": where it stands first (20.12.2026). */
  return [
    { key: 'stand', title: 'Stand', text: stand },
    { key: 'eingebracht', title: 'Eingebracht', text: a.date ? `am ${formatDateDe(a.date)}, ${a.period}` : a.period },
    // Where the register names no Klub (persons only, or „Mehrere Abgeordnete"), the row says why (maintainer, 19.12.2026).
    { key: 'klubs', title: 'Klubs', text: a.clubs?.length ? a.clubs.join(', ') : LAND_ANTRAG_NO_KLUB_DE },
    { key: 'ausschuss', title: 'Im Ausschuss', text: a.committee ?? 'Das Register nennt keinen Ausschuss.' },
    ...(lgbl.value
      ? [{ key: 'lgbl', title: draftStationLabel('bgbl', 'land') }]
      // RIS's index did not answer: whether the motion became a law is not known just now (`joinsUnread`).
      : data.value?.joinsUnread ? [{ key: 'lgbl', title: draftStationLabel('bgbl', 'land'), text: LAND_ANTRAG_JOINS_UNREAD_DE }] : []),
  ]
})

useSeoMeta({
  title: () => (antrag.value ? `${antrag.value.title} (${identity.value}, Landtag ${landName.value})` : LAND_ANTRAG_DE.page),
  description: () => (antrag.value ? `${LAND_ANTRAG_DE.one} ${antrag.value.number} im Landtag ${landName.value}: wer ihn eingebracht hat und wo er steht.` : undefined),
})
</script>

<template>
  <DetailPage
    :status="status"
    :error="error"
    :data="data"
    loading-label="Antrag wird geladen …"
    :back="back"
    @retry="refresh()"
  >
    <template #loading="{ label }">
      <DraftSkeleton :label="label" :back="back" />
    </template>
    <template #header="{ data: detail }">
      <DraftHeader :title="shortTitle ?? detail.antrag.title">
        <template #source>
          <span class="inline-flex flex-wrap items-center gap-x-4">
            <ExternalLink :href="detail.antrag.url" class="link-inline tap-target">{{ LAND_ANTRAG_DE.source }}</ExternalLink>
            <CiteButton
              :text="citeLineDe(`${identity} (Landtag ${landName})`, detail.antrag.title, detail.antrag.url)"
              subject="Der Antrag"
            />
          </span>
        </template>
        <template #identity>
          <span class="text-sm font-medium text-ink-muted">
            <span class="text-ink">{{ LAND_ANTRAG_DE.one }}</span> {{ antrag?.number }} · Landtag&nbsp;{{ landName }}
          </span>
        </template>
        <p v-if="shortTitle" class="mt-1 text-sm text-ink-secondary">
          {{ detail.antrag.title }}
        </p>
        <p v-if="byline" class="mt-2 text-sm text-ink-secondary">{{ byline }}</p>
      </DraftHeader>
    </template>
    <template #state>
      <ProcedureCard
        v-if="state"
        :status="state.label"
        :stations="stations"
        :anchors="{ parlament: '#landtag', ...(antrag?.state === 'promulgated' ? { bgbl: '#landtag' } : {}) }"
      />
    </template>
    <template #default="{ data: detail }">
      <DetailSection id="landtag" :heading="`Im ${draftStationLabel('parlament', 'land')}`">
        <div>
          <FactList :facts="facts">
            <template v-if="lgbl" #value-lgbl>
              <NuxtLink v-if="joinedLaw" :to="landLawPath(land, joinedLaw)" class="link-inline">{{ lgblCitationDe(joinedLaw) }}</NuxtLink>
              <template v-else>{{ lgblCitationDe(lgbl) }}</template>
            </template>
          </FactList>
          <SectionCredits :sources="credits" :marked="false" :own="ownTie ? 'Zuordnung' : undefined">
            <span>Quelle: Landtag {{ landName }}</span>
            <ExternalLink :href="detail.antrag.url" class="link-muted">Antrag im Register des Landtags</ExternalLink>
            <template #method>
              <MethodLandAntrag :by="tieBy" />
            </template>
          </SectionCredits>
        </div>
      </DetailSection>
    </template>
  </DetailPage>
</template>
