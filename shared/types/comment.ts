export interface CommentAuthor {
  id: string
  name: string | null
  image: string | null
  // True = written without signing in. The UI ignores `name` in that case and
  // composes a localized label off the id instead.
  isAnonymous?: boolean
  isAdmin?: boolean
}

export interface CommentItem {
  id: string
  parentId: string | null
  replyToId: string | null
  replyCount?: number
  likeCount: number
  hasLiked: boolean
  author: CommentAuthor
  content: string
  type: 'comment' | 'mergedPost' | 'statusChange' | 'assigneeChange' | 'milestoneChange'
  metadata?: {
    milestoneId?: string
    milestoneName?: string
    assigned?: boolean
    fromStatus?: string
    toStatus?: string
    fromAssigneeId?: string | null
    fromAssigneeName?: string | null
    toAssigneeId?: string | null
    toAssigneeName?: string | null
    [key: string]: unknown
  }
  editedAt: string | null
  createdAt: string
  translation?: {
    locale: string
    sourceLocale: string | null
    content?: string
  } | null
  children?: CommentItem[]
  mergedPost?: {
    post: {
      id: string
      slug: string
      title: string
      excerpt: string | null
      commentCount?: number
      author: CommentAuthor
    }
    comments: {
      data: CommentItem[]
      pagination: { nextCursor: string | null }
    }
  }
}
