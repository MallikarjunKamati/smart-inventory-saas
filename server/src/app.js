import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import authRoutes from './routes/auth.routes.js'
import { errorHandler, notFound } from './middleware/error.js'
const app = express()
app.set('trust proxy', 1) // Render sits behind a proxy
app.use(helmet())
app.use(cors({ origin: env.CLIENT_URL.split(',').map((s) => s.trim()) }))
app.use(express.json({ limit: '1mb' }))
app.get('/health', (req, res) => res.json({ ok: true }))
app.use('/auth', authRoutes)
app.use(notFound)
app.use(errorHandler)
export default app
