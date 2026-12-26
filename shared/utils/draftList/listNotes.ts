/**
 * What a list of drafts says about what it cannot show, for a filter state
 * and its answers (22.12.2026; moved out of `useDraftList` and
 * `DraftListView`, step 4b of the filtered feed). One pure function beside
 * `listRowsOf`, so the feed carries the sentences the page shows, each with
 * its lead word: `gaps`, in the page's order. The states the page reads
 * beside them (a failed half, the Länder not read, the EU map missing) ride
 * along.
 *
 * Not here: the full text's limits (`useFullTextSearch` decides where it
 * runs) and the wording while a request is asked again („… werden noch
 * geladen", the Länder's retry): the page's own. A caller that asks once
 * (the feed) passes answers that are there, failed or off, and gets the
 * settled sentence.
 */
import type { LandCode, LandSourceState } from '../../types'
import { meRow } from '../draftOrder'
import { antragRouteCitation } from '../motionPath'
import { TOPIC_NONE } from '../topics'
import { afterMovingGapNotes } from './afterMoving'
import { listCoverageParts, oneLandGapsDe } from './coverage'
import { antraegeAtStations, draftRowsOf, type ListRowKind, treatyRowsOf, viewAdmitsMinisterialentwurf, withoutDraftRowsOf } from './facets'
import { landAntragOhneGapDe, landLawFacetsOf } from './landAntraege'
import { antragMoversGapDe, moverAdmitsAntrag } from './movers'
import {
  antragGapNotes,
  antragOhneGapDe,
  carriedOverDe,
  chainUnlinkedParts,
  draftsClosedNoteDe,
  euUnavailableParts,
  euUnknownDe,
  LAWS_UNREADABLE_DE,
  type ListGap,
  listGapOf,
  listGapOfText,
  type ListGapPart,
  landLawsUnreadableDe,
  laenderFailedTerm,
  mergeListGaps,
  lawsReachNoteDe,
  ohneSilentNoteDe,
  ohneUnreadCounts,
  ohneUnreadNoteDe,
  registerReachNote,
  routeUnknownCounts,
  routeUnknownNoteDe,
  spanCutParts,
  STATION_CONFLICT_PARTS,
  stationsUnavailableParts,
  treatyGapNotes,
  type UnreadLand,
  unreadLaenderGaps,
  unreadStageDe,
  verordnungenWithoutFristDe,
  withoutDraftGapDe,
} from './notes'
import { noSourceReadable } from './readableSources'
import { landUnavailableOf, type ListSources, OHNE_LANDS } from './requests'
import type { ListAnswer, ListRows, ListRowsData, ListRowsFilters } from './rows'
import { TOPIC_DE, TOPIC_SCOPE_DE, topicScopeApplies, topicUnknownDe, topicUntaggedDe } from './topics'
import { ANTRAG_KINDS, UNZUGEORDNET_VIEW, viewAdmitsLandLaw } from './view'
import { gapLabelDe, RETRY_INLINE_DE } from '../gaps'
import { LAND_DRAFTS_MISSING, LAND_LAW_DRAFTS_CLOSED, landStageGapKind, unansweredLandState } from '../laender'
import { landAntraegeGapNotesDe, type LandAntraegeState } from '../landAntraege'
import { landUnreadEntryGaps } from '../landUnreadEntries'
import { withoutNumberListParts } from '../landWithoutNumber'

const valueOf = <T>(a: ListAnswer<T>): T | null => (a.state === 'ok' ? a.value : null)
const retryingOf = (a: ListAnswer<unknown>): boolean => a.state === 'ok' && Boolean(a.retrying)

/**
 * The list's sentences and the states beside them, for the rows
 * `listRowsOf` gave for the same filters, sources and answers.
 */
