/**
 * GET /feed.xml — RSS 2.0 feed of the current GP's consultations, plus any
 * whose Frist is still running from the period before, newest
 * arrival first. Reuses the cached list-81 leaf (no extra
 * upstream load); the route itself is uncached.
 * Feed readers poll frequently — the deterministic body makes a strong
 * ETag effective, so conditional GETs answer 304 without the payload.
 *
 * Optional ?ressort=BMJ scopes the feed to one ministry (entity-scoped
 * following) — same cached list, filtered per request. A well-formed
 * code with no items yields a valid empty feed, not an error: a ministry
 * can simply have nothing in the current GP, and a 404 would make
 * readers surface a broken subscription over a quiet one.
 *
 * Optional ?quelle=t (or any Land's code) is that Land's feed instead
 * (`feedSourceOf`, 25.10.2026); without it, the Bund's. `?quelle=parlament`
 * (23.11.2026) is the items taking Stellungnahmen in Parliament; with
 * `&art=regierungsvorlagen` or `&art=antraege` one half of them
 * (11.12.2026, `VORLAGEN_FEED_PARTS`).
 *
 * `?liste=bund|laender|<Land>` with a list's query (22.12.2026) is that
 * list's feed, exactly its rows (`server/utils/lists/listFeed.ts`); it
 * takes none of the parameters above.
 */
import { dedupeDraftList } from '../utils/parliament/draftList'
import { VORLAGEN_FEED_PARTS, type VorlagenFeedPart } from '../utils/feeds'
import { feedSourceOf, landRssItems } from '../utils/laender/feedSource'
import { RESSORT_RE, scopeToRessort } from '../utils/ressortScope'
import { merkeAbo } from '../utils/zaehlung/abos'

export default defineEventHandler(async (event) => {
  if (getQuery(event).liste !== undefined) {
    // Loaded here: the source feeds need none of the list's nine answers.
    const { listFeedResponse } = await import('../utils/lists/listFeed')
    return listFeedResponse(event)
  }
  const siteUrl = useRuntimeConfig(event).public.siteUrl
  const source = feedSourceOf(event)
  // `?ressort=` scopes the Bund's feed alone, and is refused, not dropped,
  // on any other source or in any other shape: the calendar's rule
  // (`kalender.ics.get.ts`), so the two links of one subscription agree.
  const ressortParam = firstQueryValue(getQuery(event).ressort)
  if (ressortParam !== undefined && (source !== 'bund' || !RESSORT_RE.test(ressortParam))) {
    throw createError({ statusCode: 404, statusMessage: 'Unbekanntes Ministerium' })
  }
  if (source === 'parlament') {
    // Loaded here, as the Länder readers are: the Bund's feed needs none of it.
    const { getOpenVorlagen } = await import('../utils/parliament/openVorlagen')
    // `?art=` one half of it (`VORLAGEN_FEED_PARTS`); checked before the read.
    const art = firstQueryValue(getQuery(event).art)
    if (art !== undefined && !(VORLAGEN_FEED_PARTS as readonly string[]).includes(art)) {
      throw createError({ statusCode: 404, statusMessage: 'Unbekannte Art' })
    }
    merkeAbo(event, 'feed', { quelle: 'parlament', art: art as VorlagenFeedPart | undefined })
    const { gp, items } = await getOpenVorlagen(await getCurrentGp())
    return respondWithEtag(event, buildVorlagenRssFeed(siteUrl, gp, items, art as VorlagenFeedPart | undefined), 'application/rss+xml; charset=utf-8')
  }
  if (source !== 'bund') {
    merkeAbo(event, 'feed', { quelle: source })
    const { items, gap } = await landRssItems(source, await getCurrentGp())
    return respondWithEtag(event, buildRssFeed(siteUrl, [], undefined, [], { code: source, items, gap }), 'application/rss+xml; charset=utf-8')
  }
  const code = ressortParam?.toUpperCase()

  const gp = await getCurrentGp()
  // The Begutachtungen without a parliamentary Gegenstand ride along: a
  // subscriber asked what is in Begutachtung, and Parliament's half alone
  // was the wrong answer to that. They obey
  // the ?ressort= scope like every other item — the RIS ministry code is
  // the same vocabulary.
  // Both halves carry over the Fristen that outlive a Periodenwechsel
  // — the RIS half is the bigger one (20 records at the 2019
  // boundary against 4 Ministerialentwürfe). Empty except in the weeks
  // after a Wechsel, and there the difference between a feed and a feed
  // that dropped a running Frist.
  const [{ items }, risOnly, carryOver, risCarryOver] = await Promise.all([
    getDraftsForGp(gp),
    getRisOnlyForGp(gp),
    getCarryOverDrafts(gp),
    getCarryOverRisConsultations(gp),
  ])
  /* Folded, as `/api/drafts` folds: a draft two Ressorts sent stands in list
   * 81 once per Ressort, and both rows carry the same guid — which a reader
   * either shows twice or keeps once with whichever Ressort it saw first.
   * Folded, the one entry names both. The scope then takes the lead OR a
   * co-Ressort (`scopeToRessort`, shared with the calendar), so the draft
   * stays in the feed of each Ressort that sent it. */
  const all = dedupeDraftList([...items.map(reconcileActive), ...carryOver])
  // `active` per request (`risRecord.withRisActiveOn`), the same rule
  // `reconcileActive` applies to the Parliament half one line above: the
  // feed prints it as the filing note.
  const risItems = [...withRisActiveOn(risOnly.items), ...risCarryOver]
  const scope = code ? scopeToRessort(code, all, risItems) : null
  merkeAbo(event, 'feed', { quelle: 'bund', ressort: code ? { code, bekannt: scope?.name != null } : undefined })
  const body = buildRssFeed(
    siteUrl,
    scope ? scope.me : all,
    code && scope ? { code, name: scope.name } : undefined,
    scope ? scope.ris : risItems,
  )

  return respondWithEtag(event, body, 'application/rss+xml; charset=utf-8')
})
