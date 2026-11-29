import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { supabase } from '../lib/supabase'
import AuthShell, { Field, Btn, Msg } from '../components/AuthShell'

function useSubmit(fn){
  const { t } = useTranslation()
  const [busy,setBusy]=useState(false), [err,setErr]=useState(''), [ok,setOk]=useState('')
  const run = async e => { e.preventDefault(); setBusy(true); setErr(''); setOk('')
    try { const r = await fn(new FormData(e.target)); if(r) setOk(r) }
    catch(x){ setErr(t(x.code ? `auth.err.${x.code}` : 'auth.err.generic', { defaultValue:t('auth.err.generic') })) }
    finally { setBusy(false) } }
  return { busy, err, ok, run }
}
const fail = code => { const e=new Error(code); e.code=code; throw e }

export function Login(){
  const { t } = useTranslation(); const nav = useNavigate()
  const s = useSubmit(async f=>{ const { error } = await supabase.auth.signInWithPassword({ email:f.get('email'), password:f.get('password') })
    if(error) fail('invalid_credentials'); nav('/app') })
  return (
    <AuthShell title={t('auth.loginTitle')} footer={<>{t('auth.noAccount')} <Link className="text-lime" to="/signup">{t('nav.start')}</Link></>}>
      <form onSubmit={s.run} className="space-y-4">
        <Field label={t('auth.email')} name="email" type="email" required autoComplete="email" dir="ltr"/>
        <Field label={t('auth.password')} name="password" type="password" required autoComplete="current-password" dir="ltr"/>
        <Link to="/forgot-password" className="block text-sm text-mist hover:text-white">{t('auth.forgot')}</Link>
        <Msg kind="err">{s.err}</Msg><Btn disabled={s.busy}>{t('nav.login')}</Btn>
      </form>
    </AuthShell>)
}

export function Signup(){
  const { t, i18n } = useTranslation()
  const s = useSubmit(async f=>{
    if(f.get('password').length<8) fail('weak_password')
    const { data, error } = await supabase.auth.signUp({ email:f.get('email'), password:f.get('password'),
      options:{ data:{ full_name:f.get('name'), language:i18n.language } } })
    if(error) fail(error.message.toLowerCase().includes('registered') ? 'exists' : 'generic')
    return data.session ? null : t('auth.checkEmail') })
  return (
    <AuthShell title={t('auth.signupTitle')} footer={<>{t('auth.haveAccount')} <Link className="text-lime" to="/login">{t('nav.login')}</Link></>}>
      <form onSubmit={s.run} className="space-y-4">
        <Field label={t('auth.name')} name="name" required autoComplete="name"/>
        <Field label={t('auth.email')} name="email" type="email" required autoComplete="email" dir="ltr"/>
        <Field label={t('auth.password')} name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr"/>
        <Msg kind="err">{s.err}</Msg><Msg>{s.ok}</Msg><Btn disabled={s.busy}>{t('nav.start')}</Btn>
      </form>
    </AuthShell>)
}

export function ForgotPassword(){
  const { t } = useTranslation()
  const s = useSubmit(async f=>{
    const { error } = await supabase.auth.resetPasswordForEmail(f.get('email'), { redirectTo:`${location.origin}/update-password` })
    if(error) fail('generic'); return t('auth.resetSent') })
  return (
    <AuthShell title={t('auth.forgotTitle')} footer={<Link className="text-lime" to="/login">{t('nav.login')}</Link>}>
      <form onSubmit={s.run} className="space-y-4">
        <Field label={t('auth.email')} name="email" type="email" required dir="ltr"/>
        <Msg kind="err">{s.err}</Msg><Msg>{s.ok}</Msg><Btn disabled={s.busy}>{t('auth.sendLink')}</Btn>
      </form>
    </AuthShell>)
}

export function UpdatePassword(){
  const { t } = useTranslation(); const nav = useNavigate()
  const s = useSubmit(async f=>{
    if(f.get('password').length<8) fail('weak_password')
    const { error } = await supabase.auth.updateUser({ password:f.get('password') })
    if(error) fail('generic'); nav('/app') })
  return (
    <AuthShell title={t('auth.newPassword')} footer="">
      <form onSubmit={s.run} className="space-y-4">
        <Field label={t('auth.password')} name="password" type="password" required minLength={8} autoComplete="new-password" dir="ltr"/>
        <Msg kind="err">{s.err}</Msg><Btn disabled={s.busy}>{t('auth.save')}</Btn>
      </form>
    </AuthShell>)
}
