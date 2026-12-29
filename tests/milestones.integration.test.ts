import assert from 'node:assert/strict'
import { test } from 'node:test'

// Use a fresh local instance with ms-admin@example.invalid in SYSTEM_ADMIN_EMAILS.
const target = process.env.MILESTONE_TEST_URL
test('multiple milestones, scoped queries, color changes and deletion', { skip: !target }, async () => {
  const { origin, hostname } = new URL(target!)
  assert.ok(['localhost', '127.0.0.1'].includes(hostname))
  let cookie = ''
  async function api(path: string, body?: unknown, method = body ? 'POST' : 'GET', expected?: number) {
    const res = await fetch(origin + '/api/' + path, {
      method, headers: { origin, cookie, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json()
    assert.ok(expected ? res.status === expected : res.ok, `${path} ${res.status} ${JSON.stringify(data)}`)
    if (path === 'auth/sign-up/email') cookie = res.headers.getSetCookie().map(v => v.split(';')[0]).join('; ')
    return data
  }
  const path = 'admin/milestones'
  const first = { name: '初期リリース対応', color: '#FF00FF' }
  await api(path, first, 'POST', 401)
  await api('auth/sign-up/email', { email: 'ms-admin@example.invalid', password: 'local-example-pass', name: 'Test Admin' })
  await api(path, { ...first, color: '#123' }, 'POST', 400)
  const a = await api(path, first)
  const b = await api(path, { name: 'var2.0', color: '#ffff00' })
  assert.equal(b.color, '#FFFF00')
  await api(path, first, 'POST', 409)
  const post = await api('posts', { title: 'Milestone matching ticket', content: 'Release draft' })
  const other = await api('posts', { title: 'Milestone other ticket', content: 'No tags' })
  const assign = (milestoneId: string, assigned = true) =>
    api(`admin/posts/${post.id}/milestones`, { milestoneId, assigned }, 'PATCH')
  await assign(a.id)
  await assign(b.id)
  assert.equal((await assign(b.id)).length, 2)
  const query = `milestone=${a.id},${b.id}`
  for (const base of ['posts', 'admin/posts']) {
    for (const url of [`${base}?${query}`, `${base}/search?q=Milestone&${query}`, `${base}?milestone=${b.id}`]) {
      const { data } = await api(url)
      assert.deepEqual(data.map((p: { id: string }) => p.id), [post.id])
      assert.equal(data[0].milestones.length, 2)
    }
  }
  assert.equal((await api('boards?' + query)).totalPostCount, 1)
  for (const base of ['posts', 'admin/posts']) {
    for (const url of [base + '?milestone=none&status=open', base + '/search?q=Milestone&milestone=none']) {
      const { data } = await api(url)
      assert.ok(data.some((p: { id: string }) => p.id === other.id))
      assert.ok(data.every((p: { id: string, milestones?: unknown[] }) => p.id !== post.id && !p.milestones?.length))
    }
  }
  const assigned = await api('admin/posts?milestone!=none')
  assert.deepEqual(assigned.data.map((p: { id: string }) => p.id), [post.id])
  assert.equal((await api('boards?milestone=none')).totalPostCount, (await api('boards')).totalPostCount - 1)
  const excluded = await api('admin/posts?milestone!=' + a.id)
  assert.ok(!excluded.data.some((p: { id: string }) => p.id === post.id))
  assert.ok(excluded.data.some((p: { id: string }) => p.id === other.id))
  await api(path + '/' + a.id, { name: 'Release', color: '#ffffff' }, 'PATCH')
  assert.equal((await assign(b.id, false))[0].color, '#FFFFFF')
  await assign(b.id, false)
  await api(path + '/' + a.id, undefined, 'DELETE')
  assert.ok((await api('posts?milestone=none')).data.some((p: { id: string }) => p.id === post.id))
  const detail = await api('posts/' + post.slug)
  assert.equal(detail.milestones?.length ?? 0, 0)
  assert.equal(detail.commentCount, 4)
  const history = await api(`posts/${post.id}/comments?sort=oldest`)
  assert.equal(history.data.length, 4)
  for (const [index, item] of history.data.entries()) {
    assert.equal(item.type, 'milestoneChange')
    assert.equal(item.author.name, 'Test Admin')
    assert.deepEqual(item.metadata, {
      milestoneId: [a.id, b.id, b.id, a.id][index],
      milestoneName: [first.name, b.name, b.name, 'Release'][index],
      assigned: index < 2,
    })
  }
  assert.equal((await api('posts/' + other.slug)).commentCount, 0)
  await api(path + '/' + b.id, undefined, 'DELETE')
})
