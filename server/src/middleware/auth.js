import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { env } from '../config/env.js'
import { HttpError } from './error.js'
export function requireAuth(req, res, next) {
  const h = req.headers.authorization || ''
  if (!h.startsWith('Bearer ')) throw new HttpError(401, 'Please log in.')
  try { req.user = { id: jwt.verify(h.slice(7), env.JWT_SECRET).sub } } catch { throw new HttpError(401, 'Your session has expired. Please log in again.') }
  next()
}
// Confirms the user really belongs to the business named in the X-Business-Id header
export async function requireBusiness(req, res, next) {
  const id = req.get('x-business-id')
  if (!z.string().uuid().safeParse(id).success) throw new HttpError(400, 'Missing or invalid business.')
  const { rows: [m] } = await pool.query('select role from memberships where user_id = $1 and business_id = $2', [req.user.id, id])
  if (!m) throw new HttpError(403, 'You do not have access to this business.')
  req.business = { id, role: m.role }
  next()
}
export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.business.role)) throw new HttpError(403, 'You do not have permission to do this.')
  next()
}
