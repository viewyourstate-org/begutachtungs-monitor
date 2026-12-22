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
 * screen through the fetch's own refs, as every other one does.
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
  /** The text the Nationalrat got from the draft (`lawDiffSteps`): its Vorlage by default, or the Initiativantrag that carried it. */
  entry?: 'rv' | 'antrag'
}) {
  const scope: LawDiffScope = options.scope ?? 'rv'
  const steps: LawStationPair[] = lawDiffSteps(scope, options.parliamentTexts ?? [], options.origin, options.entry)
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
  /**
   * The step this instance shows, read once: nothing on the page changes it
   * (no step switch since 08.12.2026), and a navigation to another draft
   * builds a new page, since Nuxt keys a page by its route's params
   * (`generateRouteKey`).
   */
  const pair: Readonly<LawStationPair> = pairFromRoute()

  /** Whether the three requests below may go out — at once, unless `deferred`. */
  const enabled = ref(!options.deferred)

  const base = () => options.apiBase ?? `/api/drafts/${toValue(options.gp)}/${toValue(options.inr)}`
  /* A draft keeps its keys; another root's carry its base, because the
   * number spaces overlap and Nuxt's payload cache outlives a navigation —
   * 97 d.B.'s comparison must not answer for XXVIII/97/ME's. */
  const cacheKeyOf = (key: string) => (options.apiBase ? `${options.apiBase}|${key}` : key)
  const pairQuery = `von=${pair.from}&bis=${pair.to}`

  /* Keyed by draft and pair, so whoever else reads the same comparison shares
   * this request (the Regierungsvorlage's frame did until 17.11.2026) — and
   * `defer`, because Nuxt's default `cancel` aborts the first caller's request
   * and sends it again (two requests on 11/ME XXVIII, measured 01.10.2026). */
  const diffFetch = useFetch<LawDiffResponse>(
    () => `${base()}/diff?${pairQuery}`,
    {
      key: () => cacheKeyOf(lawDiffKey(toValue(options.gp), toValue(options.inr), pair.from, pair.to)),
      lazy: true,
      server: false,
      dedupe: 'defer',
      immediate: enabled.value,
    },
  )
  const { data, status, execute: executeDiff } = diffFetch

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
    () => `${base()}/paragraphtitel?${pairQuery}`,
    { lazy: true, server: false, immediate: enabled.value },
  )
  const { data: paraTitles, execute: executeTitles } = titlesFetch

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
    () => `${base()}/begruendung?${pairQuery}`,
    {
      key: () => cacheKeyOf(lawReasoningKey(toValue(options.gp), toValue(options.inr), pair.from, pair.to)),
      lazy: true,
      server: false,
      dedupe: 'defer',
      immediate: enabled.value,
    },
  )
  const { data: reasoning, status: reasoningStatus, execute: executeReasoning } = reasoningFetch

  /**
   * Whether the reasoning request failed (19.11.2026). Only where a
   * Begründung comparison exists: draft → Regierungsvorlage on a draft's
   * own root. Every other step and root is answered empty on purpose
   * (`getReasoningDiff`, the `verfahren` endpoint), and a failed request
   * there hides nothing.
   *
   * Until 08.12.2026 the comparison, its § names and its reasoning were
   * held in copies swapped together once a newly picked step's comparison
   * had arrived, so a switch did not flicker (02.10.2026). With the step
   * switch gone, and a new page for another draft, nothing changes the
   * requests' keys within an instance any more: the fetches are what is on
   * screen.
   */
  const reasoningFailed = computed(() => !options.apiBase && pair.from === 'me' && pair.to === 'rv' && reasoningStatus.value === 'error')

  function enable() {
    if (enabled.value) return
    enabled.value = true
    // Not the two another caller has already asked under the shared key
    // (12.11.2026): `execute` on an answer that is there asks again. One that
    // is on its way is handed over (`dedupe: 'defer'`).
    if (status.value !== 'success') void executeDiff()
    void executeTitles()
    if (reasoningStatus.value !== 'success') void executeReasoning()
  }

  return { steps, scopeDefault, enabled, enable, pair, data, status, paraTitles, reasoning, reasoningFailed }
}
