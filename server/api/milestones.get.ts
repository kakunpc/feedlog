import { listMilestones } from '../services/milestones'

export default defineEventHandler(event => listMilestones({ db: useDB(), orgId: event.context.orgId! }))
