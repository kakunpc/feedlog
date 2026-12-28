import { and, asc, eq, inArray, ne } from 'drizzle-orm'
import { z } from 'zod/v4'
import { milestone, postMilestone } from '../db/schemas'
import { contentError, type ContentContext, type ContentReader, requireModerator } from './content-context'
import { lockFeedback } from './feedback-lock'
import { feedbackRecord } from './feedback'

export const milestoneInput = z.object({
  name: z.string().trim().min(1).max(80),
  color: z.string().regex(/^#[0-9a-f]{6}$/i).toUpperCase(),
})

const fields = { id: milestone.id, name: milestone.name, color: milestone.color }
export function listMilestones({ db, orgId }: ContentReader) {
  return db.select(fields).from(milestone).where(eq(milestone.orgId, orgId)).orderBy(asc(milestone.name))
}

export async function milestonesByPost({ db, orgId }: ContentReader, posts: { id: string }[]) {
  const result = new Map<string, Milestone[]>()
  if (!posts.length) return result
  const rows = await db.select({ postId: postMilestone.postId, ...fields }).from(postMilestone)
    .innerJoin(milestone, eq(milestone.id, postMilestone.milestoneId))
    .where(and(eq(milestone.orgId, orgId), inArray(postMilestone.postId, posts.map(p => p.id))))
    .orderBy(asc(milestone.name))
  for (const { postId, ...item } of rows) {
    const group = result.get(postId) ?? []
    group.push(item)
    result.set(postId, group)
  }
  return result
}

export async function saveMilestone(ctx: ContentContext, input: z.infer<typeof milestoneInput>, id?: string) {
  requireModerator(ctx)
  await lockFeedback(ctx)
  const scope = eq(milestone.orgId, ctx.orgId)
  const [duplicate] = await ctx.db.select({ id: milestone.id }).from(milestone)
    .where(and(scope, eq(milestone.name, input.name), id ? ne(milestone.id, id) : undefined))
  if (duplicate) throw contentError(409, 'Milestone name already exists')
  const [item] = id
    ? await ctx.db.update(milestone).set(input).where(and(scope, eq(milestone.id, id))).returning(fields)
    : await ctx.db.insert(milestone).values({ ...input, orgId: ctx.orgId }).returning(fields)
  if (!item) throw contentError(404, 'Milestone not found')
  return item
}

export async function setPostMilestone(ctx: ContentContext, postId: string, milestoneId: string, assigned: boolean) {
  requireModerator(ctx)
  await lockFeedback(ctx)
  await feedbackRecord(ctx, postId)
  const [item] = await ctx.db.select(fields).from(milestone)
    .where(and(eq(milestone.orgId, ctx.orgId), eq(milestone.id, milestoneId))).for('share')
  if (!item) throw contentError(404, 'Milestone not found')
  if (assigned) await ctx.db.insert(postMilestone).values({ postId, milestoneId }).onConflictDoNothing()
  else await ctx.db.delete(postMilestone).where(and(eq(postMilestone.postId, postId), eq(postMilestone.milestoneId, milestoneId)))
  return (await milestonesByPost(ctx, [{ id: postId }])).get(postId) ?? []
}
