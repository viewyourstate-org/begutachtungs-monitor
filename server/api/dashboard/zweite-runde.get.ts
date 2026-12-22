/**
 * GET /api/dashboard/zweite-runde → DashboardSecondRound: the items taking
 * Stellungnahmen right now (`utils/parliament/openVorlagen.ts`, which says
 * what they are and why).
 */
import type { DashboardSecondRound } from '#shared/types'
import { vorlagenAnswer } from '../../utils/parliament/openVorlagen'

export default defineEventHandler((): Promise<DashboardSecondRound> => vorlagenAnswer())
