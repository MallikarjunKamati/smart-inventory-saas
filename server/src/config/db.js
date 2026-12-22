import pg from 'pg'
import { env } from './env.js'
export const pool = new pg.Pool({ connectionString: env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 10 })
