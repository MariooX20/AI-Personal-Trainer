import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, ArrowLeft, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import LanguageSwitcher from '../components/LanguageSwitcher'
import { Field, Msg } from '../components/AuthShell'

const O = {
  gender: ['male', 'female'], goal: ['bulk', 'cut', 'recomp', 'general', 'strength'], days: [2, 3, 4, 5, 6],
  split: ['ppl', 'arnold', 'upper_lower', 'full', 'bro', 'ai'], place: ['gym', 'home'], level: ['beginner', 'intermediate', 'advanced'],
  meals: [2, 3, 4, 5], restr: ['vegetarian', 'vegan', 'halal', 'lowcarb']
}

function Chips({ value, onChange, options, multi, max, singleOption, tr }) {
  const on = o => multi ? (Array.isArray(value) && value.includes(o)) : value === o
  const pick = o => {
    if (!multi) return onChange(on(o) ? '' : o)
    const cur = Array.isArray(value) ? value : []
    if (singleOption && o === singleOption) return onChange(on(o) ? [] : [o])
    const filtered = singleOption ? cur.filter(x => x !== singleOption) : cur
    if (on(o)) return onChange(filtered.filter(x => x !== o))
    if (max && filtered.length >= max) return
    onChange([...filtered, o])
  }
  const atMax = multi && max && Array.isArray(value) && value.length >= max && (!singleOption || !value.includes(singleOption))
  return <div className="flex flex-wrap gap-2">{options.map(o => {
    const active = on(o)
    const isSingle = singleOption && o === singleOption
    const blocked = !active && !isSingle && atMax
    return (
      <button type="button" key={o} aria-pressed={active} disabled={blocked} onClick={() => pick(o)}
        className={`rounded-full border px-4 py-2 text-sm transition-colors ${active ? 'border-lime bg-lime text-ink font-bold' : 'border-line text-mist hover:border-lime/60'} disabled:opacity-35 disabled:hover:border-line`}>{tr(o)}</button>
    )
  })}</div>
}
function Tags({ value, onChange, placeholder }) {
  const [v, setV] = useState('')
  const add = () => { const x = v.trim(); if (x && !value.includes(x)) onChange([...value, x]); setV('') }
  return (<div>
    <input value={v} onChange={e => setV(e.target.value)} placeholder={placeholder}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ',' || e.key === '،') { e.preventDefault(); add() } }} onBlur={add}
      className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-lime" />
    <div className="mt-2 flex flex-wrap gap-2">{value.map(x => (
      <button type="button" key={x} onClick={() => onChange(value.filter(y => y !== x))} className="rounded-full bg-slab px-3 py-1 text-sm">{x} ✕</button>))}</div>
  </div>)
}
const Q = ({ label, opt, children }) => (
  <div><div className="mb-2 text-sm text-mist">{label}{opt && <span className="ms-2 text-xs opacity-70">{opt}</span>}</div>{children}</div>)

