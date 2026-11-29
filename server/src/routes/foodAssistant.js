import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { requireUser } from '../middleware/auth.js'
import { admin } from '../services/db.js'
import { parseFoodMessage } from '../services/foodAssistant.js'
const r = Router()
r.post('/parse', rateLimit({ windowMs: 3600_000, limit: 60, keyGenerator: req => req.headers.authorization || req.ip, validate: false }), requireUser, async (req, res) => {
  const { message, date, history } = req.body || {}
  if (typeof message !== 'string' || !message.trim() || message.length > 500 || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return res.status(400).json({ error: 'bad_request' })
  try {
    const { data: p } = await admin.from('profiles').select('language').eq('id', req.user.id).single()
    const cleanHistory = Array.isArray(history)
      ? history.slice(-8).filter(h => h && typeof h.content === 'string' && (h.role === 'user' || h.role === 'assistant'))
      : []
    res.json(await parseFoodMessage(req.user.id, message.trim(), date, p?.language || 'ar', cleanHistory))
  } catch (e) {
    console.error('[food]', e.code || '', e.message);
    res.status(502).json({ error: e.code || 'failed', details: e.message })
  }
})
export default r
