/**
 * GET /api/staatsvertraege?gp= → StaatsvertraegeResponse: every treaty's
 * Vorlage of a period (`DOKTYP` „RVS": Staatsverträge and
 * Art.-15a-Vereinbarungen) with where it stands — rows of the Bund's list
 * by default and under „Staatsverträge" since 18.12.2026 (decision 3 of
 * 14.11.2026 had them under that option alone).
 *
 * `?gp=` accepts `aktuell` (the default), `vorperiode` or a period code.
 */
import type { StaatsvertraegeResponse } from '#shared/types'
import { treatiesAnswer } from '../utils/lists/periodAnswers'

export default defineEventHandler((event): Promise<StaatsvertraegeResponse> => treatiesAnswer(getQuery(event)))
