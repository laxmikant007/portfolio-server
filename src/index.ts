import { Hono, type Context, type Next } from 'hono'
import { cors } from 'hono/cors'
import { sign, verify } from 'hono/jwt'

type Bindings = {
  DB: D1Database
  JWT_SECRET: string
  ADMIN_USERNAME: string
  ADMIN_PASSWORD: string
}

type JwtPayload = {
  username: string
  exp: number
}

type Variables = {
  jwtPayload: JwtPayload
}

type AppContext = Context<{ Bindings: Bindings; Variables: Variables }>

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>()

// ── CORS ─────────────────────────────────────────────────────
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  maxAge: 86400,
}))

// ── Auth middleware ───────────────────────────────────────────
const requireAuth = async (c: AppContext, next: Next) => {
  const auth = c.req.header('Authorization')
  if (!auth?.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized' }, 401)
  }
  try {
    const payload = await verify(auth.slice(7), c.env.JWT_SECRET, 'HS256') as JwtPayload
    c.set('jwtPayload', payload)
    await next()
  } catch {
    return c.json({ error: 'Invalid or expired token' }, 401)
  }
}

// ── Health ────────────────────────────────────────────────────
app.get('/', (c) => c.json({ status: 'ok', service: 'portfolio-api' }))

// ── Public: GET /api/projects ─────────────────────────────────
app.get('/api/projects', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, title, category, tools, description, live_url, github_url, image, display_order
     FROM projects
     WHERE is_visible = 1
     ORDER BY display_order ASC, created_at ASC`
  ).all()
  return c.json({ projects: results })
})

// ── Auth: POST /api/auth/login ────────────────────────────────
app.post('/api/auth/login', async (c) => {
  let body: { username?: string; password?: string }
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400)
  }

  const { username, password } = body
  if (!username || !password) {
    return c.json({ error: 'username and password required' }, 400)
  }
  if (username !== c.env.ADMIN_USERNAME || password !== c.env.ADMIN_PASSWORD) {
    return c.json({ error: 'Invalid credentials' }, 401)
  }

  const token = await sign(
    { username, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 },
    c.env.JWT_SECRET,
    'HS256'
  )
  return c.json({ token })
})

// ── Admin: GET /api/admin/projects ────────────────────────────
app.get('/api/admin/projects', requireAuth, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM projects ORDER BY display_order ASC, created_at ASC`
  ).all()
  return c.json({ projects: results })
})

// ── Admin: POST /api/admin/projects ───────────────────────────
app.post('/api/admin/projects', requireAuth, async (c) => {
  let body: Record<string, unknown>
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400)
  }

  const { title, category, tools } = body
  if (!title || !category || !tools) {
    return c.json({ error: 'title, category, and tools are required' }, 400)
  }

  const id = crypto.randomUUID()
  const { description = '', live_url = '', github_url = '', image = '', display_order = 0, is_visible = 1 } = body

  await c.env.DB.prepare(
    `INSERT INTO projects (id, title, category, tools, description, live_url, github_url, image, display_order, is_visible)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, title, category, tools, description, live_url, github_url, image, display_order, is_visible ? 1 : 0).run()

  return c.json({ id, message: 'Project created' }, 201)
})

// ── Admin: PUT /api/admin/projects/:id ────────────────────────
app.put('/api/admin/projects/:id', requireAuth, async (c) => {
  const id = c.req.param('id')
  let body: Record<string, unknown>
  try {
    body = await c.req.json()
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400)
  }

  const existing = await c.env.DB.prepare(`SELECT id FROM projects WHERE id = ?`).bind(id).first()
  if (!existing) return c.json({ error: 'Project not found' }, 404)

  const {
    title, category, tools,
    description = '', live_url = '', github_url = '', image = '',
    display_order = 0, is_visible = 1
  } = body

  await c.env.DB.prepare(
    `UPDATE projects SET
       title = ?, category = ?, tools = ?, description = ?,
       live_url = ?, github_url = ?, image = ?,
       display_order = ?, is_visible = ?,
       updated_at = datetime('now')
     WHERE id = ?`
  ).bind(title, category, tools, description, live_url, github_url, image,
    display_order, is_visible ? 1 : 0, id).run()

  return c.json({ message: 'Project updated' })
})

// ── Admin: PATCH /api/admin/projects/reorder ─────────────────
app.patch('/api/admin/projects/reorder', requireAuth, async (c) => {
  let body: { order?: Array<{ id: string; display_order: number }> }
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON' }, 400) }
  const { order } = body
  if (!Array.isArray(order) || order.length === 0) {
    return c.json({ error: 'order array required' }, 400)
  }
  const stmts = order.map(({ id, display_order }) =>
    c.env.DB.prepare(`UPDATE projects SET display_order = ?, updated_at = datetime('now') WHERE id = ?`).bind(display_order, id)
  )
  await c.env.DB.batch(stmts)
  return c.json({ message: 'Order updated' })
})

// ── Admin: PATCH /api/admin/projects/:id/toggle ───────────────
app.patch('/api/admin/projects/:id/toggle', requireAuth, async (c) => {
  const id = c.req.param('id')
  const existing = await c.env.DB.prepare(
    `SELECT is_visible FROM projects WHERE id = ?`
  ).bind(id).first<{ is_visible: number }>()

  if (!existing) return c.json({ error: 'Project not found' }, 404)

  const newVisible = existing.is_visible === 1 ? 0 : 1
  await c.env.DB.prepare(
    `UPDATE projects SET is_visible = ?, updated_at = datetime('now') WHERE id = ?`
  ).bind(newVisible, id).run()

  return c.json({ is_visible: newVisible === 1 })
})

// ── Admin: DELETE /api/admin/projects/:id ─────────────────────
app.delete('/api/admin/projects/:id', requireAuth, async (c) => {
  const id = c.req.param('id')
  const existing = await c.env.DB.prepare(`SELECT id FROM projects WHERE id = ?`).bind(id).first()
  if (!existing) return c.json({ error: 'Project not found' }, 404)

  await c.env.DB.prepare(`DELETE FROM projects WHERE id = ?`).bind(id).run()
  return c.json({ message: 'Project deleted' })
})

// ══════════════════════════════════════════════════════════════
//  EXPERIENCES
// ══════════════════════════════════════════════════════════════

// ── Public: GET /api/experiences ──────────────────────────────
app.get('/api/experiences', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT id, company, role, period, start_date, description, website_url, logo, display_order
     FROM experiences
     WHERE is_visible = 1
     ORDER BY display_order ASC`
  ).all()
  return c.json({ experiences: results })
})

