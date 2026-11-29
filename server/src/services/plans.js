import { admin } from './db.js'
import { generateJSON } from './llm.js'
import { computeTargets, mealTotals } from './nutrition.js'
import { workoutSchema, mealsSchema } from '../schemas/plan.js'
import { workoutPrompt, mealsPrompt } from '../prompts/plan.js'

const norm = s => String(s).toLowerCase().trim()
async function ask(build, schema, tries=2){
  let feedback
  for(let i=0;i<tries;i++){
    try { const r = schema.safeParse(await generateJSON({ ...build(feedback), maxOutputTokens: 4096, timeoutMs: 25000 })); if(r.success) return r.data; feedback = r.error.issues.slice(0,3).map(x=>x.path.join('.')+': '+x.message).join('; ') }
    catch(e){ if(e.code!=='llm_json') throw e; feedback = e.message }
  }
  const e = new Error('invalid_ai_output: '+feedback); e.code='invalid_ai_output'; throw e
}

export async function generatePlans(userId, o, lang){
  const targets = computeTargets(o)
  const { data:all, error } = await admin.from('foods').select('*').is('owner', null)
  if(error || !all?.length){ const e=new Error('food table empty: run seed_foods.sql'); e.code='no_foods'; throw e }
  // Exclude disliked/allergic foods before the model ever sees them
  const banned = [...(o.dislikes||[]), ...(o.allergies||[])].map(norm).filter(Boolean)
  const foods = all.filter(f => !banned.some(b => norm(f.name_ar).includes(b) || norm(f.name_en).includes(b)))
  const byId = new Map(foods.map(f=>[f.id,f]))
  const slim = foods.map(f=>({ id:f.id, ar:f.name_ar, en:f.name_en, kcal:f.kcal, p:f.protein, c:f.carbs, f:f.fat }))

  const workout = await ask(() => workoutPrompt(o, targets, lang), workoutSchema)

  let meals, last
  for(let attempt=0; attempt<2; attempt++){
    const raw = await ask(fb => mealsPrompt(o, targets, slim, lang, fb || last), mealsSchema)
    if(raw.meals.some(m => m.items.some(i => !byId.has(i.food_id)))){ last='used a food_id not in the list'; continue }
    meals = raw.meals.map(m => ({ name:m.name, ...mealTotals(m.items, byId) }))
    const total = meals.reduce((s,m)=>s+m.totals.kcal,0)
    if(Math.abs(total-targets.kcal) <= targets.kcal*0.1) { meals = { notes:raw.notes, meals, within_target:true }; break }
    last = `totals were ${total} kcal but target is ${targets.kcal}`
    meals = { notes:raw.notes, meals, within_target:false }
  }
  if(!meals?.meals){ const e=new Error('invalid_ai_output: foods'); e.code='invalid_ai_output'; throw e }

  const day = meals.meals.reduce((s,m)=>({ kcal:s.kcal+m.totals.kcal, protein:s.protein+m.totals.protein, carbs:s.carbs+m.totals.carbs, fat:s.fat+m.totals.fat }),{kcal:0,protein:0,carbs:0,fat:0})
  await admin.from('workout_plans').update({ is_active:false }).eq('user_id', userId)
  await admin.from('nutrition_plans').update({ is_active:false }).eq('user_id', userId)
  const w = await admin.from('workout_plans').insert({ user_id:userId, plan:workout })
  const n = await admin.from('nutrition_plans').insert({ user_id:userId, plan:{ ...meals, targets, day_totals:day } })
  if(w.error || n.error){ const e=new Error('db_save_failed'); e.code='db'; throw e }
  await admin.from('profiles').update({ targets, onboarded:true }).eq('id', userId)
  return targets
}
