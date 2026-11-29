import { createContext, useContext, useEffect, useState } from 'react'
import i18n, { LANGS } from '../i18n'
import { supabase } from './supabase'
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = loading
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id

  // Load profile; runs only when user identity changes, not on window refocus/token refresh
  useEffect(() => {
    if (!userId) { setProfile(null); return }
    let active = true
    supabase.from('profiles').select('*').eq('id', userId).single().then(({ data, error }) => {
      if (!active) return
      if (error) { console.error('Failed to load profile:', error); return }
      if (data) {
        setProfile(data)
        const savedLang = localStorage.getItem('lang')
        if (savedLang && LANGS[savedLang]) {
          if (data.language !== savedLang) {
            supabase.from('profiles').update({ language: savedLang }).eq('id', userId).then()
            setProfile(p => p ? { ...p, language: savedLang } : p)
          }
          if (i18n.language !== savedLang) i18n.changeLanguage(savedLang)
        } else if (data.language && data.language !== i18n.language) {
          i18n.changeLanguage(data.language)
        }
      }
    })
    return () => { active = false }
  }, [userId])

  // Persist language changes to the profile and local state
  useEffect(() => {
    if (!userId) return
    const h = lng => {
      const base = (lng || 'ar').split('-')[0]
      const clean = LANGS[base] ? base : 'ar'
      supabase.from('profiles').update({ language: clean }).eq('id', userId).then(({ error }) => {
        if (error) console.error('Failed to persist language:', error)
      })
      setProfile(p => p ? { ...p, language: clean } : p)
    }
    i18n.on('languageChanged', h); return () => i18n.off('languageChanged', h)
  }, [userId])

  return <Ctx.Provider value={{ session, user: session?.user, profile, loading: session === undefined }}>{children}</Ctx.Provider>
}