// ── Admin: GET /api/admin/experiences ─────────────────────────
app.get('/api/admin/experiences', requireAuth, async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM experiences ORDER BY display_order ASC`
  ).all()
  return c.json({ experiences: results })
})

// ── Admin: POST /api/admin/experiences ────────────────────────
app.post('/api/admin/experiences', requireAuth, async (c) => {
  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON' }, 400) }

  const { company, role, period } = body
  if (!company || !role || !period) {
    return c.json({ error: 'company, role, and period are required' }, 400)
  }

  const id = 'exp-' + crypto.randomUUID().slice(0, 8)
  const { start_date = '', description = '', website_url = '', logo = '', display_order = 0, is_visible = 1 } = body

  await c.env.DB.prepare(
    `INSERT INTO experiences (id, company, role, period, start_date, description, website_url, logo, display_order, is_visible)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(id, company, role, period, start_date, description, website_url, logo, display_order, is_visible ? 1 : 0).run()

  return c.json({ id, message: 'Experience created' }, 201)
})

// ── Admin: PUT /api/admin/experiences/:id ─────────────────────
app.put('/api/admin/experiences/:id', requireAuth, async (c) => {
  const id = c.req.param('id')
  let body: Record<string, unknown>
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON' }, 400) }

  const existing = await c.env.DB.prepare(`SELECT id FROM experiences WHERE id = ?`).bind(id).first()
  if (!existing) return c.json({ error: 'Experience not found' }, 404)

  const {
    company, role, period,
    start_date = '', description = '', website_url = '', logo = '',
    display_order = 0, is_visible = 1
  } = body

  await c.env.DB.prepare(
    `UPDATE experiences SET
       company = ?, role = ?, period = ?, start_date = ?,
       description = ?, website_url = ?, logo = ?,
       display_order = ?, is_visible = ?,
       updated_at = datetime('now')
     WHERE id = ?`
  ).bind(company, role, period, start_date, description, website_url, logo,
    display_order, is_visible ? 1 : 0, id).run()

  return c.json({ message: 'Experience updated' })
})

// ── Admin: PATCH /api/admin/experiences/reorder ───────────────
app.patch('/api/admin/experiences/reorder', requireAuth, async (c) => {
  let body: { order?: Array<{ id: string; display_order: number }> }
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON' }, 400) }
  const { order } = body
  if (!Array.isArray(order) || order.length === 0) {
    return c.json({ error: 'order array required' }, 400)
  }
  const stmts = order.map(({ id, display_order }) =>
    c.env.DB.prepare(`UPDATE experiences SET display_order = ?, updated_at = datetime('now') WHERE id = ?`).bind(display_order, id)
  )
  await c.env.DB.batch(stmts)
  return c.json({ message: 'Order updated' })
})

// ── Admin: PATCH /api/admin/experiences/:id/toggle ────────────
app.patch('/api/admin/experiences/:id/toggle', requireAuth, async (c) => {
  const id = c.req.param('id')
  const existing = await c.env.DB.prepare(
    `SELECT is_visible FROM experiences WHERE id = ?`
  ).bind(id).first<{ is_visible: number }>()

  if (!existing) return c.json({ error: 'Experience not found' }, 404)

  const newVisible = existing.is_visible === 1 ? 0 : 1
  await c.env.DB.prepare(
    `UPDATE experiences SET is_visible = ?, updated_at = datetime('now') WHERE id = ?`
  ).bind(newVisible, id).run()

  return c.json({ is_visible: newVisible === 1 })
})

// ── Admin: DELETE /api/admin/experiences/:id ──────────────────
app.delete('/api/admin/experiences/:id', requireAuth, async (c) => {
  const id = c.req.param('id')
  const existing = await c.env.DB.prepare(`SELECT id FROM experiences WHERE id = ?`).bind(id).first()
  if (!existing) return c.json({ error: 'Experience not found' }, 404)

  await c.env.DB.prepare(`DELETE FROM experiences WHERE id = ?`).bind(id).run()
  return c.json({ message: 'Experience deleted' })
})

export default app
