import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { requireRole } from '../middleware/auth.js'
import { HttpError } from '../middleware/error.js'
import { inTransaction } from './catalog.routes.js'

// Sales and purchases are the same flow: one transaction that saves the record and changes stock.
// Each record currently holds one product; the item tables already allow several.
function trade({ party, partyTable, head, items, fk, partyCol, dateCol, unitCol, reason, sign, roles }) {
  const r = Router(), sale = reason === 'sale'
  const select = `select h.id, coalesce(pt.name, '') as "${party}", p.name as product, coalesce(pc.name, '') as category, i.quantity, h.total::float8 as total,
    to_char(h.${dateCol}, 'YYYY-MM-DD') as date${sale ? ', h.invoice_no' : ''}
    from ${head} h join ${items} i on i.${fk} = h.id join products p on p.id = i.product_id left join categories pc on pc.id = p.category_id
    left join ${partyTable} pt on pt.id = h.${partyCol} where h.business_id = $1`
  const body = z.object({ [party]: z.string().trim().max(120).default(''), product: z.string().trim().min(1, 'Choose a product').max(120),
    quantity: z.coerce.number().int().min(1).max(1e6), total: z.coerce.number().min(0).max(1e9), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date') })

  r.get('/', requireRole(...roles), async (req, res) => res.json((await pool.query(`${select} order by h.${dateCol} desc, h.created_at desc`, [req.business.id])).rows))
  r.post('/', requireRole(...roles), async (req, res) => {
    const b = body.parse(req.body), bid = req.business.id
    const row = await inTransaction(async (db) => {
      // The product is sent as an id; a plain name still works if only one product has that name
      const byId = z.string().uuid().safeParse(b.product).success
      const { rows: found } = await db.query(`select id, stock from products where business_id = $1 and ${byId ? 'id = $2' : 'lower(name) = lower($2)'} for update`, [bid, b.product])
      if (found.length > 1) throw new HttpError(400, 'Several products share that name. Pick the product from the list.')
      const p = found[0]
      if (!p) throw new HttpError(400, 'Choose a product from the list.')
      if (sign < 0 && p.stock < b.quantity) throw new HttpError(400, `Only ${p.stock} in stock.`)
      const partyId = b[party] ? (await db.query(`select id from ${partyTable} where business_id = $1 and lower(name) = lower($2)`, [bid, b[party]])).rows[0]?.id ?? null : null
      const invoiceNo = sale ? (await db.query('update businesses set next_invoice_no = next_invoice_no + 1 where id = $1 returning next_invoice_no - 1 as no', [bid])).rows[0].no : null
      const { rows: [h] } = await db.query(
        `insert into ${head} (business_id, ${partyCol}, ${dateCol}, total, created_by${sale ? ', invoice_no' : ''}) values ($1, $2, $3, $4, $5${sale ? ', $6' : ''}) returning id`,
        [bid, partyId, b.date, b.total, req.user.id, ...(sale ? [invoiceNo] : [])])
      await db.query(`insert into ${items} (${fk}, product_id, quantity, ${unitCol}) values ($1, $2, $3, $4)`, [h.id, p.id, b.quantity, Math.round((b.total / b.quantity) * 100) / 100])
      await db.query('update products set stock = stock + $1 where id = $2', [sign * b.quantity, p.id])
      await db.query('insert into stock_movements (business_id, product_id, change, reason, ref_id, user_id) values ($1, $2, $3, $4, $5, $6)', [bid, p.id, sign * b.quantity, reason, h.id, req.user.id])
      return (await db.query(`${select} and h.id = $2`, [bid, h.id])).rows[0]
    })
    res.status(201).json(row)
  })
  return r
}
export const sales = trade({ party: 'customer', partyTable: 'customers', head: 'sales', items: 'sale_items', fk: 'sale_id', partyCol: 'customer_id', dateCol: 'sale_date', unitCol: 'unit_price', reason: 'sale', sign: -1, roles: ['Admin', 'Manager', 'Employee'] })
export const purchases = trade({ party: 'supplier', partyTable: 'suppliers', head: 'purchases', items: 'purchase_items', fk: 'purchase_id', partyCol: 'supplier_id', dateCol: 'purchase_date', unitCol: 'unit_cost', reason: 'purchase', sign: 1, roles: ['Admin', 'Manager'] })
