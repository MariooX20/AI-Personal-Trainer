import { admin } from '../services/db.js'
export async function requireUser(req, res, next){
  const token = (req.headers.authorization || '').replace(/^Bearer /, '')
  if(!token) return res.status(401).json({ error:'unauthorized' })
  const { data, error } = await admin.auth.getUser(token)
  if(error || !data.user) return res.status(401).json({ error:'unauthorized' })
  req.user = data.user; next()
}
