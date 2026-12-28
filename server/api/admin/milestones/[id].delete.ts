import { and, eq } from 'drizzle-orm'
import { z } from 'zod/v4'
import { milestone } from '../../../db/schemas'

export default defineEventHandler(async event => {
  const { orgId } = await requireOrgPermission(event, { feedlog: ['moderate'] })
  const { id } = await getValidatedRouterParams(event, z.object({ id: z.uuid() }).parse)
  const [removed] = await useDB().delete(milestone)
    .where(and(eq(milestone.orgId, orgId), eq(milestone.id, id))).returning({ id: milestone.id })
  if (!removed) throw createError({ statusCode: 404, message: 'Milestone not found' })
  return removed
})
