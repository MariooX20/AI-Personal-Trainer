import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { admin } from '../services/db.js'
import { requireUser } from '../middleware/auth.js'
import { onboardingSchema } from '../schemas/plan.js'
import { generatePlans } from '../services/plans.js'
const r = Router()
const normLang = l => String(l || '').toLowerCase().startsWith('en') ? 'en' : 'ar'

r.post('/generate', rateLimit({ windowMs:3600_000, limit:8, keyGenerator:req=>req.headers.authorization||req.ip, validate:false }), requireUser, async (req,res)=>{
  try {
    const { data:p } = await admin.from('profiles').select('onboarding,language').eq('id', req.user.id).single()
    const parsed = onboardingSchema.safeParse(p?.onboarding)   // trust the DB, not the request body
    if(!parsed.success) return res.status(400).json({ error:'invalid_profile' })
    const reqLang = req.body?.language ? normLang(req.body.language) : normLang(p?.language)
    if (req.body?.language && p?.language !== reqLang) {
      await admin.from('profiles').update({ language: reqLang }).eq('id', req.user.id)
    }
    res.json({ targets: await generatePlans(req.user.id, parsed.data, reqLang) })
  } catch(e){ console.error('[generate]', e.code||'', e.message); res.status(e.code==='no_foods'?500:502).json({ error:e.code||'failed' }) }
})
export default r
