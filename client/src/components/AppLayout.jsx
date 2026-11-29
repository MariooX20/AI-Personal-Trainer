import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LayoutDashboard, Dumbbell, Salad, LogOut, Utensils, TrendingUp } from 'lucide-react'
import { supabase } from '../lib/supabase'
import LanguageSwitcher from './LanguageSwitcher'
const LINKS = [['/app','dash',LayoutDashboard,true],['/app/workout','workout',Dumbbell],['/app/nutrition','nutrition',Salad],['/app/tracker','tracker',Utensils],['/app/progress','progress',TrendingUp]]
const cls = ({isActive}) => isActive ? 'text-lime' : 'text-mist hover:text-white'
export default function AppLayout(){
  const { t } = useTranslation()
  const out = () => supabase.auth.signOut().finally(()=>location.assign('/'))
  return (
    <div className="min-h-screen pb-24 md:pb-0">
      <header className="sticky top-0 z-10 border-b border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <span className="font-black text-lime">{t('brand')}</span>
          <nav className="hidden items-center gap-6 md:flex">{LINKS.map(([to,k,,end])=><NavLink key={to} to={to} end={end} className={cls}>{t(`nav.${k}`)}</NavLink>)}</nav>
          <div className="flex items-center gap-3"><LanguageSwitcher/><button onClick={out} aria-label={t('auth.logout')} className="text-mist hover:text-white"><LogOut size={20} className="rtl:-scale-x-100"/></button></div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8"><Outlet/></main>
      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-coal md:hidden" style={{paddingBottom:'env(safe-area-inset-bottom)'}}>
        {LINKS.map(([to,k,Icon,end])=><NavLink key={to} to={to} end={end} className={({isActive})=>`flex flex-col items-center gap-1 py-3 text-xs ${isActive?'text-lime':'text-mist'}`}><Icon size={22}/>{t(`nav.${k}`)}</NavLink>)}
      </nav>
    </div>)
}
