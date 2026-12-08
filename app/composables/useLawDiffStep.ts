/**
 * Which step of the law text one `LawDiffSection` compares, and the three
 * requests that answer it: the comparison, the § names and the Ressort's
 * reasoning (04.10.2026, out of the section, which had grown to 950 lines).
 *
 * The pair can stand in the URL (`?von=…&bis=…`), so a comparison can be
 * linked to. The instances of a draft page share the one `?von=…&bis=…`:
 * the instance whose scope holds `bis` reads it, the others show their
 * defaults, so a shared link still opens one comparison. Every scope holds
 * one step since 08.12.2026 (`lawDiffSteps`): the switch between the
 * committee's and the plenary's step went, each has its own instance, and
 * nothing on the page writes the pair any more — links from before do.
 *
 * NOT async, since 04.10.2026. The three requests were awaited, as they
 * had been in the section's setup — which did nothing on the server, where
 * they are `server: false`, and broke hydration in the browser: the
 * Vorlage's station frame then started the same ME→RV comparison before this
 * section was set up (shared key, until 17.11.2026), so the await held the
 * section until the answer was there and it hydrated with a list the
 * server's HTML did not have. Every draft page with a Vorlage logged the
 * mismatch, in production too. An answer that arrives later reaches the
 * screen through the watcher on the fetch's status, as every other one does.
 */
import type { MaybeRefOrGetter } from 'vue'
import type { LawDiffResponse, LawStationId, ParagraphTitlesResponse, ReasoningDiffResponse } from '#shared/types'
import {
  type LawDiffScope,
  type LawStationPair,
  isLawStationId,
  lawDiffKey,
  lawDiffSteps,
  lawReasoningKey,
} from '#shared/utils/lawStations'

