import { useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Check, RotateCcw } from 'lucide-react'
import { useAuth } from '../lib/AuthContext'
import usePlans from '../hooks/usePlans'
import MacroRing from '../components/ui/MacroRing'
import Bar from '../components/ui/Bar'

const WEEK_DAYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri']
const JS_DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const PATTERNS = {
  2: ['sat', 'wed'],
  3: ['sat', 'mon', 'wed'],
  4: ['sat', 'sun', 'tue', 'thu'],
  5: ['sat', 'sun', 'mon', 'wed', 'thu'],
  6: ['sat', 'sun', 'mon', 'tue', 'wed', 'thu']
}

function buildDefaultSchedule(dayCount) {
  const out = Object.fromEntries(WEEK_DAYS.map(k => [k, 'rest']))
  if (!dayCount) return out
  const slots = PATTERNS[dayCount] || WEEK_DAYS.slice(0, dayCount)
  slots.forEach((dayKey, i) => {
    if (i < dayCount) out[dayKey] = i
  })
  return out
}

function resolveSchedule(saved, dayCount) {
  if (!saved || typeof saved !== 'object') return buildDefaultSchedule(dayCount)
  const out = {}
  for (const k of WEEK_DAYS) {
    const v = saved[k]
    const n = typeof v === 'number' ? v : Number(v)
    out[k] = v !== 'rest' && v !== '' && v !== undefined && Number.isInteger(n) && n >= 0 && n < dayCount ? n : 'rest'
  }
  return out
}

const Card = ({ title, right, children, className = '' }) => (
  <section className={`rounded-3xl border border-line bg-coal p-6 ${className}`}>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-bold">{title}</h2>
      {right}
    </div>
    {children}
  </section>
)

