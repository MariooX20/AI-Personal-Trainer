import { useEffect, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
const iso = d => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10)
const MS = ['waist','chest','arm','hips']

export default function Progress(){
  const { t } = useTranslation(); const { user } = useAuth()
  const userId = user?.id
  const [w,setW]=useState([]), [logs,setLogs]=useState([]), [f,setF]=useState({ date:iso(new Date()), weight:'', waist:'', chest:'', arm:'', hips:'' }), [msg,setMsg]=useState(''), [showAllPrs,setShowAllPrs]=useState(false)
  const load = useCallback(async()=>{ if(!userId) return
    const [a,b] = await Promise.all([
      supabase.from('weight_logs').select('*').eq('user_id',userId).order('log_date'),
      supabase.from('workout_logs').select('*').eq('user_id',userId).eq('completed',true).order('log_date',{ascending:false}).limit(60) ])
    setW(a.data||[]); setLogs(b.data||[]) },[userId])
  useEffect(()=>{ load() },[load])

  const ok = +f.weight>=30 && +f.weight<=250
  const save = async e => { e.preventDefault(); setMsg('')
    const measurements = Object.fromEntries(MS.filter(k=>+f[k]>0 && +f[k]<300).map(k=>[k,+f[k]]))
    const { error } = await supabase.from('weight_logs').upsert({ user_id:userId, log_date:f.date, weight_kg:+f.weight, measurements }, { onConflict:'user_id,log_date' })
    setMsg(error ? t('auth.err.generic') : t('pg.saved')); if(!error){ setF({ ...f, weight:'', waist:'', chest:'', arm:'', hips:'' }); load() } }

  // Compute Personal Records (PRs) handling both multi-set weight arrays and legacy single weights
  const prs = {}
  logs.forEach(l => {
    Object.entries(l.sets || {}).forEach(([ex, v]) => {
      const nums = (Array.isArray(v) ? v : [v])
        .map(x => parseFloat(x))
        .filter(n => !isNaN(n) && n > 0 && n <= 1000)
      if (!nums.length) return
      const best = Math.max(...nums)
      const prev = prs[ex]
      if (!prev || best > prev.w) {
        prs[ex] = { w: best, d: l.log_date, sets: nums }
      }
    })
  })
  const prEntries = Object.entries(prs).sort((a,b)=>b[1].w-a[1].w)
  const visiblePrs = showAllPrs ? prEntries : prEntries.slice(0, 6)

  const first = w[0]?.weight_kg, last = w.at(-1)?.weight_kg
  const inp = "w-full rounded-xl border border-line bg-ink px-3 py-2 outline-none focus:border-lime"
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black">{t('nav.progress')}</h1>
      <section className="rounded-3xl border border-line bg-coal p-6">
        <h2 className="mb-4 font-bold">{t('pg.log')}</h2>
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-2 gap-3"><label className="text-sm text-mist">{t('pg.date')}<input type="date" max={iso(new Date())} value={f.date} onChange={e=>setF({...f,date:e.target.value})} className={inp}/></label>
            <label className="text-sm text-mist">{t('pg.weight')}<input type="number" step="0.1" inputMode="decimal" value={f.weight} onChange={e=>setF({...f,weight:e.target.value})} className={inp}/></label></div>
          <div className="grid grid-cols-4 gap-2">{MS.map(k=><label key={k} className="text-xs text-mist">{t(`pg.m.${k}`)}<input type="number" inputMode="decimal" value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})} className={inp}/></label>)}</div>
          <button disabled={!ok} className="w-full rounded-full bg-lime py-3 font-bold text-ink disabled:opacity-40">{t('pg.saveBtn')}</button>
          {msg && <p role="status" className={`text-sm ${msg === t('pg.saved') ? 'text-lime' : 'text-red-400'}`}>{msg}</p>}</form></section>
      <section className="rounded-3xl border border-line bg-coal p-6">
        <h2 className="mb-1 font-bold">{t('pg.chart')}</h2>
        {w.length>1 && <p className="mb-3 text-sm text-mist" dir="ltr">{first} → {last} kg ({last-first>0?'+':''}{(last-first).toFixed(1)})</p>}
        {w.length<2 ? <p className="text-sm text-mist">{t('pg.needTwo')}</p> :
          <div dir="ltr" className="h-56"><ResponsiveContainer><LineChart data={w.map(x=>({ d:x.log_date.slice(5), kg:+x.weight_kg }))}>
            <CartesianGrid stroke="#2E3228" vertical={false}/><XAxis dataKey="d" stroke="#9AA091" fontSize={11}/><YAxis domain={['dataMin-1','dataMax+1']} stroke="#9AA091" fontSize={11} width={34}/>
            <Tooltip contentStyle={{ background:'#171914', border:'1px solid #2E3228', borderRadius:12 }}/><Line type="monotone" dataKey="kg" stroke="#C6F432" strokeWidth={2.5} dot={{ r:3 }}/></LineChart></ResponsiveContainer></div>}</section>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-3xl border border-line bg-coal p-6">
          <h2 className="mb-3 font-bold">{t('pg.prs')}</h2>
          {prEntries.length ? (
            <>
              <ul className="divide-y divide-line text-sm">
                {visiblePrs.map(([ex,v])=>(
                  <li key={ex} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate font-semibold" dir="ltr">{ex}</p>
                      <p className="text-xs text-mist" dir="ltr">
                        {v.d}{v.sets.length > 1 ? ` · ${v.sets.join(' / ')} kg` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-lime/15 px-3 py-1 text-sm font-black text-lime tabular-nums" dir="ltr">{v.w} kg</span>
                  </li>
                ))}
              </ul>
              {prEntries.length > 6 && (
                <button onClick={()=>setShowAllPrs(x=>!x)} className="mt-3 text-xs font-semibold text-lime hover:underline">
                  {showAllPrs ? t('ob.back') : t('pg.all', { n: prEntries.length })}
                </button>
              )}
            </>
          ) : <p className="text-sm text-mist">{t('pg.none')}</p>}
        </section>
        <section className="rounded-3xl border border-line bg-coal p-6"><h2 className="mb-3 font-bold">{t('pg.history')}</h2>
          {logs.length ? <ul className="divide-y divide-line text-sm">{logs.slice(0,8).map(l=><li key={l.id} className="flex justify-between py-2"><span>{(l.day_label||'').split('|')[1]||l.day_label}</span><span className="text-mist" dir="ltr">{l.log_date}</span></li>)}</ul> : <p className="text-sm text-mist">{t('pg.none')}</p>}</section></div>
    </div>)
}
