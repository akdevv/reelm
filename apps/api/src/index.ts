import { Hono } from 'hono'
import { drizzle } from 'drizzle-orm/d1'
import { items, meta } from './schema'

const app = new Hono<{ Bindings: CloudflareBindings }>()

app.get('/', async (c) => {
  return c.json({ message: 'Welcome to the Reelm API' })
})

app.get('/api/items', async (c) => {
  return c.json(await drizzle(c.env.DB).select().from(items))
})

app.get('/api/meta', async (c) => {
  return c.json(await drizzle(c.env.DB).select().from(meta))
})

export default app