export default function Dashboard(){
  const { t } = useTranslation(); const { profile } = useAuth(); const { loading, workout, logs, eaten, saveSchedule } = usePlans()
  const [savedFlag, setSavedFlag] = useState(false)
  if(profile && !profile.onboarded) return <Navigate to="/onboarding" replace/>

  const o = profile?.onboarding || {}, tg = profile?.targets
  const bmi = o.weight && o.height ? (o.weight/((o.height/100)**2)).toFixed(1) : null
  const done = new Set(logs.map(l=>parseInt(l.day_label)))
  const days = workout?.days || []
  const todayKey = JS_DAY_KEYS[new Date().getDay()]
  const schedule = workout ? resolveSchedule(workout.schedule, days.length) : null
  const todaySlot = schedule ? schedule[todayKey] : 'rest'
  const todayWorkoutIdx = typeof todaySlot === 'number' && days[todaySlot] ? todaySlot : null
  const todayWorkout = todayWorkoutIdx !== null ? days[todayWorkoutIdx] : null
  const todayCompleted = todayWorkoutIdx !== null && done.has(todayWorkoutIdx + 1)

  const handleScheduleChange = async (dayKey, rawVal) => {
    if (!schedule) return
    const nextVal = rawVal === 'rest' ? 'rest' : Number(rawVal)
    const next = { ...schedule, [dayKey]: nextVal }
    const { error } = await saveSchedule(next)
    if (!error) {
      setSavedFlag(true)
      setTimeout(() => setSavedFlag(false), 1800)
    }
  }

  const handleAutoFill = async () => {
    if (!days.length) return
    const next = buildDefaultSchedule(days.length)
    const { error } = await saveSchedule(next)
    if (!error) {
      setSavedFlag(true)
      setTimeout(() => setSavedFlag(false), 1800)
    }
  }

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-black">{t('auth.welcome',{ name:profile?.full_name })}</h1>
        {o.goal && <p className="mt-1 text-mist">{t('dash.goal')}: <span className="text-lime">{t(`ob.opt.${o.goal}`)}</span></p>}</div>
      {loading ? <p className="text-mist">…</p> : <div className="grid gap-6 md:grid-cols-2">
        <Card title={t('dash.body')}>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {[['weight',`${o.weight} kg`],['height',`${o.height} cm`],['bmi',bmi],['kcal',tg&&`${tg.kcal}`],['protein',tg&&`${tg.protein} g`]].map(([k,v])=>(
              <div key={k}><dt className="text-mist">{t(`dash.${k}`)}</dt><dd className="text-lg font-bold" dir="ltr">{v ?? '—'}</dd></div>))}</dl>
          <p className="mt-4 text-xs leading-5 text-mist">{t('dash.bmiNote')}</p></Card>

        <Card title={t('dash.todayNutrition')}>{tg ? <div className="flex items-center gap-6">
          <MacroRing value={eaten.kcal} max={tg.kcal} size={130}><div><div className="text-xl font-black tabular-nums">{Math.round(eaten.kcal)}</div><div className="text-[10px] text-mist">/ {tg.kcal}</div></div></MacroRing>
          <div className="flex-1 space-y-3"><Bar label={t('dash.protein')} value={Math.round(eaten.protein)} max={tg.protein}/><Bar label={t('dash.carbs')} value={Math.round(eaten.carbs)} max={tg.carbs}/><Bar label={t('dash.fat')} value={Math.round(eaten.fat)} max={tg.fat}/></div></div> : <p className="text-mist">—</p>}</Card>

        <Card title={t('dash.todayWorkout')}>
          {!workout || !days.length ? <p className="text-mist">{t('dash.noPlan')}</p> : todayWorkout ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg font-bold">{todayWorkout.name}</p>
                {todayCompleted && <span className="rounded-full bg-lime/15 px-2.5 py-0.5 text-xs font-bold text-lime">{t('wk.done')}</span>}
              </div>
              <ul className="my-3 space-y-1 text-sm text-mist">{(todayWorkout.exercises||[]).slice(0,5).map(e=><li key={e.name}>{e.name} — {e.sets}×{e.reps}</li>)}</ul>
              <Link to={`/app/workout?day=${todayWorkoutIdx}`} className="inline-block rounded-full bg-lime px-5 py-2 font-bold text-ink">{t('dash.start')}</Link>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-lg font-bold text-lime">{t('dash.rest')} 💤</p>
              <p className="text-sm leading-6 text-mist">{t('dash.restMsg')}</p>
              <Link to="/app/workout" className="inline-block rounded-full border border-line px-4 py-1.5 text-xs font-semibold hover:border-lime">{t('dash.viewWorkouts')}</Link>
            </div>
          )}
        </Card>

        <Card title={t('dash.week')}>{workout && days.length ? <>
          <p className="text-3xl font-black tabular-nums">{done.size}<span className="text-lg text-mist"> / {days.length}</span></p>
          <div className="mt-3 h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-lime" style={{width:`${Math.min(done.size/days.length*100,100)}%`}}/></div>
          <p className="mt-2 text-sm text-mist">{t('dash.completed')}</p></> : <p className="text-mist">—</p>}</Card>

        {workout && days.length > 0 && schedule && (
          <Card
            className="md:col-span-2"
            title={t('dash.schedule')}
            right={
              <div className="flex items-center gap-3">
                {savedFlag && <span className="text-xs font-semibold text-lime">{t('pg.saved')}</span>}
                <button type="button" onClick={handleAutoFill} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs text-mist hover:border-lime hover:text-white">
                  <RotateCcw size={12} />{t('dash.autoFill')}
                </button>
              </div>
            }
          >
            <p className="mb-4 text-xs text-mist">{t('dash.scheduleHint')}</p>
            <div className="divide-y divide-line">
              {WEEK_DAYS.map(dayKey => {
                const isToday = dayKey === todayKey
                const assigned = schedule[dayKey]
                const isRest = assigned === 'rest'
                const isDone = !isRest && done.has(assigned + 1)
                return (
                  <div key={dayKey} className={`flex flex-wrap items-center justify-between gap-3 py-3 sm:flex-nowrap ${isToday ? 'rounded-xl bg-slab/70 px-3 -mx-3' : ''}`}>
                    <div className="flex items-center gap-2">
                      <span className={`font-semibold ${isToday ? 'text-lime' : ''}`}>{t(`dash.days.${dayKey}`)}</span>
                      {isToday && <span className="rounded-full bg-lime/15 px-2 py-0.5 text-[11px] font-bold text-lime">{t('dash.todayTag')}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      {isDone && <Check size={16} className="shrink-0 text-lime" />}
                      <select
                        aria-label={t(`dash.days.${dayKey}`)}
                        value={String(assigned)}
                        onChange={e => handleScheduleChange(dayKey, e.target.value)}
                        className={`rounded-xl border bg-ink px-3 py-2 text-sm outline-none focus:border-lime ${isRest ? 'border-line text-mist' : isToday ? 'border-lime/50 font-semibold text-white' : 'border-line text-white'}`}
                      >
                        <option value="rest">{t('dash.rest')}</option>
                        {days.map((d, i) => (
                          <option key={i} value={String(i)}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        )}
      </div>}
    </div>)
}
