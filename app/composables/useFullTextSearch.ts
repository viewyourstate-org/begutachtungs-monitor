/**
 * The second half of the search on the Bund's list (`/bund/entwuerfe`): the full text.
 *
 * ONE FIELD, TWO ANSWERS — since 21.09.2026, and the second one prevents the
 * false inference the field alone produces. The field searches title,
 * citation, debate name and the Ressort's short code (the Ressort NAME no
 * longer, since 21.09.2026: it carried the whole portfolio and matched
 * invisibly — `shared/utils/searchHaystack.ts`). A title does not say
 * what a Sammelgesetz all amends: type „Klimaschutz", get two rows, conclude
 * „that is all there is" — and never see the third, open draft that carries
 * the word in its § 6. A false negative the reader cannot notice.
 *
 * WHAT DOES NOT MERGE is the rule and the set:
 *
 *  - **A different rule.** The list searches substrings over metadata, RIS
 *    whole words with AND and `*` over the documents. Same input, two rules —
 *    so two named answers, never one pooled list.
 *  - **A different set.** The list carries a whole Gesetzgebungsperiode, the
 *    Länder too; the full text knows the Bund's Begutachtungen of the period
 *    and its Regierungsvorlagen (since 10.12.2026; what was open TODAY
 *    until then). Hence below the list, and „außerdem" rather than „auch".
 *  - **A different price.** The list filter costs nothing and answers at
 *    once; the full text costs RIS's answers for both halves (1–5 s since
 *    10.12.2026) plus the documents for the Fundstelle. So its own, longer debounce, a minimum length,
 *    client-side and lazy — it never holds the list up.
 *
 * The site search (`/suche`) gives the same answer under „Bund" since
 * 11.12.2026, by this composable (`SearchDraftsGroup`).
 */
import type { Ref } from 'vue'
import type { BegutSearchHit, BegutSearchResponse } from '#shared/types'
import type { EntryView } from '~/utils/entryView'
import { splitByListed } from '~/utils/entryView'
import { hitPassesFilters, viewOfHit } from '~/utils/fullTextHits'
import type { DraftFilters } from '~/composables/useDraftFilters'
import { type ArtChoice, choiceAdmitsSearchHit, fullTextAppliesTo } from '~/utils/draftFilters'
import { formatNumberDe } from '#shared/utils/format'

const FULLTEXT_MIN_LEN = 3
const FULLTEXT_DEBOUNCE_MS = 700

