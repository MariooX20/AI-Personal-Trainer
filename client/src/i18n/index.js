import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ar from './locales/ar.json'
import en from './locales/en.json'
export const LANGS = { ar:{ dir:'rtl', label:'العربية' }, en:{ dir:'ltr', label:'English' } }
// Arabic is the default for new users; a saved preference (later: profile) overrides it.
const saved = localStorage.getItem('lang')
export function applyLang(lng){
  const base = (lng || 'ar').split('-')[0]
  const clean = LANGS[base] ? base : 'ar'
  document.documentElement.lang = clean
  document.documentElement.dir = LANGS[clean].dir
  localStorage.setItem('lang', clean)
}
i18n.use(initReactI18next).init({
  resources:{ ar:{ translation:ar }, en:{ translation:en } },
  lng: saved && LANGS[saved] ? saved : 'ar', fallbackLng:'ar', interpolation:{ escapeValue:false }
})
applyLang(i18n.language)
i18n.on('languageChanged', applyLang)
export default i18n
