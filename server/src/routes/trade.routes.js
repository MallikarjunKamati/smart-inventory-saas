import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { requireRole } from '../middleware/auth.js'
import { HttpError } from '../middleware/error.js'
import { inTransaction } from './catalog.routes.js'

const round2 = (n) => Math.round(n * 100) / 100
const line = z.object({
  product: z.string().trim().min(1, 'Choose a product').max(120),
  quantity: z.coerce.number().int().min(1).max(1e6),
  price: z.coerce.number().min(0).max(1e9).optional(),
})
// A product is sent as an id; a plain name still works if only one product has that name
async function resolve(db, bid, ref) {
  const byId = z.string().uuid().safeParse(ref).success
  const { rows } = await db.query(`select id, price::float8 as price from products where business_id = $1 and ${byId ? 'id = $2' : 'lower(name) = lower($2)'}`, [bid, ref])
  if (rows.length > 1) throw new HttpError(400, 'Several products share that name. Pick the product from the list.')
  if (!rows[0]) throw new HttpError(400, 'Choose a product from the list.')
  return rows[0]
}

// Sales and purchases are the same flow: one transaction that saves the record, its lines, and the stock changes.
function trade({ party, partyTable, head, items, fk, partyCol, dateCol, unitCol, reason, sign, roles }) {
  const r = Router(), sale = reason === 'sale'
  const select = `select h.id, coalesce(pt.name, '') as "${party}", to_char(h.${dateCol}, 'YYYY-MM-DD') as date, h.total::float8 as total${sale ? ', h.invoice_no' : ''},
    (select coalesce(json_agg(json_build_object('product', p.name, 'category', coalesce(pc.name, ''), 'quantity', i.quantity, 'price', i.${unitCol}::float8) order by p.name), '[]'::json)
       from ${items} i join products p on p.id = i.product_id left join categories pc on pc.id = p.category_id where i.${fk} = h.id) as items
    from ${head} h left join ${partyTable} pt on pt.id = h.${partyCol} where h.business_id = $1`
  // The list screens show one row per record, so summarise the lines in "product" and "quantity"
  const shape = (row) => ({ ...row,
    product: row.items.map((i) => (i.quantity > 1 ? `${i.product} × ${i.quantity}` : i.product)).join(', '),
    quantity: row.items.reduce((a, i) => a + i.quantity, 0) })
  const body = z.object({
    [party]: z.string().trim().max(120).default(''),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
    items: z.array(line).min(1, 'Add at least one product').max(100).optional(),
    // single-product form, kept so older callers keep working
    product: z.string().trim().max(120).optional(),
    quantity: z.coerce.number().int().min(1).max(1e6).optional(),
    total: z.coerce.number().min(0).max(1e9).optional(),
  })

  r.get('/', requireRole(...roles), async (req, res) => res.json((await pool.query(`${select} order by h.${dateCol} desc, h.created_at desc`, [req.business.id])).rows.map(shape)))
  r.post('/', requireRole(...roles), async (req, res) => {
    const b = body.parse(req.body), bid = req.business.id
    const input = b.items ?? (b.product && b.quantity ? [{ product: b.product, quantity: b.quantity, price: (b.total ?? 0) / b.quantity }] : null)
    if (!input) throw new HttpError(400, 'Add at least one product.')
    const row = await inTransaction(async (db) => {
      const lines = []
      for (const l of input) { const p = await resolve(db, bid, l.product); lines.push({ id: p.id, quantity: l.quantity, price: round2(l.price ?? p.price) }) }
      const need = new Map() // total quantity wanted per product, in case a product appears on two lines
      for (const l of lines) need.set(l.id, (need.get(l.id) ?? 0) + l.quantity)
      const { rows: locked } = await db.query('select id, name, stock from products where business_id = $1 and id = any($2::uuid[]) order by id for update', [bid, [...need.keys()]])
      if (sign < 0) for (const p of locked) if (need.get(p.id) > p.stock) throw new HttpError(400, `Only ${p.stock} ${lines.length > 1 ? `of ${p.name} ` : ''}in stock.`)
      const total = b.items ? round2(lines.reduce((a, l) => a + l.price * l.quantity, 0)) : (b.total ?? 0)
      const partyId = b[party] ? (await db.query(`select id from ${partyTable} where business_id = $1 and lower(name) = lower($2)`, [bid, b[party]])).rows[0]?.id ?? null : null
      const invoiceNo = sale ? (await db.query('update businesses set next_invoice_no = next_invoice_no + 1 where id = $1 returning next_invoice_no - 1 as no', [bid])).rows[0].no : null
      const { rows: [h] } = await db.query(
        `insert into ${head} (business_id, ${partyCol}, ${dateCol}, total, created_by${sale ? ', invoice_no' : ''}) values ($1, $2, $3, $4, $5${sale ? ', $6' : ''}) returning id`,
        [bid, partyId, b.date, total, req.user.id, ...(sale ? [invoiceNo] : [])])
      for (const l of lines) await db.query(`insert into ${items} (${fk}, product_id, quantity, ${unitCol}) values ($1, $2, $3, $4)`, [h.id, l.id, l.quantity, l.price])
      for (const [pid, qty] of need) {
        await db.query('update products set stock = stock + $1 where id = $2', [sign * qty, pid])
        await db.query('insert into stock_movements (business_id, product_id, change, reason, ref_id, user_id) values ($1, $2, $3, $4, $5, $6)', [bid, pid, sign * qty, reason, h.id, req.user.id])
      }
      return shape((await db.query(`${select} and h.id = $2`, [bid, h.id])).rows[0])
    })
    res.status(201).json(row)
  })
  return r
}
export const sales = trade({ party: 'customer', partyTable: 'customers', head: 'sales', items: 'sale_items', fk: 'sale_id', partyCol: 'customer_id', dateCol: 'sale_date', unitCol: 'unit_price', reason: 'sale', sign: -1, roles: ['Admin', 'Manager', 'Employee'] })
export const purchases = trade({ party: 'supplier', partyTable: 'suppliers', head: 'purchases', items: 'purchase_items', fk: 'purchase_id', partyCol: 'supplier_id', dateCol: 'purchase_date', unitCol: 'unit_cost', reason: 'purchase', sign: 1, roles: ['Admin', 'Manager'] })
