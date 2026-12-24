import pg from 'pg'
import { env } from './env.js'
export const pool = new pg.Pool({ connectionString: env.DATABASE_URL, ssl: /@(localhost|127\.0\.0\.1)[:/]/.test(env.DATABASE_URL) ? false : { rejectUnauthorized: false }, max: 10 })
