import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../lib/AuthContext'
import { supabase } from '../lib/supabase'
// Placeholder: replaced by onboarding redirect (Phase 3) and the real dashboard (Phase 5).
export default function AppHome(){
  const { t } = useTranslation(); const { profile, user } = useAuth()
  if(profile && !profile.onboarded) return <Navigate to="/onboarding" replace/>
  return (
    <div className="grid min-h-screen place-items-center px-5 text-center">
      <div>
        <h1 className="text-3xl font-black">{t('auth.welcome', { name: profile?.full_name || user?.email })}</h1>
        {profile?.targets && <p className="mt-3 text-mist" dir="ltr">{profile.targets.kcal} kcal · P {profile.targets.protein}g · C {profile.targets.carbs}g · F {profile.targets.fat}g</p>}
        <button onClick={()=>supabase.auth.signOut().then(()=>location.assign('/'))} className="mt-6 rounded-full border border-line px-5 py-2 hover:border-lime">{t('auth.logout')}</button>
      </div>
    </div>)
}