export function useLawDiffStep(options: {
  gp: MaybeRefOrGetter<string>
  inr: MaybeRefOrGetter<number>
  /** Which station's step this instance shows; „rv" by default. */
  scope?: LawDiffScope
  /** The parliamentary texts the draft has (`parliamentTexts`). */
  parliamentTexts?: readonly LawStationId[]
  /** Fetch only once `enable` is called. */
  deferred?: boolean
  /** The root's API base — a draft's (`/api/drafts/<gp>/<inr>`) by default;
   *  a Vorlage or Antrag without a Begutachtung passes its own (10.11.2026). */
  apiBase?: string
  /** The procedure's first text (`lawDiffSteps`): the draft by default. */
  origin?: 'me' | 'rv' | 'antrag'
}) {
  const scope: LawDiffScope = options.scope ?? 'rv'
  const steps: LawStationPair[] = lawDiffSteps(scope, options.parliamentTexts ?? [], options.origin)
  /** The pair this instance shows when the URL names none of its own. */
  const scopeDefault: LawStationPair = steps[0] ?? { from: 'me', to: 'rv' }

  const route = useRoute()

  /**
   * The pair from the URL, falling back to the default rather than erroring:
   * a hand-typed or stale link should show the comparison everyone means, not
   * a validation message. The server validates the same query independently
   * (`readLawStationPair`), because a request can arrive without this page.
   */
  function pairFromRoute(): LawStationPair {
    const bis = route.query.bis
    const von = route.query.von
    // Only a step of this section: a pair that ends at another station is that
    // instance's to show, and a pair offered before 01.10.2026 that is no step
    // (`?von=me&bis=plenum`) opens the section's default.
    const step = steps.find((s) => s.to === bis && (!isLawStationId(von) || s.from === von))
    return { ...(step ?? scopeDefault) }
  }
  /** The step asked for: the requests follow it. What is on screen follows
   *  it once its comparison is there (`pair` below). */
  const requested = ref(pairFromRoute())

  /** Whether the three requests below may go out — at once, unless `deferred`. */
  const enabled = ref(!options.deferred)

  const base = () => options.apiBase ?? `/api/drafts/${toValue(options.gp)}/${toValue(options.inr)}`
  /* A draft keeps its keys; another root's carry its base, because the
   * number spaces overlap and Nuxt's payload cache outlives a navigation —
   * 97 d.B.'s comparison must not answer for XXVIII/97/ME's. */
  const cacheKeyOf = (key: string) => (options.apiBase ? `${options.apiBase}|${key}` : key)
  const pairQuery = () => `von=${requested.value.from}&bis=${requested.value.to}`

  /* Keyed by draft and pair, so whoever else reads the same comparison shares
   * this request (the Regierungsvorlage's frame did until 17.11.2026) — and
   * `defer`, because Nuxt's default `cancel` aborts the first caller's request
   * and sends it again (two requests on 11/ME XXVIII, measured 01.10.2026). */
  const diffFetch = useFetch<LawDiffResponse>(
    () => `${base()}/diff?${pairQuery()}`,
    {
      key: () => cacheKeyOf(lawDiffKey(toValue(options.gp), toValue(options.inr), requested.value.from, requested.value.to)),
      lazy: true,
      server: false,
      dedupe: 'defer',
      immediate: enabled.value,
    },
  )
  const { data: fetchedDiff, status: fetchStatus, execute: executeDiff } = diffFetch

  /**
   * The name of each amended §, fetched
   * separately so a slow lookup never delays the comparison and a failing one
   * never takes it down. Names appear when they arrive.
   *
   * Keyed on the same pair as the comparison: a Ziffer renumbered between two
   * stations addresses a different §, so names from another pair would be
   * wrong names.
   */
  const titlesFetch = useFetch<ParagraphTitlesResponse>(
    () => `${base()}/paragraphtitel?${pairQuery()}`,
    { lazy: true, server: false, immediate: enabled.value },
  )
  const { data: fetchedTitles, execute: executeTitles } = titlesFetch

  /**
   * And whether the Ressort changed its **reasoning** for this provision.
   *
   * Measured over GP XXVIII: for 48 % of the Paragraphen carrying a reasoning
   * on both sides it became a different one — so the question is worth asking.
   * A fetch of its own for the same reason as the names: two more documents
   * from Parliament must neither hold the comparison up nor take it down with
   * them.
   */
  const reasoningFetch = useFetch<ReasoningDiffResponse>(
    () => `${base()}/begruendung?${pairQuery()}`,
    {
      key: () => cacheKeyOf(lawReasoningKey(toValue(options.gp), toValue(options.inr), requested.value.from, requested.value.to)),
      lazy: true,
      server: false,
      dedupe: 'defer',
      immediate: enabled.value,
    },
  )
  const { data: fetchedReasoning, status: reasoningStatus, execute: executeReasoning } = reasoningFetch

  /**
   * What is on screen: one step with its comparison, its § names and its
   * reasoning, swapped together once the requested step's comparison has
   * arrived (02.10.2026). Rendering the requests directly made every switch
   * flicker: a new key empties the fetch, so for at least a frame the list and
   * the toolbar went and „wird verglichen …" stood in their place — measured
   * on 115/ME XXVIII, the section fell from 286 to 164 px and came back.
   *
   * The names and the reasoning swap with the comparison, never on their own:
   * a renumbered Ziffer addresses a different § in another step, so a name
   * from one step on the other's list would be a wrong name. Where they arrive
   * after the comparison they appear when they do, as on the first load.
   *
   * Kept when the step switch went (08.12.2026): the requests' keys still
   * change with the page's `gp` and `inr`, and an answer stays on screen
   * until the next one is there.
   */
  const pair = shallowRef<LawStationPair>({ ...requested.value })
  const data = shallowRef(fetchedDiff.value)
  const status = shallowRef(fetchStatus.value)
  const paraTitles = shallowRef(fetchedTitles.value)
  const reasoning = shallowRef(fetchedReasoning.value)
  /**
   * Whether the reasoning request of the step on screen failed (19.11.2026)
   * — swapped with it like the rest, so a failure on one step never shows
   * under another. Only where a Begründung comparison exists: draft →
   * Regierungsvorlage on a draft's own root. Every other step and root is
   * answered empty on purpose (`getReasoningDiff`, the `verfahren`
   * endpoint), and a failed request there hides nothing.
   */
  const reasoningFailed = shallowRef(false)
  const comparesReasoning = (p: LawStationPair) => !options.apiBase && p.from === 'me' && p.to === 'rv'
  const isShown = () => pair.value.from === requested.value.from && pair.value.to === requested.value.to
  watch([fetchStatus, fetchedDiff], ([s]) => {
    if (s === 'success' || s === 'error') {
      pair.value = { ...requested.value }
      data.value = fetchedDiff.value
      paraTitles.value = fetchedTitles.value
      reasoning.value = fetchedReasoning.value
      reasoningFailed.value = comparesReasoning(pair.value) && reasoningStatus.value === 'error'
      status.value = s
    } else if (!data.value) {
      // Nothing to keep — the first load, or a step that failed: say that
      // the comparison is on its way.
      status.value = s
    }
  })
  watch(fetchedTitles, (v) => {
    if (isShown()) paraTitles.value = v
  })
  watch(fetchedReasoning, (v) => {
    if (isShown()) reasoning.value = v
  })
  watch(reasoningStatus, (s) => {
    if (isShown()) reasoningFailed.value = comparesReasoning(pair.value) && s === 'error'
  })

  function enable() {
    if (enabled.value) return
    enabled.value = true
    // Not the two another caller has already asked under the shared key
    // (12.11.2026): `execute` on an answer that is there asks again. One that
    // is on its way is handed over (`dedupe: 'defer'`).
    if (fetchStatus.value !== 'success') void executeDiff()
    void executeTitles()
    if (reasoningStatus.value !== 'success') void executeReasoning()
  }

  return { steps, scopeDefault, requested, enabled, enable, pair, data, status, paraTitles, reasoning, reasoningFailed }
}
