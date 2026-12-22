import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { env } from '../config/env.js'
import { HttpError } from '../middleware/error.js'
import { requireAuth, requireBusiness } from '../middleware/auth.js'

const router = Router()
router.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, message: { message: 'Too many attempts. Please try again later.' } }))
const email = z.string().trim().email('Enter a valid email')
const password = z.string().min(8, 'Use at least 8 characters').max(72)
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 12) // keeps login timing the same for unknown emails
const session = (user, role, businesses) => ({
  token: jwt.sign({}, env.JWT_SECRET, { subject: user.id, expiresIn: '7d' }),
  user: { name: user.name, role },
  businesses: businesses.map(({ id, name }) => ({ id, name })),
})

router.post('/register', async (req, res) => {
  const b = z.object({ name: z.string().trim().min(1).max(80), businessName: z.string().trim().min(1).max(80), email, password }).parse(req.body)
  const hash = await bcrypt.hash(b.password, 12)
  const db = await pool.connect()
  try {
    await db.query('begin')
    const { rows: [u] } = await db.query('insert into users (name, email, password_hash) values ($1, lower($2), $3) returning id, name', [b.name, b.email, hash])
    const { rows: [biz] } = await db.query('insert into businesses (name, email) values ($1, $2) returning id, name', [b.businessName, b.email])
    await db.query("insert into memberships (user_id, business_id, role) values ($1, $2, 'Admin')", [u.id, biz.id])
    await db.query('commit')
    res.status(201).json(session(u, 'Admin', [biz]))
  } catch (e) {
    await db.query('rollback')
    if (e.code === '23505') throw new HttpError(409, 'An account with this email already exists.')
    throw e
  } finally { db.release() }
})

router.post('/login', async (req, res) => {
  const b = z.object({ email, password: z.string().min(1).max(72) }).parse(req.body)
  const { rows: [u] } = await pool.query('select id, name, password_hash from users where lower(email) = lower($1)', [b.email])
  const ok = await bcrypt.compare(b.password, u?.password_hash ?? DUMMY_HASH)
  if (!u || !ok) throw new HttpError(401, 'Invalid email or password.')
  const { rows } = await pool.query('select b.id, b.name, m.role from memberships m join businesses b on b.id = m.business_id where m.user_id = $1 order by b.created_at', [u.id])
  if (!rows.length) throw new HttpError(403, 'This account is not linked to any business.')
  res.json(session(u, rows[0].role, rows))
})

// Placeholder until email sending is added; always answers the same so it can't reveal which emails exist
router.post('/forgot-password', (req, res) => { z.object({ email }).parse(req.body); res.json({ message: 'If that email exists, a reset link will be sent.' }) })

// Quick check that the token and business checks work
router.get('/me', requireAuth, requireBusiness, (req, res) => res.json({ userId: req.user.id, business: req.business }))
export default router
