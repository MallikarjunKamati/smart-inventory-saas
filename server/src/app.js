import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import authRoutes from './routes/auth.routes.js'
import { requireAuth, requireBusiness } from './middleware/auth.js'
import business from './routes/business.routes.js'
import { categories, customers, suppliers, products } from './routes/catalog.routes.js'
import { sales, purchases } from './routes/trade.routes.js'
import { errorHandler, notFound } from './middleware/error.js'
const app = express()
app.set('trust proxy', 1) // Render sits behind a proxy
app.use(helmet())
app.use(cors({ origin: env.CLIENT_URL.split(',').map((s) => s.trim()) }))
app.use(express.json({ limit: '3mb' }))
app.get('/health', (req, res) => res.json({ ok: true }))
app.use('/auth', authRoutes)
const guard = [requireAuth, requireBusiness]
for (const [path, router] of Object.entries({ business, categories, products, customers, suppliers, sales, purchases })) app.use(`/${path}`, ...guard, router)
app.use(notFound)
app.use(errorHandler)
export default app
