import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { requireRole } from '../middleware/auth.js'
import { HttpError } from '../middleware/error.js'

const ANY = ['Admin', 'Manager', 'Employee'], MANAGERS = ['Admin', 'Manager']
const idOf = (req) => z.string().uuid('Invalid id').parse(req.params.id)
const duplicate = (e, message = 'That name already exists.') => { if (e.code === '23505') throw new HttpError(409, message); throw e }

// Categories, customers and suppliers share the same simple shape
function simple(table, fields, writeRoles) {
  const r = Router(), cols = fields.join(', ')
  const schema = z.object(Object.fromEntries(fields.map((f) => [f, f === 'name' ? z.string().trim().min(1).max(120) : z.string().trim().max(120).default('')])))
  r.get('/', async (req, res) => res.json((await pool.query(`select id, ${cols} from ${table} where business_id = $1 order by lower(name)`, [req.business.id])).rows))
  r.post('/', requireRole(...writeRoles), async (req, res) => {
    const b = schema.parse(req.body)
    try {
      const { rows: [row] } = await pool.query(`insert into ${table} (business_id, ${cols}) values ($1, ${fields.map((_, i) => `$${i + 2}`)}) returning id, ${cols}`, [req.business.id, ...fields.map((f) => b[f])])
      res.status(201).json(row)
    } catch (e) { duplicate(e) }
  })
  r.put('/:id', requireRole(...writeRoles), async (req, res) => {
    const b = schema.parse(req.body)
    try {
      const { rows: [row] } = await pool.query(`update ${table} set ${fields.map((f, i) => `${f} = $${i + 3}`)} where id = $1 and business_id = $2 returning id, ${cols}`, [idOf(req), req.business.id, ...fields.map((f) => b[f])])
      if (!row) throw new HttpError(404, 'Not found.')
      res.json(row)
    } catch (e) { duplicate(e) }
  })
  r.delete('/:id', requireRole(...MANAGERS), async (req, res) => {
    const { rowCount } = await pool.query(`delete from ${table} where id = $1 and business_id = $2`, [idOf(req), req.business.id])
    if (!rowCount) throw new HttpError(404, 'Not found.')
    res.status(204).end()
  })
  return r
}
export const categories = simple('categories', ['name'], MANAGERS)
export const customers = simple('customers', ['name', 'phone', 'email'], ANY)
export const suppliers = simple('suppliers', ['name', 'phone', 'email'], MANAGERS)

// Products: every stock change is also written to the stock_movements ledger
export const products = Router()
const PRODUCT = `select p.id, p.name, coalesce(c.name, '') as category, p.price::float8 as price, p.stock, p.reorder, coalesce(p.image_url, '') as image
  from products p left join categories c on c.id = p.category_id where p.business_id = $1`
const productBody = z.object({ name: z.string().trim().min(1).max(120), category: z.string().trim().max(120).default(''),
  price: z.coerce.number().min(0).max(1e9), stock: z.coerce.number().int().min(0).max(1e9), reorder: z.coerce.number().int().min(0).max(1e9),
  image: z.string().max(150_000).regex(/^(data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)?$/, 'Use a PNG, JPG or WebP picture').default('') })
async function categoryId(db, businessId, name) {
  if (!name) return null
  const { rows: [c] } = await db.query('select id from categories where business_id = $1 and lower(name) = lower($2)', [businessId, name])
  if (!c) throw new HttpError(400, 'Choose a category from the list.')
  return c.id
}
async function inTransaction(fn) {
  const db = await pool.connect()
  try { await db.query('begin'); const out = await fn(db); await db.query('commit'); return out }
  catch (e) { await db.query('rollback'); throw e } finally { db.release() }
}
const moveStock = (db, req, productId, change) => change && db.query(
  "insert into stock_movements (business_id, product_id, change, reason, user_id) values ($1, $2, $3, 'adjustment', $4)", [req.business.id, productId, change, req.user.id])

products.get('/', async (req, res) => res.json((await pool.query(PRODUCT + ' order by lower(p.name)', [req.business.id])).rows))
products.post('/', requireRole(...ANY), async (req, res) => {
  const b = productBody.parse(req.body)
  try {
    const row = await inTransaction(async (db) => {
      const { rows: [p] } = await db.query(`insert into products (business_id, category_id, name, price, stock, reorder, image_url) values ($1, $2, $3, $4, $5, $6, nullif($7, '')) returning id`,
        [req.business.id, await categoryId(db, req.business.id, b.category), b.name, b.price, b.stock, b.reorder, b.image])
      await moveStock(db, req, p.id, b.stock)
      return (await db.query(PRODUCT + ' and p.id = $2', [req.business.id, p.id])).rows[0]
    })
    res.status(201).json(row)
  } catch (e) { duplicate(e, 'That product already exists in this category.') }
})
products.put('/:id', requireRole(...ANY), async (req, res) => {
  const b = productBody.parse(req.body), id = idOf(req)
  try {
    const row = await inTransaction(async (db) => {
      const { rows: [old] } = await db.query('select stock from products where id = $1 and business_id = $2 for update', [id, req.business.id])
      if (!old) throw new HttpError(404, 'Not found.')
      await db.query(`update products set category_id = $3, name = $4, price = $5, stock = $6, reorder = $7, image_url = nullif($8, '') where id = $1 and business_id = $2`,
        [id, req.business.id, await categoryId(db, req.business.id, b.category), b.name, b.price, b.stock, b.reorder, b.image])
      await moveStock(db, req, id, b.stock - old.stock)
      return (await db.query(PRODUCT + ' and p.id = $2', [req.business.id, id])).rows[0]
    })
    res.json(row)
  } catch (e) { duplicate(e, 'That product already exists in this category.') }
})
products.delete('/:id', requireRole(...MANAGERS), async (req, res) => {
  try {
    const { rowCount } = await pool.query('delete from products where id = $1 and business_id = $2', [idOf(req), req.business.id])
    if (!rowCount) throw new HttpError(404, 'Not found.')
    res.status(204).end()
  } catch (e) { if (e.code === '23503') throw new HttpError(409, "This product has sales or purchases, so it can't be deleted."); throw e }
})
export { inTransaction }
