import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Dumbbell, Salad, ScanLine, MessageCircle, ArrowRight } from 'lucide-react'
import LanguageSwitcher from '../components/LanguageSwitcher'
import MacroRing from '../components/ui/MacroRing'
import Bar from '../components/ui/Bar'
const FEATURES = [['workout',Dumbbell],['nutrition',Salad],['tracker',ScanLine],['ai',MessageCircle]]
export default function Landing(){
  const { t } = useTranslation()
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <span className="text-xl font-black text-lime">{t('brand')}</span>
        <nav className="flex items-center gap-3 text-sm sm:gap-5">
          <a href="#features" className="hidden text-mist hover:text-white sm:block">{t('nav.features')}</a>
          <LanguageSwitcher/>
          <Link to="/login" className="text-mist hover:text-white">{t('nav.login')}</Link>
          <Link to="/signup" className="rounded-full bg-lime px-4 py-2 font-semibold text-ink transition-colors hover:bg-lime-dim">{t('nav.start')}</Link>
        </nav>
      </header>
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 md:grid-cols-[1.2fr_1fr] md:py-24">
          <div>
            <h1 className="text-4xl font-black leading-[1.25] sm:text-5xl md:text-6xl">{t('hero.title')}</h1>
            <p className="mt-6 max-w-[60ch] text-lg leading-8 text-mist">{t('hero.sub')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup" className="inline-flex items-center gap-2 rounded-full bg-lime px-6 py-3 font-bold text-ink transition-colors hover:bg-lime-dim">
                {t('hero.cta')}<ArrowRight size={18} className="rtl:rotate-180"/>
              </Link>
              <a href="#features" className="rounded-full border border-line px-6 py-3 font-semibold transition-colors hover:border-lime">{t('hero.cta2')}</a>
            </div>
          </div>
          {/* Sample data; replaced with real tracker data in Phase 5 */}
          <div className="rounded-3xl border border-line bg-coal p-7">
            <div className="flex justify-center">
              <MacroRing value={1480} max={2500} size={190}>
                <div><div className="text-4xl font-black tabular-nums">1,020</div><div className="text-xs text-mist">{t('hero.ringLabel')}</div></div>
              </MacroRing>
            </div>
            <div className="mt-7 space-y-4">
              <Bar label={t('hero.protein')} value={96} max={160}/>
              <Bar label={t('hero.carbs')} value={170} max={290}/>
              <Bar label={t('hero.fat')} value={44} max={70}/>
            </div>
          </div>
        </section>
        <section id="features" className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl font-extrabold">{t('features.title')}</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {FEATURES.map(([k,Icon])=>(
              <div key={k} className="flex gap-4 rounded-2xl border border-line bg-coal p-6">
                <Icon className="mt-1 shrink-0 text-lime" size={26}/>
                <div><h3 className="text-lg font-bold">{t(`features.${k}.t`)}</h3><p className="mt-1 leading-7 text-mist">{t(`features.${k}.d`)}</p></div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t border-line px-5 py-8 text-center text-sm text-mist">{t('footer.note')}</footer>
    </div>
  )
}
