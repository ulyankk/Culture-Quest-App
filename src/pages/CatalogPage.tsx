import { Check, Compass } from 'lucide-react'
import { useAuth } from '../auth'
import AppFrame from '../components/layout/AppFrame'
import CatalogMap from '../components/catalog/CatalogMap'

export default function CatalogPage() {
  const auth = useAuth()
  return <AppFrame wide>
    <header>
    <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand/7 px-3 py-1.5 text-xs font-semibold text-brand">{auth.user ? <Check className="size-3.5" /> : <Compass className="size-3.5" />}{auth.user ? 'Вы вошли в аккаунт' : 'Гостевой режим'}</p>
    <h1 className="max-w-xl text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">Твоё следующее<br /><span className="text-brand">открытие — впереди.</span></h1>
    <p className="mt-4 max-w-lg text-sm leading-7 text-muted">Три музея, тридцать коллекционных карточек и задания, которые помогают замечать детали. Выбери место для следующего открытия.</p>
    </header>
    <CatalogMap />
  </AppFrame>
}
