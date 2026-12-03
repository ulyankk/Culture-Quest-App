import { useState } from 'react'
import { ArrowLeft, ExternalLink, Landmark, Play } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import type { Card, MuseumDetail, Visit } from '../domain/museums'
import { RARITIES } from '../domain/museums'
import { useApiResource } from '../hooks/useApiResource'
import AppFrame from '../components/layout/AppFrame'
import ResourceStatus from '../components/ui/ResourceStatus'
import PreviewNotice from '../components/museums/PreviewNotice'
import MuseumQuestList from '../components/museums/MuseumQuestList'
import CardTile from '../components/collection/CardTile'
import CardDetails from '../components/collection/CardDetails'

export default function MuseumPage() {
  const { slug = '' } = useParams()
  const { data,loading,error,reload } = useApiResource<{ museum: MuseumDetail }>(`/venues/${encodeURIComponent(slug)}`)
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [busy,setBusy] = useState(false)
  const [startError,setStartError] = useState('')
  const [selected,setSelected] = useState<Card | null>(null)
  const museum = data?.museum
  async function begin() {
    if (!museum || busy) return
    setBusy(true); setStartError('')
    try { const result = await api<{ visit: Visit }>('/visit-sessions',{ museumId:museum.id }); navigate(`/visits/${result.visit.id}`) }
    catch (error) { setStartError(error instanceof Error ? error.message : 'Не удалось начать маршрут.') }
    finally { setBusy(false) }
  }
  return <AppFrame wide><Link to="/catalog" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-brand"><ArrowLeft className="size-4" />К музеям</Link><ResourceStatus loading={loading} error={error} onRetry={reload} />
    {museum && <>
      <header className="grid gap-6 rounded-3xl border border-line bg-white p-6 sm:p-9 lg:grid-cols-[1.5fr_1fr]"><div><span className="mb-4 inline-flex size-12 items-center justify-center rounded-2xl bg-brand/7 text-brand"><Landmark className="size-6" /></span><h1 className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">{museum.name}</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-muted">{museum.description}</p><div className="mt-4 flex flex-wrap gap-2">{museum.tags.map((tag) => <span key={tag.slug} className="rounded-full bg-paper px-3 py-1 text-xs text-muted">{tag.label}</span>)}</div></div>
        <section aria-label="Как посетить" className="rounded-2xl bg-paper p-5"><p className="text-sm font-semibold text-ink">{museum.address}</p><p className="mt-2 text-xs leading-6 text-muted">{museum.coordinateNote}</p><a href={museum.website} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand">Официальный сайт<ExternalLink className="size-3" /></a><p className="mt-5 text-xs leading-6 text-muted">{museum.accessNote}</p>
          {user ? <button className="button-primary mt-5 w-full" disabled={busy} onClick={() => void begin()}><Play className="size-4" />{busy ? 'Открываем маршрут…' : 'Начать или продолжить квест'}</button> : <Link to="/login" state={{ from:location.pathname }} className="button-primary mt-5 w-full">Войти и начать квест</Link>}
          <ResourceStatus error={startError} />
        </section>
      </header>
      {museum.preview && <PreviewNotice />}
      <MuseumQuestList quests={museum.quests} />
      <section aria-labelledby="museum-cards-heading" className="mt-10"><h2 id="museum-cards-heading" className="text-2xl font-semibold tracking-tight text-ink">Коллекция музея</h2><p className="mb-5 mt-2 text-sm text-muted">{Object.entries(RARITIES).map(([key, value]) => `${value.label}: ${museum.cards.filter(card => card.rarity === key).length}`).join(' · ')}</p><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">{museum.cards.map((card) => <CardTile key={card.id} card={card} showOwnership={false} onSelect={setSelected} />)}</div></section>
      <section aria-labelledby="sources-heading" className="mt-10 rounded-2xl border border-line bg-white p-5"><h2 id="sources-heading" className="font-semibold text-ink">Источники и проверка</h2><p className="mt-2 text-xs leading-6 text-muted">Адрес сверен {museum.verifiedAt ? new Date(museum.verifiedAt).toLocaleDateString('ru-RU') : '—'}. Наличие конкретных экспонатов и маршрут требуют редакционной проверки. Иллюстрации проекта — стилизации, а не репродукции.</p><ul className="mt-3 space-y-2">{museum.sources.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand underline decoration-brand/20 underline-offset-4">{source.title}</a></li>)}</ul></section>
    </>}
    {selected && <CardDetails card={selected} onClose={() => setSelected(null)} />}
  </AppFrame>
}
