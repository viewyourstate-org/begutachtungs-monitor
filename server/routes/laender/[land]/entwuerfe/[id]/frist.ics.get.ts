import { landFristIcs } from '../../../../../utils/laender/fristIcs'

/** GET /laender/:land/entwuerfe/:id/frist.ics — the Frist of a Land's draft (`landFristIcs`). */
export default defineEventHandler((event) => landFristIcs(event))
