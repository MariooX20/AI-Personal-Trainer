import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './LanguageSwitcher'
export default function AuthShell({ title, children, footer }){
  const { t } = useTranslation()
  return (
    <div className="grid min-h-screen place-items-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="text-xl font-black text-lime">{t('brand')}</Link><LanguageSwitcher/>
        </div>
        <div className="rounded-3xl border border-line bg-coal p-7">
          <h1 className="mb-6 text-2xl font-extrabold">{title}</h1>{children}
        </div>
        <p className="mt-5 text-center text-sm text-mist">{footer}</p>
      </div>
    </div>
  )
}
export function Field({ label, ...p }){
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-mist">{label}</span>
      <input {...p} className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none transition-colors focus:border-lime"/>
    </label>
  )
}
export const Btn = ({ children, ...p }) => <button {...p} className="w-full rounded-full bg-lime py-3 font-bold text-ink transition-colors hover:bg-lime-dim disabled:opacity-50">{children}</button>
export const Msg = ({ kind, children }) => children ? <p role="alert" className={`rounded-xl px-4 py-3 text-sm ${kind==='err'?'bg-red-500/10 text-red-300':'bg-lime/10 text-lime'}`}>{children}</p> : null
