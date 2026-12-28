import { contentTransaction } from '../../../services/content-context'
import { milestoneInput, saveMilestone } from '../../../services/milestones'

export default defineEventHandler(async event => {
  const { session, orgId } = await requireOrgPermission(event, { feedlog: ['moderate'] })
  const body = await readValidatedBody(event, milestoneInput.parse)
  const item = await contentTransaction(event, orgId, session.user.id, ctx => saveMilestone(ctx, body))
  setResponseStatus(event, 201)
  return item
})
