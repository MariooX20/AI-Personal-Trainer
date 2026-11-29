import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { supabase } from '../lib/supabase'
import usePlans from '../hooks/usePlans'
import Bar from '../components/ui/Bar'

export default function Nutrition(){
  const { t, i18n } = useTranslation(); const { loading, nutrition: p, reload } = usePlans()
  const [busy,setBusy]=useState(false), [err,setErr]=useState('')
  if(loading) return <p className="text-mist">…</p>
  if(!p) return <p className="text-mist">{t('dash.noPlan')}</p>
  const isAr = !(i18n.language || '').startsWith('en')
  const nm = i => isAr ? i.name_ar : i.name_en

  const regen = async (skipConfirm = false) => {
    if(busy || (!skipConfirm && !confirm(t('nu.confirm')))) return
    setBusy(true); setErr('')
    try {
      const lang = isAr ? 'ar' : 'en'
      const { data:{ session } } = await supabase.auth.getSession()
      if(!session) throw new Error('no_session')
      const r = await fetch('/api/plans/generate',{
        method:'POST',
        headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${session.access_token}` },
        body: JSON.stringify({ language: lang })
      })
      if(!r.ok) setErr(t('ob.genErr')); else await reload()
    } catch {
      setErr(t('ob.genErr'))
    } finally {
      setBusy(false)
    }
  }

  const T = p.targets || {}, D = p.day_totals || {}, meals = p.meals || []
  const sampleTxt = (meals[0]?.name || '') + ' ' + (p.notes || '')
  const hasArabic = /[\u0600-\u06FF]/.test(sampleTxt)
  const langMismatch = Boolean(sampleTxt.trim()) && ((isAr && !hasArabic) || (!isAr && hasArabic))

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">{t('nav.nutrition')}</h1>
      {langMismatch && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lime/40 bg-lime/10 p-4 text-sm">
          <span>{t('wk.mismatch')}</span>
          <button onClick={()=>regen(true)} disabled={busy} className="rounded-full bg-lime px-4 py-1.5 text-xs font-bold text-ink disabled:opacity-50">
            {busy ? (isAr ? 'جاري التحديث…' : 'Updating…') : t('wk.regenLang')}
          </button>
        </div>
      )}
      <section className="rounded-3xl border border-line bg-coal p-6">
        <div className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-mist" dir="ltr">
          <span>{t('nu.maint')}: <b className="text-white">{T.maintenance ? `${T.maintenance} kcal` : '—'}</b></span><span>{t('nu.target')}: <b className="text-lime">{T.kcal ? `${T.kcal} kcal (${(T.delta||0)>0?'+':''}${T.delta||0})` : '—'}</b></span></div>
        <div className="grid gap-3 sm:grid-cols-3"><Bar label={t('dash.protein')} value={D.protein||0} max={T.protein||1}/><Bar label={t('dash.carbs')} value={D.carbs||0} max={T.carbs||1}/><Bar label={t('dash.fat')} value={D.fat||0} max={T.fat||1}/></div>
        {!p.within_target && <p className="mt-3 text-xs text-mist">{t('nu.off',{ kcal:D.kcal||0 })}</p>}
      </section>
      {meals.map((m,i)=>(
        <section key={i} className="rounded-2xl border border-line bg-coal p-5">
          <div className="mb-3 flex justify-between"><h2 className="font-bold">{m.name}</h2><span className="text-sm text-mist tabular-nums" dir="ltr">{m.totals?.kcal ?? 0} kcal · P {m.totals?.protein ?? 0} · C {m.totals?.carbs ?? 0} · F {m.totals?.fat ?? 0}</span></div>
          <ul className="divide-y divide-line text-sm">{(m.items||[]).map(it=>(
            <li key={it.food_id} className="flex justify-between py-2"><span>{nm(it)} <span className="text-mist" dir="ltr">· {it.grams} g</span></span><span className="text-mist tabular-nums" dir="ltr">{it.kcal} kcal</span></li>))}</ul>
        </section>))}
      <p className="text-sm leading-6 text-mist">{p.notes}</p>
      <p className="text-xs text-mist">{t('nu.disc')}</p>
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      <button onClick={()=>regen(false)} disabled={busy} className="rounded-full border border-line px-5 py-2 text-sm hover:border-lime disabled:opacity-50">{busy ? (isAr ? 'جاري إنشاء الخطة…' : 'Generating plan…') : t('nu.regen')}</button>
    </div>)
}
