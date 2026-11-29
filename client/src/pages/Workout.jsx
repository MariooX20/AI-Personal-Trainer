import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Check, ChevronDown, Pencil } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import usePlans from '../hooks/usePlans'

const normalizeSets = (val, count) => {
  const arr = Array.isArray(val) ? val : (val !== undefined && val !== null && String(val).trim() !== '' ? [val] : [])
  return Array.from({ length: count }, (_, i) => String(arr[i] ?? ''))
}

export default function Workout() {
  const { t, i18n } = useTranslation(); const { user } = useAuth(); const { loading, workout, logs, reload } = usePlans()
  const [searchParams] = useSearchParams()
  const paramDay = parseInt(searchParams.get('day') ?? '', 10)
  const [sel, setSel] = useState(() => (!isNaN(paramDay) && paramDay >= 0 ? paramDay : 0)), [open, setOpen] = useState(null), [w, setW] = useState({}), [busy, setBusy] = useState(false), [editing, setEditing] = useState(false), [savedMsg, setSavedMsg] = useState(false), [regenBusy, setRegenBusy] = useState(false), [err, setErr] = useState('')
  const draftKey = user?.id ? `fitcoach_wk_draft_${user.id}_d${sel}` : null

  useEffect(() => {
    if (!isNaN(paramDay) && paramDay >= 0 && workout?.days && paramDay < workout.days.length) {
      setSel(paramDay)
    }
  }, [paramDay, workout])

  useEffect(() => {
    setEditing(false)
    setSavedMsg(false)
    if (!draftKey) { setW({}); return }
    try {
      const saved = localStorage.getItem(draftKey)
      setW(saved ? JSON.parse(saved) : {})
    } catch { setW({}) }
  }, [draftKey])

  if (loading) return <p className="text-mist">…</p>
  const days = workout?.days || []
  if (!workout || !days.length) return <p className="text-mist">{t('dash.noPlan')}</p>

  const isAr = !(i18n.language || '').startsWith('en')
  const doneMap = new Map(logs.map(l => [parseInt(l.day_label), l]))
  const day = days[sel] || days[0], doneLog = doneMap.get(sel + 1), isDone = Boolean(doneLog)

  const sampleTxt = (workout.rationale || '') + ' ' + (day?.warmup || '') + ' ' + (day?.exercises?.[0]?.instructions || '')
  const hasArabic = /[\u0600-\u06FF]/.test(sampleTxt)
  const langMismatch = Boolean(sampleTxt.trim()) && ((isAr && !hasArabic) || (!isAr && hasArabic))

  const regenLang = async () => {
    if (regenBusy) return
    setRegenBusy(true); setErr('')
    try {
      const lang = isAr ? 'ar' : 'en'
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) throw new Error('no_session')
      const r = await fetch('/api/plans/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ language: lang })
      })
      if (!r.ok) setErr(t('ob.genErr')); else await reload()
    } catch {
      setErr(t('ob.genErr'))
    } finally {
      setRegenBusy(false)
    }
  }

  const startEditing = () => {
    if (!doneLog) return
    const seeded = {}
    for (const e of (day.exercises || [])) {
      const count = Math.max(1, Math.min(Number(e.sets) || 1, 10))
      seeded[e.name] = normalizeSets(doneLog.sets?.[e.name], count)
    }
    setW(seeded)
    setEditing(true)
    setSavedMsg(false)
  }

  const setWeight = (name, setIdx, val, totalSets) => {
    setW(prev => {
      const arr = normalizeSets(prev[name], totalSets)
      arr[setIdx] = val
      const next = { ...prev, [name]: arr }
      if (!isDone && draftKey) try { localStorage.setItem(draftKey, JSON.stringify(next)) } catch { }
      return next
    })
  }

  const getSetVal = (exName, setIdx, totalSets) => {
    const src = isDone && !editing ? doneLog.sets?.[exName] : w[exName]
    return normalizeSets(src, totalSets)[setIdx] || ''
  }

  const complete = async () => {
    if (busy || isDone || !user?.id || !day) return
    setBusy(true); setErr('')
    try {
      const { error } = await supabase.from('workout_logs').insert({ user_id: user.id, day_label: `${sel + 1}|${day.name}`, completed: true, sets: w })
      if (error) { setErr(t('auth.err.generic')); return }
      if (draftKey) try { localStorage.removeItem(draftKey) } catch { }
      await reload()
    } finally {
      setBusy(false)
    }
  }

  const saveEdit = async () => {
    if (busy || !doneLog || !user?.id) return
    setBusy(true); setErr('')
    try {
      const mergedSets = { ...(doneLog.sets || {}), ...w }
      const { error } = await supabase.from('workout_logs').update({ sets: mergedSets }).eq('id', doneLog.id).eq('user_id', user.id)
      if (error) { setErr(t('auth.err.generic')); return }
      setEditing(false)
      setSavedMsg(true)
      setTimeout(() => setSavedMsg(false), 2200)
      await reload()
    } finally {
      setBusy(false)
    }
  }

  const locked = isDone && !editing

  return (
    <div className="space-y-5">
      {langMismatch && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lime/40 bg-lime/10 p-4 text-sm">
          <span>{t('wk.mismatch')}</span>
          <button onClick={regenLang} disabled={regenBusy} className="rounded-full bg-lime px-4 py-1.5 text-xs font-bold text-ink disabled:opacity-50">
            {regenBusy ? (isAr ? 'جاري التحديث…' : 'Updating…') : t('wk.regenLang')}
          </button>
        </div>
      )}
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      <div><h1 className="text-2xl font-black">{workout.split}</h1><p className="mt-2 text-sm leading-6 text-mist">{workout.rationale}</p></div>
      <div className="flex gap-2 overflow-x-auto pb-1">{days.map((d, i) => (
        <button key={i} onClick={() => setSel(i)} aria-pressed={sel === i} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm ${sel === i ? 'border-lime bg-lime font-bold text-ink' : 'border-line text-mist'}`}>
          {doneMap.has(i + 1) && <Check size={14} />}{d.name}</button>))}</div>
      <p className="text-sm text-mist"><b className="text-white">{t('wk.warmup')}:</b> {day.warmup}</p>
      <ul className="space-y-3">{(day.exercises || []).map(e => {
        const count = Math.max(1, Math.min(Number(e.sets) || 1, 10))
        return (
          <li key={e.name} className="space-y-3 rounded-2xl border border-line bg-coal p-4">
            <div>
              <p className="font-bold" dir="ltr">{e.name}</p>
              <p className="text-xs text-mist">{e.muscle} · {e.sets}×{e.reps} · {t('wk.rest')} {e.rest_sec}{t('wk.sec')}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" dir="ltr">
              {Array.from({ length: count }, (_, idx) => (
                <label key={idx} className={`flex items-center gap-1.5 rounded-lg border bg-ink px-2.5 py-1.5 focus-within:border-lime ${editing ? 'border-lime/50' : 'border-line'}`}>
                  <span className="shrink-0 text-[11px] font-semibold text-mist">{t('wk.set', { n: idx + 1 })}</span>
                  <input
                    aria-label={`${e.name} ${t('wk.set', { n: idx + 1 })} ${t('wk.weight')}`}
                    placeholder="kg"
                    inputMode="decimal"
                    disabled={locked}
                    value={getSetVal(e.name, idx, count)}
                    onChange={x => setWeight(e.name, idx, x.target.value, count)}
                    className="min-w-0 flex-1 bg-transparent text-end text-sm outline-none disabled:opacity-60"
                  />
                </label>
              ))}
            </div>
            <button onClick={() => setOpen(open === e.name ? null : e.name)} className="flex items-center gap-1 text-xs text-lime"><ChevronDown size={14} />{t('wk.how')}</button>
            {open === e.name && <div className="mt-2 text-sm leading-6 text-mist"><p>{e.instructions}</p><p className="mt-1"><b className="text-white">{t('wk.alt')}:</b> {(e.alternatives || []).join(isAr ? '، ' : ', ')}</p></div>}
          </li>)
      })}</ul>
      <p className="text-sm text-mist"><b className="text-white">{t('wk.progress')}:</b> {workout.progression}</p>
      {workout.warnings && <p className="rounded-xl bg-slab p-3 text-xs leading-5 text-mist">{workout.warnings}</p>}
      {savedMsg && <p role="status" className="text-center text-sm font-semibold text-lime">{t('wk.saved')}</p>}

      {!isDone ? (
        <button disabled={busy} onClick={complete} className="w-full rounded-full bg-lime py-3 font-bold text-ink disabled:opacity-50">{t('wk.complete')}</button>
      ) : editing ? (
        <div className="flex gap-3">
          <button disabled={busy} onClick={() => setEditing(false)} className="rounded-full border border-line px-6 py-3 text-sm font-semibold hover:border-lime disabled:opacity-50">{t('fa.cancel')}</button>
          <button disabled={busy} onClick={saveEdit} className="flex-1 rounded-full bg-lime py-3 font-bold text-ink disabled:opacity-50">{busy ? '…' : t('wk.saveChanges')}</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <div className="flex flex-1 items-center justify-center rounded-full bg-lime/20 py-3 font-bold text-lime">{t('wk.done')}</div>
          <button type="button" onClick={startEditing} className="inline-flex items-center justify-center gap-2 rounded-full border border-line px-6 py-3 text-sm font-semibold hover:border-lime">
            <Pencil size={15} />{t('wk.editWeights')}
          </button>
        </div>
      )}
    </div>)
}
