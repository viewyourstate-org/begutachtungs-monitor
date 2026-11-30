/**
 * GET /api/zugriffe → ZugriffePayload: the page-view counts, every day
 * since counting began.
 */
import type { ZugriffePayload } from '#shared/types'
import { getZugriffe } from '../utils/zaehlung/zugriffeService'

export default defineEventHandler((): Promise<ZugriffePayload> => getZugriffe())
