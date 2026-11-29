// Deterministic targets (Mifflin-St Jeor) with safety limits. The LLM never decides these numbers.
const MEAL_SPLIT = { 2:[.5,.5], 3:[.3,.4,.3], 4:[.25,.3,.25,.2], 5:[.22,.12,.3,.12,.24] }
export function computeTargets(o){
  const w=+o.weight, h=+o.height, a=+o.age
  const offset = o.gender==='male' ? 5 : o.gender==='female' ? -161 : -78
  const bmr = 10*w + 6.25*h - 5*a + offset
  const tdee = Math.round(bmr * (1.2 + 0.075*(+o.days || 3)))
  const adj = { bulk:.10, cut:-.18, recomp:0, general:0, strength:.05 }[o.goal] ?? 0
  const floor = o.gender==='female' ? 1200 : 1500
  const kcalGoal = Math.max(Math.round(tdee*(1+adj)/10)*10, floor)
  const protein = Math.round(w * ({ cut:2.2, bulk:1.8, recomp:2.0, strength:1.8, general:1.6 }[o.goal] ?? 1.6))
  const fat = Math.max(Math.round(w*0.9), Math.round(kcalGoal*0.2/9))
  const carbs = Math.max(Math.round((kcalGoal - protein*4 - fat*9)/4), 100)
  const kcal = Math.round((protein*4 + carbs*4 + fat*9)/10)*10
  const n = Math.min(Math.max(+o.meals || 3, 2), 5)
  return { bmr:Math.round(bmr), maintenance:tdee, kcal, delta:kcal-tdee, protein, carbs, fat,
    meal_split: MEAL_SPLIT[n].map(p=>({ kcal:Math.round(kcal*p), protein:Math.round(protein*p) })) }
}
export function mealTotals(items, foodsById){
  const t = { kcal:0, protein:0, carbs:0, fat:0 }
  const out = items.map(i=>{ const f=foodsById.get(i.food_id), k=i.grams/100
    const row = { food_id:i.food_id, name_ar:f.name_ar, name_en:f.name_en, grams:i.grams,
      kcal:Math.round(f.kcal*k), protein:+(f.protein*k).toFixed(1), carbs:+(f.carbs*k).toFixed(1), fat:+(f.fat*k).toFixed(1) }
    for(const x of Object.keys(t)) t[x]+=row[x]; return row })
  for(const x of Object.keys(t)) t[x]=Math.round(t[x])
  return { items:out, totals:t }
}