export function listNotesOf(list: ListRows, filters: ListRowsFilters, sources: ListSources, data: ListRowsData) {
  const { bund, laender: chosenLaender } = sources
  const { status: statusFilter, stations, ministry, thema, eu } = filters
  const { landsApply, applyingLaender, halfStates, appliedView, chosenView, ohneApplied, selectedGp } = list
  const kindStands = (kind: ListRowKind) => list.kinds.has(kind)

  /* The answers as the notes read them: each only where it was asked for. */
  const meData = list.requests.drafts.wanted ? valueOf(data.drafts) : null
  const laenderData = list.requests.laender.wanted ? valueOf(data.laender) : null
  const lawsData = valueOf(data.bundLaws)
  const lawsError = data.bundLaws.state === 'failed'
  const lawsRetrying = retryingOf(data.bundLaws)
  const landLawsData = valueOf(data.landLaws)
  const antraegeData = valueOf(data.antraege)
  const treatiesData = valueOf(data.treaties)

  /* ---------------------------------------------------------------- *
   * The states
   * ---------------------------------------------------------------- */

  /* „Setzt EU-Recht um" where the EU map could not be read, per side: the
   * side's rows stand unfiltered. */
  const euUnavailable = ((): 'alle' | 'bund' | 'laender' | null => {
    if (!eu || ohneApplied) return null
    const bundMissing = bund && list.bundEuMissing
    const landMissing = landsApply && list.laenderEuMissing
    if (bundMissing && (landMissing || !landsApply)) return 'alle'
    if (landMissing && !bund) return 'alle'
    return bundMissing ? 'bund' : landMissing ? 'laender' : null
  })()

  /* The station tabs: a Land's row whose further way nobody can say
   * matches no station, whoever's gap that is (`landStageGapKind`). */
  const unreadStages = !landsApply || halfStates.laender !== 'ready' || !stations.length
    ? []
    : (laenderData?.items ?? []).filter((i) => applyingLaender.includes(i.land) && i.stage === 'unknown').map((i) => landStageGapKind(i.stageGap))
  const unreadStageCount = unreadStages.length

  /* A chosen Land that was not read: a failed answer counts as every
   * chosen Land unreadable, never as none open; a half on its way or not
   * asked names none. */
  const unreadableLaender: UnreadLand[] = !landsApply || halfStates.laender === 'loading' || halfStates.laender === 'off'
    ? []
    : chosenLaender
        .map((land): UnreadLand | LandSourceState => laenderData?.sources.find((s) => s.land === land) ?? { land, state: unansweredLandState(land), listUrl: null })
        .filter((s): s is UnreadLand => s.state !== 'ok')
  /* The Länder's request failed as a whole (06.12.2026): one sentence, not
   * one per Land — beside the Bund's rows only; without the Bund the list
   * box says it (`nothingReadable`). */
  const laenderFailed = bund && landsApply && halfStates.laender === 'failed'
  /* The Länder the list names: each an answer named unreadable, and one
   * that is not read whatever the answer. */
  const listedUnreadableLaender = halfStates.laender === 'failed' ? unreadableLaender.filter((s) => s.state === 'outOfScope') : unreadableLaender
  /* A Land whose Gesetzesentwürfe alone are not read (26.12.2026) answers
   * with its Verordnungen, or fails to: either way the list says what it
   * never has. Not twice where the answer itself says so (the running
   * drafts), and not under „Verordnungen", where none is missing. */
  const verordnungen = appliedView.norm === 'verordnung'
  const lawDraftsClosedLaender: UnreadLand[] = verordnungen || !landsApply || halfStates.laender === 'loading' || halfStates.laender === 'off'
    ? []
    : chosenLaender
        .filter((land) => LAND_LAW_DRAFTS_CLOSED.includes(land) && !listedUnreadableLaender.some((s) => s.land === land && s.state === 'outOfScope'))
        .map((land) => ({ land, state: 'outOfScope', listUrl: laenderData?.sources.find((s) => s.land === land)?.listUrl ?? null }))
  /* Every source the list asked failed (30.11.2026); and none of them is
   * read (24.12.2026, `LAND_DRAFTS_CLOSED`), which is no failure. */
  const noDraftsRead = noSourceReadable(bund, chosenLaender, unreadableLaender)
  const nothingReadable = noDraftsRead && unreadableLaender.some((s) => s.state !== 'outOfScope')
  const nothingRead = noDraftsRead && !nothingReadable
  /* Its running Verordnungsentwürfe: they are read and name no Frist, so
   * nobody can say which are open. Under „Verordnungen" that is the gap. */
  const withoutFrist = verordnungen ? listedUnreadableLaender.filter((s) => s.state === 'outOfScope' && LAND_LAW_DRAFTS_CLOSED.includes(s.land)).map((s) => s.land) : []
  /** The words in the rows' place where nothing is read (`nothingRead`), by what of the chosen Länder is missing. */
  const nothingReadDe = !unreadableLaender.every((s) => LAND_LAW_DRAFTS_CLOSED.includes(s.land))
    ? gapLabelDe('Entwürfe', 'outOfScope')
    : verordnungen ? gapLabelDe('Begutachtungsfrist', 'notPublished') : gapLabelDe('Gesetzesentwürfe', 'outOfScope')

  /* The chosen Länder whose sources cannot answer „Ohne Entwurf": their
   * laws step back, and the list names them. */
  const ohneSilentLaender = appliedView.begutachtung === 'ohne' ? applyingLaender.filter((land) => !OHNE_LANDS.includes(land)) : []
  /* Under „Ohne zugeordneten Entwurf": the laws the register does not reach
   * back to, per Land, and those of a Land whose drafts are not read. */
  const landLawsBeyondReach: Partial<Record<LandCode, number>> = {}
  const landLawsDraftsClosed: Partial<Record<LandCode, number>> = {}
  if (appliedView.begutachtung === 'unzugeordnet') {
    for (const l of list.landLawsOfView) {
      if (viewAdmitsLandLaw(UNZUGEORDNET_VIEW, l)) continue
      const counts = LAND_DRAFTS_MISSING.includes(l.land) ? landLawsDraftsClosed : landLawsBeyondReach
      counts[l.land] = (counts[l.land] ?? 0) + 1
    }
  }
  /* A chosen Land whose drafts came or are not read, but whose laws could
   * not be read — only while the view would show its laws. */
  const unreadableLandLaws = list.landLawsInView && landLawsData
    ? landLawsData.sources.filter((src) => src.state === 'unavailable' && applyingLaender.includes(src.land) && !unreadableLaender.some((u) => u.land === src.land && u.state !== 'outOfScope'))
    : []
  /* Whether the view holds a chosen Land's laws and they came: where no
   * draft is read, the one thing the list looked through. */
  const landLawsRead = list.landLawsInView && !!landLawsData?.sources.some((src) => src.state === 'ok' && applyingLaender.includes(src.land))
  /* The Bund's laws asked for and not to be had: the fetch failed, or the
   * answer could not read them once the page stopped asking (14.11.2026). */
  const lawsUnreadable = list.lawsInView && (lawsError || (lawsData?.available === false && (lawsData.gap === 'unread' || lawsData.gap === 'pending') && !lawsRetrying))

  /* The period does not link its drafts to Vorlagen (the archive's gap), or
   * the station map was not at hand just now (ours). */
  const chainUnlinkedPeriod = meData?.chainCoverage === 'unlinked'
  const stationsMissing = meData?.stationsAvailable === false && !chainUnlinkedPeriod
  /* „Nicht möglich" excludes a draft whose Vorlage still takes
   * Stellungnahmen, known from the map alone (24.09.2026). */
  const stationsUnavailable = !ohneApplied && kindStands('me') && stationsMissing && (stations.length > 0 || statusFilter === 'closed')
  /* „Verordnungen" with a station a record without a Gegenstand cannot reach. */
  const stationConflict = list.laterStationsOnly && appliedView.norm === 'verordnung'

  /* Rows of the period before whose Frist still runs. Under a topic or a
   * route only the rows they left stand: said only where one survived. */
  const carriedOverFrom = ohneApplied
    ? null
    : list.topicChosen || appliedView.weg.length || !kindStands('me')
      ? list.meOfView.find((d) => d.gp !== meData?.gp)?.gp ?? null
      : list.searched.carriedOverFrom

  /* Only where a Ministerialentwurf can stand in the view. */
  const topicsUnavailable = list.topicChosen && list.topicsMissing && list.halvesShown.me

  /* ---------------------------------------------------------------- *
   * The sentences, in the page's order
   * ---------------------------------------------------------------- */

  /* What a source did not give. */
  const lawsReachNote = (() => {
    if (!list.lawsInView || !lawsData) return null
    if (selectedGp && selectedGp !== lawsData.gp) return null
    /* Not twice: where a chosen „Ohne Entwurf" stepped back, its note carries the reason. */
    if (chosenView.begutachtung === 'ohne' && appliedView.begutachtung !== 'ohne') return null
    return lawsReachNoteDe(lawsData)
  })()
  /* The entries a Land's list names without the Landtag's number, as far as
   * the list's cut leaves them (`landEntriesWithoutNumber`). On their own
   * too: `/suche` words its „no match" by them. */
  const landWithoutNumberGaps: ListGap[] = list.landEntriesWithoutNumber
    .map((s) => listGapOf(`land-${s.land}-ohne-nummer`, 'outOfScope', withoutNumberListParts(s)))
  /* The entries of a Land's list whose own page did not read. */
  const landUnreadEntriesGaps: ListGap[] = list.landUnreadEntries.flatMap((s) => landUnreadEntryGaps(s.land, s.entries))
  const landLawsGaps: ListGap[] = unreadableLandLaws.length
    ? [listGapOf('landLaws', 'unavailable', [landLawsUnreadableDe(unreadableLandLaws.map((s) => s.land))])]
    : []
  const lawsGaps: ListGap[] = lawsUnreadable ? [listGapOf('lawsUnreadable', 'unavailable', [LAWS_UNREADABLE_DE])] : []
  // Its laws or motions can stand beside it: a bare name would not say what of the Land is missing.
  const landGaps = unreadLaenderGaps([...listedUnreadableLaender.filter((s) => !withoutFrist.includes(s.land)), ...lawDraftsClosedLaender], { one: (land) => laenderFailedTerm([land]), many: 'die Entwürfe der Länder ' })
  const fristGaps: ListGap[] = withoutFrist.length ? [listGapOf('verordnungenOhneFrist', 'notPublished', [verordnungenWithoutFristDe(withoutFrist)])] : []
  const sourceGaps: ListGap[] = [
    ...fristGaps,
    ...lawsGaps,
    ...(lawsReachNote ? [listGapOfText('lawsReach', lawsReachNote)] : []),
    ...landLawsGaps,
    ...(laenderFailed
      ? [listGapOf('laenderFailed', 'unavailable', [`${laenderFailedTerm(applyingLaender)} – `, { text: RETRY_INLINE_DE, link: { action: 'retryLaender' } }, '.'])]
      : []),
    ...landGaps,
    ...landWithoutNumberGaps,
    ...landUnreadEntriesGaps,
  ]

  /* What the span and the station tabs cannot hold. */
  const cut = list.customSpan?.cut
  const spanGaps: ListGap[] = [
    ...(list.customSpan && cut
      ? [listGapOf('spanCut', 'outOfScope', spanCutParts({ ...list.customSpan, cut }, { query: { von: cut.from, bis: cut.to ?? '' } }))]
      : []),
    ...(['unavailable', 'unreadable', 'notPublished'] as const).flatMap((kind) => {
      const n = unreadStages.filter((k) => k === kind).length
      return n ? [listGapOf(kind === 'unavailable' ? 'unreadStage' : `unreadStage-${kind}`, kind, [unreadStageDe(n)])] : []
    }),
  ]

  /* What the rows leave out, and what of the filters could not apply. */
  const ohneUnreadNote = ohneUnreadNoteDe(ohneUnreadCounts(appliedView, list.landLawsOfView.filter((l) => !list.landLawsPending.includes(l.land))))
  const routeUnknownNote = bund ? null : routeUnknownNoteDe(routeUnknownCounts(appliedView, list.landLawsOfView.map((l) => landLawFacetsOf(l, list.antragOfLandLaw(l)))))

  /* The Anträge: where they did not come whole (`antragGapNotes`); under
   * „Ohne Entwurf" why those that are no law may be missing; where the Klub
   * select stands, the Anträge whose Klubs were not read — the drafts whose
   * text came as one counting with them; under a value of „Gesetzestext
   * seit der Einbringung", the decided Anträge the file holds no comparison
   * for. Each counted among the rows the view holds under every other
   * control. */
  const antragNotes = (() => {
    const anträge = list.antraegeInView ? list.underThema(list.antragItemsUnmoved) : []
    const meMoversUnread = list.underTopic((kindStands('me') ? list.searched.me ?? [] : [])
      .filter((d) => antragRouteCitation(d) !== null && !d.chain?.motionClubs?.length)
      .filter((d) => viewAdmitsMinisterialentwurf(appliedView, d) && list.inSpan(meRow(d))), !list.topicsMissing)
      .map(() => ({ kind: 'initiativantrag' as const, moverClubs: null }))
    const unread = bund && list.standing.movers && appliedView.weg.includes('klubs') ? antragMoversGapDe([...anträge, ...meMoversUnread]) : null
    const ohne = list.antraegeInView && ANTRAG_KINDS.some((kind) => list.antragRowsKind[kind] === 'ohne')
      ? antragOhneGapDe(list.antragDraftsKnown, { gp: list.facetAnswers.gp ?? '', draftsFailed: halfStates.me === 'failed' || !!list.facetAnswers.chainsMissing, routesUnfinished: !!list.facetAnswers.routesUnfinished })
      : null
    const period = list.antraegeOfPeriod
    const afterMoving = list.antraegeInView && list.appliedAfterMoving && period
      ? afterMovingGapNotes({ gp: period.gp, afterMovingMeasured: period.afterMovingMeasured, items: anträge.filter((a) => moverAdmitsAntrag(list.appliedMovers, a)) })
      : []
    /* Of the kinds the view holds, over the rows it can hold (`antragGapNotes`, 22.12.2026). */
    const gaps = list.antraegeInView && antraegeData
      ? antragGapNotes({ ...antraegeData, items: antraegeAtStations(antraegeData.items, [], 'all', list.meNamingAntraege, list.secondRoundOfPeriod(antraegeData.gp)) }, list.antraegeKinds)
      : []
    return [...gaps, ...(ohne ? [ohne] : []), ...(unread ? [unread] : []), ...afterMoving]
  })()

  /* The Landtag motions: each chosen Land whose motions are not read, not
   * followed or did not answer, once; under „Ohne Entwurf" and „Ohne
   * zugeordneten Entwurf" why the motions that are no law stand under
   * neither. A register still `pending` once no try is left is said as a
   * failure. */
  const landAntragNotes = (() => {
    const answer = list.landAntraegeOfSpan
    if (!answer) return []
    const states: Partial<Record<LandCode, LandAntraegeState>> = {}
    const retrying = retryingOf(data.landAntraege)
    for (const s of answer.sources) if (chosenLaender.includes(s.land)) states[s.land] = s.state === 'pending' && !retrying ? 'unavailable' : s.state
    const read = chosenLaender.filter((l) => states[l] === 'ok')
    const ohne = landAntragOhneGapDe(appliedView, read)
    if (ohne) return [ohne]
    return list.landAntraegeInView ? landAntraegeGapNotesDe(states, answer.reasons) : []
  })()

  const treatyNotes = list.treatiesInView ? treatyGapNotes(treatiesData) : []
  /* The Bund's items without a draft between their open window and their
   * law: only where a Vorlage's or a law's row can stand. */
  const withoutDraftGap = !kindStands('vorlage') && !kindStands('law')
    ? null
    : withoutDraftGapDe({ bund, status: statusFilter, stations, view: appliedView, ministry, eu: Boolean(eu) })

  /* What a topic cannot hold (03.12.2026): the untagged rows in view with the way to them (not where „ohne" is
   * chosen), the rows whose topics could not be read, the map not at hand,
   * and the kinds that stand under none. */
  const taggedKindsBeforeTopic: { topics?: readonly string[] }[] = [
    ...(list.topicsMissing ? [] : list.meBeforeTopic),
    ...list.openVorlagenBeforeTopic,
    ...list.antragItemsBeforeTopic,
  ]
  const topicUntagged = list.topicChosen && !thema.includes(TOPIC_NONE) ? topicUntaggedDe(taggedKindsBeforeTopic.filter((d) => d.topics?.length === 0).length) : null
  const topicUnknownNote = list.topicChosen ? topicUnknownDe(taggedKindsBeforeTopic.filter((d) => d.topics === undefined).length) : null
  const withoutDraft = withoutDraftRowsOf(appliedView)
  const topicScopeNote = topicScopeApplies({
    topic: list.topicChosen,
    ris: list.requests.ris.wanted && draftRowsOf(appliedView).ris,
    laender: chosenLaender.some((land) => landUnavailableOf(land, { bund, ministry, thema, stations }) === TOPIC_DE.laenderReason),
    treaties: treatyRowsOf(appliedView),
    withoutDraft: withoutDraft.bundLaws,
  })
    ? TOPIC_SCOPE_DE
    : null

  const coverageOfOne = oneLandGapsDe(applyingLaender, laenderData?.undated)
  const coverage = coverageOfOne.length ? null : listCoverageParts(applyingLaender, laenderData?.undated)
  const beyondReachNote = registerReachNote(landLawsBeyondReach)
  const draftsClosedNote = draftsClosedNoteDe(landLawsDraftsClosed)
  const ohneSilentNote = ohneSilentNoteDe(ohneSilentLaender)
  const texts = (prefix: string, notes: readonly string[]) => notes.map((n, i) => listGapOfText(`${prefix}-${i}`, n))
  const noteGaps: ListGap[] = [
    /* A value of „Art", „Entwurf" or the route a link asked for that cannot apply here (`appliedViewOf`). */
    ...list.applied.notes.map((n, i) => listGapOf(`facet-${i}`, null, [n])),
    ...(carriedOverFrom ? [listGapOf('carriedOver', null, [carriedOverDe(carriedOverFrom)])] : []),
    ...(ohneSilentNote ? [listGapOfText('ohneSilent', ohneSilentNote)] : []),
    ...(beyondReachNote ? [listGapOf('beyondReach', null, [beyondReachNote])] : []),
    ...(draftsClosedNote ? [listGapOfText('draftsClosed', draftsClosedNote)] : []),
    ...(ohneUnreadNote ? [listGapOfText('ohneUnread', ohneUnreadNote)] : []),
    ...(routeUnknownNote ? [listGapOfText('routeUnknown', routeUnknownNote)] : []),
    ...texts('antrag', antragNotes),
    ...texts('landAntrag', landAntragNotes),
    ...texts('treaty', treatyNotes),
    ...(withoutDraftGap ? [listGapOfText('withoutDraft', withoutDraftGap)] : []),
    /* What the list of one Land lacks; of several, the Länder it does not hold in full, each linked to its own list. */
    ...texts('coverage', coverageOfOne),
    ...(coverage
      ? [listGapOf('coverage', null, coverage.map((p): ListGapPart => (p.href ? { text: p.text, link: { href: p.href, regular: true } } : { text: p.text })))]
      : []),
    ...(stationsUnavailable ? [listGapOf('stationsUnavailable', 'unavailable', stationsUnavailableParts(stations.length > 0, statusFilter === 'closed'))] : []),
    ...(euUnavailable ? [listGapOf('euUnavailable', 'unavailable', euUnavailableParts(euUnavailable))] : []),
    ...(list.euUnknown ? [listGapOf('euUnknown', null, [euUnknownDe(list.euUnknown)])] : []),
    ...(topicUntagged
      ? [listGapOf('topicUntagged', 'notPublished', [`${topicUntagged} `, { text: TOPIC_DE.untaggedLink, link: { query: { thema: [TOPIC_NONE] } } }])]
      : []),
    ...(topicUnknownNote ? [listGapOfText('topicUnknown', topicUnknownNote)] : []),
    ...(topicsUnavailable
      ? [listGapOf('topicsUnavailable', 'unavailable', [TOPIC_DE.unavailable.before, { text: TOPIC_DE.unavailable.strong, strong: true }, TOPIC_DE.unavailable.after])]
      : []),
    ...(topicScopeNote ? [listGapOfText('topicScope', topicScopeNote)] : []),
    /* The two that leave the rows without a word otherwise: one or the other. */
    ...(chainUnlinkedPeriod
      ? [listGapOf('chainUnlinked', null, chainUnlinkedParts(stations.length > 0))]
      : stationConflict ? [listGapOf('stationConflict', null, STATION_CONFLICT_PARTS)] : []),
  ]

  return {
    // One place, the box's head, so each lead word stands once in it (25.12.2026).
    gaps: mergeListGaps([...sourceGaps, ...spanGaps, ...noteGaps]),
    euUnavailable,
    unreadStageCount,
    unreadableLaender,
    laenderFailed,
    landWithoutNumberGaps,
    landUnreadEntriesGaps,
    /* What was not read, for `/suche`, which shows of the list's sentences these alone. */
    unreadGaps: mergeListGaps([...fristGaps, ...lawsGaps, ...landLawsGaps, ...landGaps, ...landWithoutNumberGaps, ...landUnreadEntriesGaps]),
    nothingReadable,
    nothingRead,
    nothingReadDe,
    ohneSilentLaender,
    landLawsBeyondReach,
    landLawsRead,
    chainUnlinkedPeriod,
    stationsUnavailable,
    stationConflict,
    carriedOverFrom,
    topicsUnavailable,
  }
}

export type ListNotes = ReturnType<typeof listNotesOf>
