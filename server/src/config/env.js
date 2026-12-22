import 'dotenv/config'
import { z } from 'zod'
const parsed = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  PORT: z.coerce.number().default(5000),
}).safeParse(process.env)
if (!parsed.success) {
  console.error('Fix your .env file:\n' + parsed.error.issues.map((i) => `  ${i.path}: ${i.message}`).join('\n'))
  process.exit(1)
}
export const env = parsed.data