export default function Onboarding() {
  const { t, i18n } = useTranslation(); const { user, profile } = useAuth()
  const [step, setStep] = useState(0), [busy, setBusy] = useState(false), [msgI, setMsgI] = useState(0), [err, setErr] = useState('')
  const [d, setD] = useState({
    name: '', age: '', gender: '', height: '', weight: '', goal: '', days: '', split: [], place: '', level: '',
    injuries: '', meals: '', dislikes: [], loves: [], restr: [], allergies: [], cuisine: '', supps: ''
  })
  useEffect(() => {
    if (profile?.onboarding) {
      const { dur: _d, equip: _e, nlevel: _n, budget: _b, split, ...rest } = profile.onboarding
      const normSplit = Array.isArray(split) ? split.slice(0, 2) : (split ? [split] : [])
      setD(x => ({ ...x, ...rest, split: normSplit }))
    } else if (profile?.full_name) {
      setD(x => ({ ...x, name: profile.full_name }))
    }
  }, [profile])
  const set = k => v => setD(x => ({ ...x, [k]: v }))
  const inp = k => ({ value: d[k], onChange: e => set(k)(e.target.value) })
  const tr = o => typeof o === 'number' ? (o === 5 && O.meals.includes(o) && d.meals === 5 ? '5+' : String(o)) : t(`ob.opt.${o}`)
  const num = (k, a, b) => d[k] !== '' && +d[k] >= a && +d[k] <= b
  const hasSplit = Array.isArray(d.split) ? d.split.length > 0 : Boolean(d.split)
  const valid = [d.name.trim() && num('age', 14, 80) && num('height', 120, 230) && num('weight', 30, 250) && d.goal,
  d.days && hasSplit && d.place && d.level, d.meals, true][step]
  const STEPS = ['s1', 's2', 's3', 's4']

  const generate = async () => {
    setBusy(true); setErr('')
    const iv = setInterval(() => setMsgI(i => (i + 1) % 4), 1400)
    try {
      const lang = (i18n.language || 'ar').startsWith('en') ? 'en' : 'ar'
      const { dur: _d, equip: _e, nlevel: _n, budget: _b, ...cleanPayload } = d
      const { error } = await supabase.from('profiles').update({ full_name: d.name, onboarding: cleanPayload, language: lang }).eq('id', user.id)
      if (error) throw error
      const { data: { session } } = await supabase.auth.getSession()
      const [res] = await Promise.all([
        fetch('/api/plans/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ language: lang })
        }),
        new Promise(r => setTimeout(r, 4000))])
      if (!res.ok) throw new Error('generate failed')
      location.assign('/app')
    } catch { setErr(t('ob.genErr')); setBusy(false) }
    finally { clearInterval(iv) }
  }

  if (busy) return (
    <div className="grid min-h-screen place-items-center px-5 text-center">
      <div><Loader2 className="mx-auto mb-6 animate-spin text-lime" size={44} />
        <p aria-live="polite" className="text-xl font-bold">{t(`ob.load.${msgI}`)}</p></div></div>)

  const removedFields = new Set(['dur', 'equip', 'nlevel', 'budget'])
  const summary = Object.entries(d).filter(([k, v]) => !removedFields.has(k) && (Array.isArray(v) ? v.length : v !== ''))
  const sep = (i18n.language || 'ar').startsWith('en') ? ', ' : '، '
  const show = (k, v) => Array.isArray(v) ? v.map(x => O[k]?.includes(x) ? tr(x) : x).join(sep) : (O[k] && typeof v === 'string' ? tr(v) : v)

  return (
    <div className="mx-auto min-h-screen max-w-xl px-5 py-8">
      <div className="mb-6 flex items-center justify-between"><span className="font-black text-lime">{t('brand')}</span><LanguageSwitcher /></div>
      <div className="mb-2 flex justify-between text-sm text-mist"><span>{t('ob.step', { n: step + 1, total: 4 })}</span><span>{t(`ob.${STEPS[step]}`)}</span></div>
      <div className="mb-7 h-2 rounded-full bg-line" role="progressbar" aria-valuenow={step + 1} aria-valuemax={4}><div className="h-2 rounded-full bg-lime transition-all" style={{ width: `${(step + 1) * 25}%` }} /></div>

      <div className="space-y-6 rounded-3xl border border-line bg-coal p-6">
        {step === 0 && <>
          <Field label={t('ob.f.name')} {...inp('name')} />
          <div className="grid grid-cols-3 gap-3">
            <Field label={t('ob.f.age')} type="number" inputMode="numeric" {...inp('age')} />
            <Field label={t('ob.f.height')} type="number" inputMode="numeric" {...inp('height')} />
            <Field label={t('ob.f.weight')} type="number" inputMode="decimal" {...inp('weight')} /></div>
          <Q label={t('ob.f.gender')} opt={t('ob.optional')}><Chips options={O.gender} value={d.gender} onChange={set('gender')} tr={tr} /></Q>
          <Q label={t('ob.f.goal')}><Chips options={O.goal} value={d.goal} onChange={set('goal')} tr={tr} /></Q></>}
        {step === 1 && <>
          <Q label={t('ob.f.days')}><Chips options={O.days} value={d.days} onChange={set('days')} tr={tr} /></Q>
          <Q label={t('ob.f.split')} opt={t('ob.maxTwo')}><Chips multi max={2} singleOption="ai" options={O.split} value={d.split} onChange={set('split')} tr={tr} /></Q>
          <Q label={t('ob.f.place')}><Chips options={O.place} value={d.place} onChange={set('place')} tr={tr} /></Q>
          <Q label={t('ob.f.level')}><Chips options={O.level} value={d.level} onChange={set('level')} tr={tr} /></Q>
          <Field label={`${t('ob.f.injuries')} (${t('ob.optional')})`} {...inp('injuries')} /></>}
        {step === 2 && <>
          <Q label={t('ob.f.meals')}><Chips options={O.meals} value={d.meals} onChange={set('meals')} tr={o => o === 5 ? '5+' : String(o)} /></Q>
          <Q label={t('ob.f.dislikes')} opt={t('ob.optional')}><Tags value={d.dislikes} onChange={set('dislikes')} placeholder={t('ob.tagHint')} /></Q>
          <Q label={t('ob.f.loves')} opt={t('ob.optional')}><Tags value={d.loves} onChange={set('loves')} placeholder={t('ob.tagHint')} /></Q>
          <Q label={t('ob.f.restr')} opt={t('ob.optional')}><Chips multi options={O.restr} value={d.restr} onChange={set('restr')} tr={tr} /></Q>
          <Q label={t('ob.f.allergies')} opt={t('ob.optional')}><Tags value={d.allergies} onChange={set('allergies')} placeholder={t('ob.tagHint')} /></Q>
          <Field label={`${t('ob.f.cuisine')} (${t('ob.optional')})`} {...inp('cuisine')} />
          <Field label={`${t('ob.f.supps')} (${t('ob.optional')})`} {...inp('supps')} /></>}
        {step === 3 && <>
          <ul className="divide-y divide-line text-sm">{summary.map(([k, v]) => (
            <li key={k} className="flex justify-between gap-4 py-2"><span className="text-mist">{t(`ob.f.${k}`)}</span><span className="text-end font-semibold">{show(k, v)}</span></li>))}</ul>
          <p className="text-xs leading-6 text-mist">{t('ob.disclaimer')}</p><Msg kind="err">{err}</Msg></>}
      </div>

      <div className="mt-6 flex justify-between">
        <button onClick={() => setStep(s => s - 1)} disabled={step === 0} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 disabled:opacity-30">
          <ArrowLeft size={18} className="rtl:rotate-180" />{step === 3 ? t('ob.edit') : t('ob.back')}</button>
        <button disabled={!valid} onClick={step === 3 ? generate : () => setStep(s => s + 1)}
          className="inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3 font-bold text-ink disabled:opacity-40">
          {step === 3 ? t('ob.generate') : t('ob.next')}<ArrowRight size={18} className="rtl:rotate-180" /></button>
      </div>
    </div>)
}
