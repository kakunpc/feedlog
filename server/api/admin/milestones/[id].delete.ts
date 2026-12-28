import { z } from 'zod/v4'
import { contentTransaction } from '../../../services/content-context'
import { deleteMilestone } from '../../../services/milestones'

export default defineEventHandler(async event => {
  const { session, orgId } = await requireOrgPermission(event, { feedlog: ['moderate'] })
  const { id } = await getValidatedRouterParams(event, z.object({ id: z.uuid() }).parse)
  return contentTransaction(event, orgId, session.user.id, ctx => deleteMilestone(ctx, id))
})
