import { z } from 'zod/v4'
import { contentTransaction } from '../../../services/content-context'
import { milestoneInput, saveMilestone } from '../../../services/milestones'

export default defineEventHandler(async event => {
  const { session, orgId } = await requireOrgPermission(event, { feedlog: ['moderate'] })
  const body = await readValidatedBody(event, milestoneInput.parse)
  const { id } = await getValidatedRouterParams(event, z.object({ id: z.uuid() }).parse)
  return contentTransaction(event, orgId, session.user.id, ctx => saveMilestone(ctx, body, id))
})
