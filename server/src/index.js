import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import { requireUser } from './middleware/auth.js'
import plansRouter from './routes/plans.js'
import foodRouter from './routes/foodAssistant.js'
const app = express()
app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_ORIGIN }))
app.use(express.json({ limit: '1mb' }))
app.use('/api', rateLimit({ windowMs: 60_000, limit: 60 }))
app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.get('/api/models', requireUser, async (_req, res) => {
  const apiKey = (process.env.LLM_API_KEY || '').trim()
  if (!apiKey) return res.status(400).json({ error: 'Missing LLM_API_KEY' })
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`, {
      headers: { 'x-goog-api-key': apiKey }
    })
    const data = await r.json()
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})
app.use('/api/plans', plansRouter)
app.use('/api/food-assistant', foodRouter)

// Global unhandled error middleware
app.use((err, _req, res, _next) => {
  console.error('[Unhandled Server Error]', err)
  res.status(err.status || 500).json({ error: err.code || 'internal_error', message: err.message })
})

// LLM model set to gemini-3.8-flash with low thinking latency
app.listen(process.env.PORT || 4000, () => console.log('API on', process.env.PORT || 4000))