export async function useFullTextSearch(
  filters: DraftFilters,
  /**
   * The Bund's Gesetzgebungsperiode in view, searched by the full text
   * (10.12.2026); '' where the view is no Bund period — a span of the
   * reader's own, or one Land's own period — and the full text does not
   * apply (its hits would stand beside a list cut otherwise).
   */
  gp: Ref<string>,
  /** Every row the list carries under the filters — not only the cut on the
   *  page —, so a draft hit twice stands once. */
  entries: Ref<EntryView[]>,
  /** The option of „Art" that filters the list — the chosen one, or „Alle
   *  Arten" where it cannot be offered (the page's `appliedArt`). */
  art: Ref<ArtChoice>,
  /**
   * The Bund is among the list's sources. The full text is RIS's, the Bund's
   * running Begutachtungen only, so on a list of the Länder alone it never
   * applies (10.12.2026): its block would list drafts the page does not hold.
   * Absent: the Bund is among them.
   */
  bund?: Ref<boolean>,
  /**
   * The value of „Eingebracht von" that filters the list (the page's
   * `appliedMovers`, 17.12.2026): under one the list holds motions alone,
   * which the full text does not search. Absent: none.
   */
  movers?: Ref<string>,
) {
  const { statusFilter, ministry, q, qDebounced, stations, eu } = filters

  /**
   * Can the full text say anything at all under these filters?
   *
   * Since 10.12.2026 it searches the Bund's Begutachtungen of the period in
   * view, open and closed, and its Regierungsvorlagen, so status and station
   * exclude no search: they cut the hits, as Art and Ministerium do
   * (`fullTextHits`). It does not apply where the view is no Bund period
   * (`gp` empty), under the options of „Art" none of its hits can belong to
   * (`fullTextAdmitsChoice`), and under „Setzt EU-Recht um" (04.11.2026):
   * the hits come from RIS's search and carry no EU fact, so they could not
   * be cut by it. Nor under „Eingebracht von" (`fullTextAppliesTo`). There
   * a line above the list says that only the titles were searched.
   */
  const fullTextApplies = computed(() => fullTextAppliesTo({
    bund: bund?.value ?? true,
    gp: gp.value,
    eu: eu.value,
    movers: movers?.value ?? '',
    art: art.value,
  }))

  /**
   * The term that goes to RIS — with a debounce of its own.
   *
   * 700 ms instead of the list's 300, and only from three characters up:
   * every value here is a search in RIS's two collections plus up to
   * twelve document sets per collection fetched after it. The list meanwhile keeps filtering on every keystroke.
   */
  const fullTextTerm = ref('')
  let fullTextTimer: ReturnType<typeof setTimeout> | undefined

  function scheduleFullText(delay = FULLTEXT_DEBOUNCE_MS): void {
    clearTimeout(fullTextTimer)
    const term = q.value.trim()
    if (!fullTextApplies.value || term.length < FULLTEXT_MIN_LEN) {
      fullTextTerm.value = ''
      return
    }
    if (term === fullTextTerm.value) return
    fullTextTimer = setTimeout(() => {
      fullTextTerm.value = term
    }, delay)
  }

  watch([q, fullTextApplies], () => scheduleFullText())
  /* A shared link brings the term along in the URL — there is no typing
   * pause to wait for there. */
  onMounted(() => scheduleFullText(0))
  onUnmounted(() => clearTimeout(fullTextTimer))

  /**
   * Client-side, lazy and triggered by hand.
   *
   * `watch: false` plus `execute()`: otherwise every cleared field would send
   * an empty search to RIS. `execute()` aborts the running request, so
   * whoever keeps typing never waits for the previous answer.
   */
  const {
    data: fullText,
    status: fullTextStatus,
    error: fullTextError,
    execute: runFullText,
    clear: clearFullText,
  } = await useFetch<BegutSearchResponse>('/api/suche', {
    query: { q: fullTextTerm, gp },
    server: false,
    lazy: true,
    immediate: false,
    watch: false,
  })

  watch(fullTextTerm, (term) => {
    if (term) runFullText()
    else clearFullText()
  })
  /* Another period with the same term: a new search, not the old answer. */
  watch(gp, () => {
    if (fullTextTerm.value) runFullText()
  })

  /** Whether a full-text answer stands below the list at all. */
  const fullTextActive = computed(
    () => fullTextApplies.value && qDebounced.value.length >= FULLTEXT_MIN_LEN,
  )
  /**
   * 400 ms lie between the list's debounce and this one, and in them the
   * previous answer still stands. It belongs to a different word, so here it
   * is „wird gesucht", not „gefunden".
   */
  const fullTextPending = computed(
    () =>
      fullTextActive.value &&
      (fullTextTerm.value !== qDebounced.value || fullTextStatus.value === 'pending'),
  )

  const fullTextViews = computed(() =>
    (fullText.value?.hits ?? []).map((hit) => ({ hit, view: viewOfHit(hit.entry) })),
  )

  /**
   * A draft hit twice stands ONCE.
   *
   * Showing the title hit and the full-text hit as two rows turns information
   * into a suspicion of duplicates. So: what the list already carries gets the
   * evidence on its own row — that is where it adds something („das Wort steht
   * in § 6") — and only the rest becomes a list of its own below. The key
   * comes from the same adapter as the row (`entryView`), so the two halves
   * cannot drift apart.
   *
   * SPLIT FIRST, FILTER SECOND (10.12.2026, branch review). A hit whose row
   * the list shows passed the list's own predicates already; filtering it
   * again by a rule of the page's own cut hits whose rows stood right above,
   * and the page said the filters hid them. Only the rest, the rows of their
   * own, are cut, by the list's rules for their kind (`fullTextHits.ts`).
   */
  /* Against `entries` whole, not the page's cut (`splitByListed`). */
  const split = computed(() => splitByListed(fullTextViews.value, entries.value))
  /** The hits without a row in the list that the active filters admit: status, station, Art and Ministerium. */
  const fullTextExtra = computed(() =>
    split.value.extra.filter(
      (v) =>
        choiceAdmitsSearchHit(art.value, v.hit.entry) &&
        hitPassesFilters(
          v.hit.entry,
          { status: statusFilter.value, stations: stations.value, ministry: ministry.value },
          fullText.value?.chainsKnown ?? false,
        ),
    ),
  )
  /** One key, one piece of evidence — the same map for both lists. */
  /* Each hit under its own key, and a hit in the list also under the key of
   * the row that carries it (`listedKeyOf`: the same page, another kind). */
  const hitByKey = computed(() => {
    const map = new Map<string, BegutSearchHit>()
    for (const [v, key] of split.value.listedKeyOf) {
      map.set(v.view.key, v.hit)
      if (!map.has(key)) map.set(key, v.hit)
    }
    for (const v of fullTextExtra.value) map.set(v.view.key, v.hit)
    return map
  })
  /** The second list's rows — as a computed, not a `.map()` in the prop: an
   *  array the template builds is a new one on every render. */
  const fullTextExtraEntries = computed(() => fullTextExtra.value.map((v) => v.view))
  const fullTextInList = computed(() => split.value.inList)
  /**
   * WHAT THE FILTERS TOOK AWAY, and why that is a number of its own.
   *
   * Seen while driving the page on 21.09.2026: under „Verordnungsentwürfe"
   * this block said „‚Klimaschutz' kommt in den Dokumenten der 9 laufenden
   * Begutachtungen nicht vor" — and the word occurred in three of them, which
   * the Art filter had removed. A statement about the corpus where the reader
   * had only seen his own filter: exactly the kind of sentence this product
   * must never invent. So both are counted
   * separately and said separately, with the way back.
   */
  const fullTextFilteredOut = computed(() => split.value.extra.length - fullTextExtra.value.length)

  /**
   * What was searched, in the genitive (10.12.2026): „der 590 Begutachtungen
   * und 198 Regierungsvorlagen des Bundes in der XXVIII. GP". „Kommt in DIE 7
   * Begutachtungen nicht vor" stood here once, until the rendered page showed
   * it: a tool that talks about Gesetzestexte must not decline its own
   * sentence wrongly. The Vorlagen only where they were searched.
   */
  const fullTextCorpus = computed(() => {
    const r = fullText.value
    if (!r) return ''
    const begut = r.corpusSize === 1 ? 'der einen Begutachtung' : `der ${formatNumberDe(r.corpusSize)} Begutachtungen`
    const vorlagen = r.vorlagenListed === null || r.vorlagenUnread ? '' : ` und ${r.vorlagenListed === 1 ? 'der einen Regierungsvorlage' : `${formatNumberDe(r.vorlagenListed)} Regierungsvorlagen`}`
    // „des Bundes" since 24.10.2026: the full text is RIS's, and the Länder are not in it.
    return `${begut}${vorlagen} des Bundes in der ${r.gp}. GP`
  })

  return {
    FULLTEXT_MIN_LEN,
    fullText,
    fullTextApplies,
    fullTextActive,
    fullTextPending,
    fullTextError,
    hitByKey,
    fullTextExtraEntries,
    fullTextInList,
    fullTextFilteredOut,
    fullTextCorpus,
  }
}
