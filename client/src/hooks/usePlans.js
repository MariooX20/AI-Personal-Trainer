import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
const iso = d => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10)
export function weekStart(){ const d=new Date(); d.setDate(d.getDate()-((d.getDay()+6)%7)); return iso(d) }  // Monday
export default function usePlans(){
  const { user } = useAuth()
  const userId = user?.id
  const [s,setS] = useState({ loading:true, workoutId:null, workout:null, nutrition:null, logs:[], eaten:{ kcal:0, protein:0, carbs:0, fat:0 } })
  const load = useCallback(async ()=>{
    if(!userId) return
    const q = t => supabase.from(t).select('*').eq('user_id', userId)
    const [w,n,l,f] = await Promise.all([
      q('workout_plans').eq('is_active',true).order('created_at',{ascending:false}).limit(1),
      q('nutrition_plans').eq('is_active',true).order('created_at',{ascending:false}).limit(1),
      q('workout_logs').gte('log_date', weekStart()).eq('completed',true),
      q('food_log').eq('log_date', iso(new Date())) ])
    const eaten = (f.data||[]).reduce((a,r)=>({ kcal:a.kcal+ +r.kcal, protein:a.protein+ +r.protein, carbs:a.carbs+ +r.carbs, fat:a.fat+ +r.fat }), { kcal:0, protein:0, carbs:0, fat:0 })
    setS({ loading:false, workoutId:w.data?.[0]?.id ?? null, workout:w.data?.[0]?.plan ?? null, nutrition:n.data?.[0]?.plan ?? null, logs:l.data||[], eaten })
  },[userId])
  useEffect(()=>{ load() },[load])

  const saveSchedule = async schedule => {
    if (!s.workoutId || !s.workout || !userId) return { error: 'no_plan' }
    const updatedPlan = { ...s.workout, schedule }
    setS(prev => ({ ...prev, workout: updatedPlan }))
    const { error } = await supabase
      .from('workout_plans')
      .update({ plan: updatedPlan })
      .eq('id', s.workoutId)
      .eq('user_id', userId)
    if (error) {
      console.error('Failed to save weekly schedule:', error)
      await load()
      return { error }
    }
    return { error: null }
  }

  return { ...s, reload:load, saveSchedule }
}
