/**
 * GET /api/drafts?gp&status&station&ministry&q&eu&thema → DraftsResponse.
 * Without `gp` the answer carries the Fristen that outlive a Periodenwechsel;
 * with one it is strictly that period.
 * status: open|closed|all (default all); station: a comma list of
 * begutachtung|rv|parlament|bgbl (default all); q searches title, citation,
 * ministry CODE and aliases server-side — never the ministry name. Since
 * 12.11.2026 `/entwuerfe` asks without `q` and searches the rows itself with
 * the same predicate (`shared/utils/searchHaystack.ts`); `q` stays for every
 * other caller.
 */
import type { DraftsResponse } from '#shared/types'
import { draftsAnswer } from '../../utils/parliament/draftsAnswer'

export default defineEventHandler((event): Promise<DraftsResponse> => draftsAnswer(getQuery(event)))
