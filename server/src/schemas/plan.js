import { z } from 'zod'
export const workoutSchema = z.object({
  split: z.string(), rationale: z.string(), progression: z.string(), warnings: z.string().nullable().optional(),
  days: z.array(z.object({ day:z.string(), name:z.string(), warmup:z.string(),
    exercises: z.array(z.object({ name:z.string(), muscle:z.string(), sets:z.number().int().min(1).max(6), reps:z.string(),
      rest_sec:z.number().int().min(15).max(300), instructions:z.string(), alternatives:z.array(z.string()).min(1) })).min(3).max(9) })).min(2).max(6)
})
export const mealsSchema = z.object({
  notes: z.string(),
  meals: z.array(z.object({ name:z.string(), items: z.array(z.object({ food_id:z.string(), grams:z.number().int().min(10).max(600) })).min(2).max(6) })).min(2).max(5)
})
export const onboardingSchema = z.object({
  age:z.coerce.number().min(14).max(80), height:z.coerce.number().min(120).max(230), weight:z.coerce.number().min(30).max(250),
  goal:z.enum(['bulk','cut','recomp','general','strength']), days:z.coerce.number().min(2).max(6), meals:z.coerce.number().min(2).max(5),
  split:z.union([z.string(), z.array(z.string()).max(2)]).optional(),
}).passthrough()
