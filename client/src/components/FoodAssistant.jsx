import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Send, X, Sparkles, RotateCcw } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
const MEALS = ['breakfast','lunch','dinner','snacks']

export default function FoodAssistant({ date, onAdded, onClose }){
  const { t, i18n } = useTranslation(); const { user } = useAuth(); const ar = !(i18n.language || '').startsWith('en')
  const [msgs,setMsgs]=useState([]), [text,setText]=useState(''), [busy,setBusy]=useState(false), [meals,setMeals]=useState({}), [confirmingId,setConfirmingId]=useState(null)
  const end = useRef(null)

  useEffect(()=>{ end.current?.scrollIntoView({ behavior:'smooth' }) },[msgs])

  // Close modal on Escape key
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Load recent food chat messages on mount
  useEffect(()=>{
    if (!user?.id) return
    supabase.from('chat_messages').select('id, role, content').eq('user_id', user.id).eq('channel', 'food').order('created_at', { ascending: false }).limit(10)
      .then(({ data })=>{
        if (data && data.length > 0) {
          setMsgs(prev => prev.length === 0 ? data.reverse().map(m=>({ id:m.id, role:m.role, content:m.content })) : prev)
        }
      })
  },[user?.id])

  const push = m => setMsgs(x=>[...x,m])

  const send = async (msg=text) => {
    if(!msg.trim()||busy) return; setText('');
    const userMsg = { role:'user', content:msg }
    const history = [...msgs, userMsg].slice(-8).map(m=>({ role:m.role, content:m.content }))
    push(userMsg); setBusy(true)
    try {
      const { data:{ session } } = await supabase.auth.getSession()
      const res = await fetch('/api/food-assistant/parse', {
        method:'POST',
        headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${session?.access_token}` },
        body:JSON.stringify({ message:msg, date, history })
      })
      if(!res.ok){
        const errData = await res.json().catch(()=>({}))
        console.error('Food Assistant API error:', res.status, errData)
        throw new Error(errData.details || errData.error || 'request_failed')
      }
      const d = await res.json(); const id = Date.now()
      setMeals(m=>({ ...m, [id]: d.meal || 'lunch' }));
      push({ role:'assistant', id, ...d, content:d.reply })
    } catch(err) {
      console.error('Food Assistant send failed:', err)
      const extra = err.message && err.message !== 'request_failed' ? `\n[${err.message}]` : ''
      push({ role:'assistant', content: t('fa.err') + extra })
    }
    setBusy(false)
  }

  const clearChat = async () => {
    setMsgs([])
    if (user?.id) {
      await supabase.from('chat_messages').delete().eq('user_id', user.id).eq('channel', 'food')
    }
  }

  const confirm = async m => {
    if (confirmingId || !user?.id) return
    setConfirmingId(m.id)
    try {
      const rows = m.items.map(i=>({
        user_id:user.id,
        log_date:date,
        meal:meals[m.id]||'lunch',
        food_id:i.food_id||null,
        name:ar?(i.name_ar||i.name_en||i.name||''):(i.name_en||i.name_ar||i.name||''),
        quantity:i.grams,
        unit:'g',
        kcal:i.kcal,
        protein:i.protein,
        carbs:i.carbs,
        fat:i.fat
      }))
      const { error } = await supabase.from('food_log').insert(rows)
      if (error) {
        console.error('Food log insert error:', error)
        push({ role:'assistant', content:t('fa.err') })
        return
      }
      setMsgs(x=>x.map(y=>y.id===m.id?{ ...y, items:[], done:true }:y));
      onAdded(); push({ role:'assistant', content:t('fa.added') })
    } finally {
      setConfirmingId(null)
    }
  }

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-30 grid place-items-end bg-black/70 sm:place-items-center" onClick={onClose}>
      <div className="flex h-[85vh] w-full max-w-lg flex-col rounded-t-3xl border border-line bg-coal sm:rounded-3xl" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-line p-4">
          <h2 className="flex items-center gap-2 font-bold"><Sparkles size={18} className="text-lime"/>{t('fa.title')}</h2>
          <div className="flex items-center gap-2">
            {msgs.length > 0 && (
              <button onClick={clearChat} title={t('fa.clear')} className="rounded-lg p-1.5 text-mist hover:bg-slab hover:text-ink">
                <RotateCcw size={16} />
              </button>
            )}
            <button onClick={onClose} aria-label="close"><X size={20}/></button>
          </div>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm" aria-live="polite">
          {!msgs.length && <div className="space-y-2 text-mist"><p>{t('fa.hint')}</p>{t('fa.examples',{ returnObjects:true }).map(x=><button key={x} onClick={()=>send(x)} className="block w-full rounded-xl border border-line px-3 py-2 text-start hover:border-lime">{x}</button>)}</div>}
          {msgs.map((m,i)=>(
            <div key={i} className={m.role==='user'?'flex justify-end':''}>
              <div className={`max-w-[90%] rounded-2xl px-4 py-3 leading-6 ${m.role==='user'?'bg-lime text-ink':'bg-slab'}`}>
                <p>{m.content}</p>
                {m.items?.length>0 && <div className="mt-3 space-y-2 border-t border-line pt-3">
                  <ul className="space-y-1 text-xs">{m.items.map((it,idx)=><li key={it.food_id || `${it.name_en||it.name_ar||'item'}-${idx}`} className="flex justify-between gap-3"><span>{ar?(it.name_ar||it.name_en):(it.name_en||it.name_ar)} · {it.grams} g{!it.food_id && <span className="ms-1.5 rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-mist font-normal">({t('fa.estimate')})</span>}</span><span className="text-mist" dir="ltr">{it.kcal} kcal · P {it.protein}</span></li>)}</ul>
                  <p className="text-xs font-bold text-lime" dir="ltr">{m.totals.kcal} kcal · P {m.totals.protein} · C {m.totals.carbs} · F {m.totals.fat}</p>
                  {m.unmatched?.length>0 && <p className="text-xs text-mist">{t('fa.unmatched')}: {m.unmatched.join(ar ? '، ' : ', ')}</p>}
                  <p className="text-xs text-mist">{t('fa.estimates')}</p>
                  <div className="flex items-center gap-2"><select value={meals[m.id]} onChange={e=>setMeals({ ...meals, [m.id]:e.target.value })} className="rounded-lg border border-line bg-ink px-2 py-1.5">{MEALS.map(k=><option key={k} value={k}>{t(`tr.m.${k}`)}</option>)}</select>
                    <button onClick={()=>confirm(m)} disabled={confirmingId===m.id} className="rounded-full bg-lime px-4 py-1.5 font-bold text-ink disabled:opacity-40">{confirmingId===m.id ? '…' : t('fa.confirm')}</button>
                    <button onClick={()=>setMsgs(x=>x.map(y=>y.id===m.id?{ ...y, items:[] }:y))} disabled={confirmingId===m.id} className="rounded-full border border-line px-3 py-1.5 disabled:opacity-40">{t('fa.cancel')}</button></div></div>}
                {m.role==='assistant' && !m.items?.length && m.unmatched?.length>0 && <p className="mt-2 text-xs text-mist">{t('fa.unmatched')}: {m.unmatched.join(ar ? '، ' : ', ')}</p>}
              </div></div>))}
          {busy && <p className="text-mist">…</p>}<div ref={end}/>
        </div>
        <div className="flex gap-2 border-t border-line p-3">
          <input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} maxLength={500} placeholder={t('fa.placeholder')} className="flex-1 rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-lime"/>
          <button onClick={()=>send()} disabled={busy||!text.trim()} aria-label="send" className="rounded-xl bg-lime px-4 text-ink disabled:opacity-40"><Send size={18} className="rtl:-scale-x-100"/></button></div>
      </div></div>)
}
