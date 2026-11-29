import { useEffect, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import FoodAssistant from '../components/FoodAssistant'
import { Sparkles, ChevronLeft, ChevronRight, Plus, Trash2, Copy, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import MacroRing from '../components/ui/MacroRing'
import Bar from '../components/ui/Bar'

const MEALS = ['breakfast','lunch','dinner','snacks']
const iso = d => new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10)
const shift = (s,n) => { const d = new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return iso(d) }
const sum = rows => rows.reduce((a,r)=>({ kcal:a.kcal+ +r.kcal, protein:a.protein+ +r.protein, carbs:a.carbs+ +r.carbs, fat:a.fat+ +r.fat }), { kcal:0, protein:0, carbs:0, fat:0 })
const r1 = n => Math.round(n*10)/10

function AddFood({ meal, date, onClose, onAdded }){
  const { t, i18n } = useTranslation(); const { user } = useAuth(); const ar = !(i18n.language || '').startsWith('en')
  const [tab,setTab]=useState('search'), [q,setQ]=useState(''), [foods,setFoods]=useState([]), [sel,setSel]=useState(null)
  const [qty,setQty]=useState(100), [unit,setUnit]=useState('g'), [plan,setPlan]=useState([]), [recent,setRecent]=useState([])
  const [c,setC]=useState({ name:'', quantity:'', unit:'g', kcal:'', protein:'', carbs:'', fat:'' }), [busy,setBusy]=useState(false)
  const nm = f => ar ? f.name_ar : f.name_en

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(()=>{ const s=q.replace(/[,()%*]/g,'').trim()
    let b = supabase.from('foods').select('*').limit(25)
    if(s) b = b.or(`name_ar.ilike.%${s}%,name_en.ilike.%${s}%`)
    b.then(({data})=>setFoods(data||[])) },[q])
  useEffect(()=>{
    if(!user?.id) return
    supabase.from('nutrition_plans').select('plan').eq('user_id',user.id).eq('is_active',true).order('created_at',{ascending:false}).limit(1)
      .then(({data})=>setPlan((data?.[0]?.plan.meals||[]).flatMap(m=>m.items.map(i=>({ ...i, from:m.name })))))
    supabase.from('food_log').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(40)
      .then(({data})=>{ const seen=new Set(); setRecent((data||[]).filter(r=>{ const k=`${r.name}|${r.quantity}|${r.unit}`; return seen.has(k)?false:seen.add(k) }).slice(0,12)) }) },[user?.id])

  const insert = async row => { setBusy(true)
    const { error } = await supabase.from('food_log').insert({ user_id:user.id, log_date:date, meal, ...row })
    setBusy(false); if(!error) onAdded() }
  const grams = sel ? (unit==='g'||unit==='ml' ? +qty : +qty*sel.serving_g) : 0
  const calc = sel && grams>0 ? { kcal:Math.round(sel.kcal*grams/100), protein:r1(sel.protein*grams/100), carbs:r1(sel.carbs*grams/100), fat:r1(sel.fat*grams/100) } : null
  const pickFood = f => { setSel(f); setQty(100); setUnit('g') }
  const validCustom = c.name.trim() && +c.quantity>0 && ['kcal','protein','carbs','fat'].every(k=>c[k]!=='' && +c[k]>=0) && +c.kcal<=5000
  const Row = ({ onClick, title, sub, right }) => (
    <li><button onClick={onClick} disabled={busy} className="flex w-full items-center justify-between gap-3 py-3 text-start hover:text-lime">
      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-mist">{sub}</span></span><span className="text-xs text-mist" dir="ltr">{right}</span></button></li>)

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-30 grid place-items-end bg-black/70 sm:place-items-center" onClick={onClose}>
      <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-coal p-5 sm:rounded-3xl" onClick={e=>e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h2 className="font-bold">{t('tr.addTo')} {t(`tr.m.${meal}`)}</h2><button onClick={onClose} aria-label="close"><X size={20}/></button></div>
        <div className="mb-4 flex gap-2 overflow-x-auto">{['search','plan','recent','custom'].map(k=>(
          <button key={k} onClick={()=>{setTab(k);setSel(null)}} aria-pressed={tab===k} className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${tab===k?'border-lime bg-lime font-bold text-ink':'border-line text-mist'}`}>{t(`tr.tab.${k}`)}</button>))}</div>

        {tab==='search' && !sel && <>
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder={t('tr.search')} className="mb-2 w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-lime"/>
          <ul className="divide-y divide-line">{foods.map(f=><Row key={f.id} onClick={()=>pickFood(f)} title={nm(f)} sub={`${f.verified?'':t('tr.unverified')}`} right={`${f.kcal} kcal/100g`}/>)}</ul>
          {!foods.length && <p className="py-4 text-sm text-mist">{t('tr.none')}</p>}</>}
        {tab==='search' && sel && <div className="space-y-4">
          <p className="font-bold">{nm(sel)}</p>
          <div className="flex gap-3"><input type="number" min="0" inputMode="decimal" value={qty} onChange={e=>setQty(e.target.value)} aria-label={t('tr.qty')} className="w-28 rounded-xl border border-line bg-ink px-3 py-2 outline-none focus:border-lime"/>
            <select value={unit} onChange={e=>setUnit(e.target.value)} className="rounded-xl border border-line bg-ink px-3 py-2">
              {['g','ml',...(sel.serving_g?['piece','serving']:[])].map(u=><option key={u} value={u}>{t(`tr.u.${u}`)}</option>)}</select></div>
          {calc && <p className="text-sm text-mist" dir="ltr">{calc.kcal} kcal · P {calc.protein} · C {calc.carbs} · F {calc.fat}</p>}
          <div className="flex gap-3"><button onClick={()=>setSel(null)} className="rounded-full border border-line px-5 py-2">{t('ob.back')}</button>
            <button disabled={!calc||busy||+qty>5000} onClick={()=>insert({ food_id:sel.id, name:nm(sel), quantity:+qty, unit, ...calc })} className="flex-1 rounded-full bg-lime py-2 font-bold text-ink disabled:opacity-40">{t('tr.add')}</button></div></div>}

        {tab==='plan' && <ul className="divide-y divide-line">{plan.map((i,k)=><Row key={k} onClick={()=>insert({ food_id:i.food_id, name:ar?i.name_ar:i.name_en, quantity:i.grams, unit:'g', kcal:i.kcal, protein:i.protein, carbs:i.carbs, fat:i.fat })} title={ar?i.name_ar:i.name_en} sub={`${i.from} · ${i.grams} g`} right={`${i.kcal} kcal`}/>)}
          {!plan.length && <p className="py-4 text-sm text-mist">{t('tr.none')}</p>}</ul>}
        {tab==='recent' && <ul className="divide-y divide-line">{recent.map(r=><Row key={r.id} onClick={()=>insert({ food_id:r.food_id, name:r.name, quantity:r.quantity, unit:r.unit, kcal:r.kcal, protein:r.protein, carbs:r.carbs, fat:r.fat })} title={r.name} sub={`${r.quantity} ${t(`tr.u.${r.unit}`)}`} right={`${r.kcal} kcal`}/>)}
          {!recent.length && <p className="py-4 text-sm text-mist">{t('tr.none')}</p>}</ul>}
        {tab==='custom' && <div className="space-y-3">
          <p className="rounded-xl bg-slab p-3 text-xs leading-5 text-mist">{t('tr.customNote')}</p>
          <input value={c.name} onChange={e=>setC({...c,name:e.target.value})} placeholder={t('tr.name')} className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-lime"/>
          <div className="flex gap-3"><input type="number" min="0" value={c.quantity} onChange={e=>setC({...c,quantity:e.target.value})} placeholder={t('tr.qty')} className="w-28 rounded-xl border border-line bg-ink px-3 py-2"/>
            <select value={c.unit} onChange={e=>setC({...c,unit:e.target.value})} className="rounded-xl border border-line bg-ink px-3 py-2">{['g','ml','piece','serving'].map(u=><option key={u} value={u}>{t(`tr.u.${u}`)}</option>)}</select></div>
          <div className="grid grid-cols-4 gap-2">{['kcal','protein','carbs','fat'].map(k=><input key={k} type="number" min="0" value={c[k]} onChange={e=>setC({...c,[k]:e.target.value})} placeholder={t(`tr.f.${k}`)} aria-label={t(`tr.f.${k}`)} className="rounded-xl border border-line bg-ink px-2 py-2 text-sm"/>)}</div>
          <button disabled={!validCustom||busy} onClick={()=>insert({ food_id:null, name:c.name.trim(), quantity:+c.quantity, unit:c.unit, kcal:+c.kcal, protein:+c.protein, carbs:+c.carbs, fat:+c.fat })} className="w-full rounded-full bg-lime py-3 font-bold text-ink disabled:opacity-40">{t('tr.add')}</button></div>}
      </div>
    </div>)
}

export default function Tracker(){
  const { t } = useTranslation(); const { user, profile } = useAuth()
  const userId = user?.id
  const today = iso(new Date()); const [date,setDate]=useState(today), [rows,setRows]=useState([]), [ai,setAi]=useState(false), [adding,setAdding]=useState(null), [msg,setMsg]=useState(''), [copying,setCopying]=useState(false)
  const load = useCallback(()=>{ if(userId) supabase.from('food_log').select('*').eq('user_id',userId).eq('log_date',date).order('created_at').then(({data})=>setRows(data||[])) },[userId,date])
  useEffect(()=>{ load() },[load])
  const tg = profile?.targets, eaten = sum(rows)

  const del = async id => { await supabase.from('food_log').delete().eq('id',id); load() }
  const setQty = async (row, v) => { const n=+v; if(!(n>0) || n>5000 || !row.quantity || n===+row.quantity) return; const k=n/row.quantity
    await supabase.from('food_log').update({ quantity:n, kcal:Math.round(row.kcal*k), protein:Number((row.protein*k).toFixed(1)), carbs:Number((row.carbs*k).toFixed(1)), fat:Number((row.fat*k).toFixed(1)) }).eq('id',row.id); load() }
  const copyPrev = async meal => {
    if(copying || !userId) return
    setMsg(''); setCopying(true)
    try {
      const { data } = await supabase.from('food_log').select('*').eq('user_id',userId).eq('meal',meal).lt('log_date',date).order('log_date',{ascending:false}).limit(40)
      const day = data?.[0]?.log_date; const src = (data||[]).filter(r=>r.log_date===day)
      if(!src.length){ setMsg(t('tr.nothingToCopy')); return }
      await supabase.from('food_log').insert(src.map(r=>({ user_id:userId, log_date:date, meal, food_id:r.food_id, name:r.name, quantity:r.quantity, unit:r.unit, kcal:r.kcal, protein:r.protein, carbs:r.carbs, fat:r.fat })))
      load()
    } finally { setCopying(false) }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">{t('nav.tracker')}</h1>
        <div className="flex items-center gap-2"><button onClick={()=>setAi(true)} className="me-2 inline-flex items-center gap-1 rounded-full border border-lime px-3 py-1.5 text-sm text-lime"><Sparkles size={15}/>AI</button><button onClick={()=>setDate(shift(date,-1))} aria-label="prev" className="rounded-full border border-line p-2"><ChevronLeft size={18} className="rtl:rotate-180"/></button>
          <span className="min-w-24 text-center text-sm" dir="ltr">{date===today?t('tr.today'):date}</span>
          <button disabled={date>=today} onClick={()=>setDate(shift(date,1))} aria-label="next" className="rounded-full border border-line p-2 disabled:opacity-30"><ChevronRight size={18} className="rtl:rotate-180"/></button></div></div>

      {tg && <section className="rounded-3xl border border-line bg-coal p-6">
        <div className="flex items-center gap-6">
          <MacroRing value={eaten.kcal} max={tg.kcal} size={140}><div><div className={`text-2xl font-black tabular-nums ${eaten.kcal>tg.kcal?'text-red-300':''}`}>{Math.abs(Math.round(tg.kcal-eaten.kcal))}</div><div className="text-[10px] text-mist">{eaten.kcal>tg.kcal?t('tr.over'):t('tr.remaining')}</div></div></MacroRing>
          <div className="flex-1 space-y-3 text-sm"><p className="text-mist" dir="ltr">{t('tr.target')} <b className="text-white">{tg.kcal}</b> · {t('tr.eaten')} <b className="text-lime">{Math.round(eaten.kcal)}</b></p>
            <Bar label={t('dash.protein')} value={Math.round(eaten.protein)} max={tg.protein}/><Bar label={t('dash.carbs')} value={Math.round(eaten.carbs)} max={tg.carbs}/><Bar label={t('dash.fat')} value={Math.round(eaten.fat)} max={tg.fat}/></div></div></section>}
      {msg && <p role="status" className="text-sm text-mist">{msg}</p>}

      {MEALS.map(m=>{ const mr = rows.filter(r=>r.meal===m), mt = sum(mr); return (
        <section key={m} className="rounded-2xl border border-line bg-coal p-5">
          <div className="mb-2 flex items-center justify-between gap-2"><h2 className="font-bold">{t(`tr.m.${m}`)}</h2>
            <span className="text-xs text-mist tabular-nums" dir="ltr">{Math.round(mt.kcal)} kcal · P {Math.round(mt.protein)} · C {Math.round(mt.carbs)} · F {Math.round(mt.fat)}</span></div>
          <ul className="divide-y divide-line text-sm">{mr.map(r=>(
            <li key={r.id} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 flex-1"><span className="block truncate">{r.name}{!r.food_id && <span className="ms-2 rounded bg-slab px-1.5 text-[10px] text-mist">{t('tr.estimate')}</span>}</span>
                <span className="text-xs text-mist" dir="ltr">{r.kcal} kcal · P {r.protein}</span></span>
              <input key={r.id+r.quantity} type="number" min="0" defaultValue={r.quantity} onBlur={e=>setQty(r,e.target.value)} onKeyDown={e=>e.key==='Enter'&&e.target.blur()} aria-label={t('tr.qty')} className="w-20 rounded-lg border border-line bg-ink px-2 py-1 text-center"/>
              <span className="w-10 text-xs text-mist">{t(`tr.u.${r.unit}`)}</span>
              <button onClick={()=>del(r.id)} aria-label={t('tr.del')} className="text-mist hover:text-red-300"><Trash2 size={16}/></button></li>))}</ul>
          <div className="mt-3 flex gap-2"><button onClick={()=>setAdding(m)} className="inline-flex items-center gap-1 rounded-full bg-lime px-4 py-1.5 text-sm font-bold text-ink"><Plus size={16}/>{t('tr.add')}</button>
            <button disabled={copying} onClick={()=>copyPrev(m)} className="inline-flex items-center gap-1 rounded-full border border-line px-4 py-1.5 text-sm text-mist hover:border-lime disabled:opacity-40"><Copy size={14}/>{copying ? '…' : t('tr.copyPrev')}</button></div>
        </section>)})}
      {ai && <FoodAssistant date={date} onAdded={load} onClose={()=>setAi(false)}/>}
      {adding && <AddFood meal={adding} date={date} onClose={()=>setAdding(null)} onAdded={()=>{ setAdding(null); load() }}/>}
    </div>)
}
