import { z } from 'zod'
import { admin } from './db.js'
import { generateJSON } from './llm.js'
import { mealTotals } from './nutrition.js'
import { foodSystem, foodPrompt } from '../prompts/food.js'
const schema = z.object({
  intent: z.preprocess(v => String(v || 'question').toLowerCase().trim(), z.enum(['log','suggest','question'])),
  meal: z.preprocess(v => v ? String(v).toLowerCase().trim() : null, z.enum(['breakfast','lunch','dinner','snacks']).nullish()),
  items: z.array(z.object({
    food_id: z.string().nullish(),
    name: z.string().nullish(),
    name_ar: z.string().nullish(),
    name_en: z.string().nullish(),
    grams: z.coerce.number().positive().max(5000).nullish(),
    kcal: z.coerce.number().min(0).nullish(),
    protein: z.coerce.number().min(0).nullish(),
    carbs: z.coerce.number().min(0).nullish(),
    fat: z.coerce.number().min(0).nullish()
  })).nullish().transform(v => v || []),
  reply: z.string(),
  needs_clarification: z.boolean().nullish().transform(v => Boolean(v))
})
const sum = rows => rows.reduce((a,r)=>({ kcal:a.kcal+ +r.kcal, protein:a.protein+ +r.protein, carbs:a.carbs+ +r.carbs, fat:a.fat+ +r.fat }),{kcal:0,protein:0,carbs:0,fat:0})

export async function parseFoodMessage(userId, message, date, lang, history = []){
  let convHistory = history
  if (!convHistory || convHistory.length === 0) {
    const { data: past } = await admin
      .from('chat_messages')
      .select('role, content')
      .eq('user_id', userId)
      .eq('channel', 'food')
      .order('created_at', { ascending: false })
      .limit(6)
    convHistory = past && past.length > 0 ? past.reverse() : []
  }

  const [{ data:foods }, { data:prof }, { data:logged }] = await Promise.all([
    admin.from('foods').select('*').or(`owner.is.null,owner.eq.${userId}`),
    admin.from('profiles').select('targets').eq('id', userId).single(),
    admin.from('food_log').select('kcal,protein,carbs,fat').eq('user_id', userId).eq('log_date', date) ])
  const byId = new Map((foods||[]).map(f=>[f.id,f]))
  const t = prof?.targets, eaten = sum(logged||[])
  const ctx = { targets: t ? { kcal:t.kcal, protein:t.protein, carbs:t.carbs, fat:t.fat } : null, eaten,
    remaining: t ? { kcal:t.kcal-eaten.kcal, protein:t.protein-eaten.protein, carbs:t.carbs-eaten.carbs, fat:t.fat-eaten.fat } : null }
  const slim = (foods||[]).map(f=>({ id:f.id, ar:f.name_ar, en:f.name_en, kcal:f.kcal, p:f.protein, c:f.carbs, f:f.fat, serving_g:f.serving_g }))

  let out, err
  for(let i=0;i<2 && !out;i++){
    const r = schema.safeParse(await generateJSON({ system:foodSystem(lang), prompt: foodPrompt(message, ctx, slim, convHistory) + (err?`\nFix this problem: ${err}`:'') }))
    if(r.success) out = r.data; else err = r.error.issues[0]?.message
  }
  if(!out){ const e=new Error('invalid_ai_output'); e.code='invalid_ai_output'; throw e }

  const vague = out.items.some(i => i.grams == null)
  const validItems = out.items.filter(i => i.grams != null && i.grams > 0)
  const showCard = out.intent !== 'question' && !vague && !out.needs_clarification && validItems.length > 0

  let items = []
  let totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 }

  if (showCard) {
    items = validItems.map(i => {
      if (i.food_id && byId.has(i.food_id)) {
        // Verified database food
        const f = byId.get(i.food_id)
        const k = i.grams / 100
        const row = {
          food_id: i.food_id,
          name_ar: f.name_ar,
          name_en: f.name_en,
          grams: Math.round(i.grams),
          kcal: Math.round(f.kcal * k),
          protein: Number((f.protein * k).toFixed(1)),
          carbs: Number((f.carbs * k).toFixed(1)),
          fat: Number((f.fat * k).toFixed(1))
        }
        totals.kcal += row.kcal
        totals.protein += row.protein
        totals.carbs += row.carbs
        totals.fat += row.fat
        return row
      } else {
        // Unlisted food: AI estimated nutritional values
        const name_ar = i.name_ar || i.name || 'طعام'
        const name_en = i.name_en || i.name || 'Food'
        const row = {
          food_id: null,
          name_ar,
          name_en,
          grams: Math.round(i.grams),
          kcal: Math.round(Number(i.kcal) || 0),
          protein: Number((Number(i.protein) || 0).toFixed(1)),
          carbs: Number((Number(i.carbs) || 0).toFixed(1)),
          fat: Number((Number(i.fat) || 0).toFixed(1))
        }
        totals.kcal += row.kcal
        totals.protein += row.protein
        totals.carbs += row.carbs
        totals.fat += row.fat
        return row
      }
    })

    totals = {
      kcal: Math.round(totals.kcal),
      protein: Number(totals.protein.toFixed(1)),
      carbs: Number(totals.carbs.toFixed(1)),
      fat: Number(totals.fat.toFixed(1))
    }
  }

  const unmatched = []
  await admin.from('chat_messages').insert([{ user_id:userId, channel:'food', role:'user', content:message }, { user_id:userId, channel:'food', role:'assistant', content:out.reply }])
  return { intent:out.intent, meal:out.meal ?? null, reply:out.reply, unmatched, items, totals: showCard ? totals : null }
}
