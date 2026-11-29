import { useTranslation } from 'react-i18next'
import { Languages } from 'lucide-react'
import { LANGS } from '../i18n'
export default function LanguageSwitcher(){
  const { i18n } = useTranslation()
  const next = i18n.language === 'ar' ? 'en' : 'ar'
  // Phase 2: also persist to profiles.language in Supabase
  return (
    <button onClick={()=>i18n.changeLanguage(next)} className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm text-mist hover:text-white hover:border-lime transition-colors">
      <Languages size={16}/>{LANGS[next].label}
    </button>
  )
}
