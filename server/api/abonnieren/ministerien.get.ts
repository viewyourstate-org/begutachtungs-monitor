/**
 * GET /api/abonnieren/ministerien → the ministries `/abonnieren` offers a
 * feed for (`loadSubscribeMinistries`, the reasons there).
 */
import type { SubscribeMinistry } from '#shared/utils/subscribeMinistries'
import { loadSubscribeMinistries } from '../../utils/feedMinistries'

export default defineEventHandler(async (): Promise<{ ministries: SubscribeMinistry[] }> => ({
  ministries: await loadSubscribeMinistries(),
}))
