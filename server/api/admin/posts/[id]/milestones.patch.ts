import { z } from 'zod/v4'
import { contentTransaction } from '../../../../services/content-context'
import { setPostMilestone } from '../../../../services/milestones'

const bodySchema = z.object({ milestoneId: z.uuid(), assigned: z.boolean() })
export default defineEventHandler(async event => {
  const { session, orgId } = await requireOrgPermission(event, { feedlog: ['moderate'] })
  const { id } = await getValidatedRouterParams(event, z.object({ id: z.uuid() }).parse)
  const { milestoneId, assigned } = await readValidatedBody(event, bodySchema.parse)
  return contentTransaction(event, orgId, session.user.id, ctx => setPostMilestone(ctx, id, milestoneId, assigned))
})
