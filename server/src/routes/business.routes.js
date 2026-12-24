import { Router } from 'express'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { requireRole } from '../middleware/auth.js'

const router = Router()
const SHOP = `select name, coalesce(phone, '') as phone, coalesce(email, '') as email, coalesce(address, '') as address,
  coalesce(gstin, '') as gstin, coalesce(logo_url, '') as logo, coalesce(image_url, '') as image from businesses where id = $1`
const text = (max) => z.string().trim().max(max).default('')
const picture = (max) => z.string().max(max).regex(/^(data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)?$/, 'Use a PNG, JPG or WebP picture').default('')
const body = z.object({ name: z.string().trim().min(1).max(80), phone: text(30), email: text(120), address: text(300), gstin: text(30), logo: picture(500_000), image: picture(1_500_000) })

router.get('/', async (req, res) => res.json((await pool.query(SHOP, [req.business.id])).rows[0]))
router.put('/', requireRole('Admin'), async (req, res) => {
  const b = body.parse(req.body)
  await pool.query('update businesses set name = $2, phone = $3, email = $4, address = $5, gstin = $6, logo_url = nullif($7, \'\'), image_url = nullif($8, \'\') where id = $1',
    [req.business.id, b.name, b.phone, b.email, b.address, b.gstin, b.logo, b.image])
  res.json((await pool.query(SHOP, [req.business.id])).rows[0])
})
export default router
