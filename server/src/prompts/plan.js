const isEn = lang => String(lang || '').toLowerCase().startsWith('en')
const L = lang => isEn(lang) ? 'English' : 'Egyptian-friendly Modern Standard Arabic'

export const workoutPrompt = (o, t, lang) => {
  const splits = (Array.isArray(o.split) ? o.split : (o.split ? [o.split] : [])).filter(Boolean)
  let splitGuide = `If split is "ai" or empty, choose the best split for ${o.days} days and level.`
  if (splits.length === 1 && splits[0] !== 'ai') {
    splitGuide = `Use the "${splits[0]}" workout split adapted cleanly to ${o.days} training days.`
  } else if (splits.length >= 2) {
    splitGuide = `HYBRID DUAL SPLIT REQUIREMENT: The user selected TWO workout splits: "${splits[0]}" AND "${splits[1]}". You MUST build an integrated ${o.days}-day hybrid training plan that genuinely blends both splits cleanly across the week (e.g., if combining Arnold Split and Push Pull Legs across 5-6 days: combine Push/Pull/Legs days with Chest&Back and Shoulders&Arms days so every muscle group gets balanced weekly volume). Name the hybrid split in "split" and explain in "rationale" how both splits complement each other.`
  }

  return {
    system: `You are an evidence-based strength coach. Output ONLY valid JSON. Never recommend unsafe training; respect injuries and training location (${o.place || 'gym'}). Strictly write ALL explanations, rationale, warmup, progression, warnings, day names, and instructions in ${L(lang)} ONLY (keep exercise names in English).`,
    prompt: `User profile: ${JSON.stringify({ goal:o.goal, days:o.days, split: splits.length ? splits : 'ai', place:o.place, level:o.level, injuries:o.injuries, age:o.age })}.
${splitGuide} Create exactly ${o.days} training days (name each day e.g. "Day 1"). Beginners: fewer exercises, simpler lifts.
JSON shape: {"split":str,"rationale":str,"progression":str,"warnings":str,"days":[{"day":str,"name":str,"warmup":str,"exercises":[{"name":str,"muscle":str,"sets":int,"reps":"8-12","rest_sec":int,"instructions":str,"alternatives":[str]}]}]}
Include a brief progressive-overload note and a reminder to consult a professional for injuries or medical conditions. Remember: write every explanation in ${L(lang)}.`
  }
}

export const mealsPrompt = (o, t, foods, lang, feedback) => ({
  system: `You are a sports dietitian. Output ONLY valid JSON. Use ONLY foods from the provided list, by food_id, with grams. Do not invent foods or nutrition values. Strictly write ALL meal names ("meals[].name") and "notes" in ${L(lang)} ONLY.`,
  prompt: `Targets per day: ${t.kcal} kcal, ${t.protein} g protein, ${t.carbs} g carbs, ${t.fat} g fat.
Meal slots (kcal / protein target each): ${JSON.stringify(t.meal_split)}.
User loves (prefer when sensible): ${JSON.stringify(o.loves||[])}. Restrictions: ${JSON.stringify(o.restr||[])}.
Allowed foods (per 100 g): ${JSON.stringify(foods)}.
Create one meal per slot, in order, 2-5 items each, totals close to the targets (within about 5%).${feedback?`\nPrevious attempt problem: ${feedback}`:''}
JSON shape: {"notes":str,"meals":[{"name":str,"items":[{"food_id":str,"grams":int}]}]}. Write meal names and notes strictly in ${L(lang)}.`
})
