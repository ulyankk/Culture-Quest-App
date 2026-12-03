import { useState } from 'react'
import { BookOpen, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Card, CollectionData } from '../domain/museums'
import { useApiResource, useDebouncedValue } from '../hooks/useApiResource'
import AppFrame from '../components/layout/AppFrame'
import ResourceStatus from '../components/ui/ResourceStatus'
import PreviewNotice from '../components/museums/PreviewNotice'
import CollectionFilters, { type CollectionFiltersValue } from '../components/collection/CollectionFilters'
import CardTile from '../components/collection/CardTile'
import CardDetails from '../components/collection/CardDetails'
import AchievementList from '../components/collection/AchievementList'

export default function CollectionPage() {
  const [filters, setFilters] = useState<CollectionFiltersValue>({ q:'',museum:'',rarity:'',tags:[],ownership:'owned' })
  const [tab, setTab] = useState<'cards' | 'achievements'>('cards')
  const [selected, setSelected] = useState<Card | null>(null)
  const q = useDebouncedValue(filters.q)
  const params = new URLSearchParams({ ownership:filters.ownership })
  if (q) params.set('q',q)
  if (filters.museum) params.set('museum',filters.museum)
  if (filters.rarity) params.set('rarity',filters.rarity)
  if (filters.tags.length) params.set('tags',filters.tags.join(','))
  const { data,loading,error,reload } = useApiResource<CollectionData>(`/me/collection?${params}`)
  return <AppFrame wide>
    <header className="flex flex-wrap items-end justify-between gap-5"><div><p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-brand"><Sparkles className="size-4" />Истории твоих открытий</p><h1 className="text-4xl font-semibold tracking-tight text-ink">Моя коллекция</h1><p className="mt-3 text-sm text-muted">Карточки сохраняют открытия. Достижения отмечают пройденный путь.</p></div><div className="rounded-2xl border border-line bg-white px-6 py-4"><span className="text-3xl font-semibold text-brand">{data?.summary.owned ?? 0}</span><span className="ml-2 text-sm text-muted">из {data?.summary.total ?? 30} карточек</span></div></header>
    {data?.preview && <PreviewNotice />}
    <nav aria-label="Разделы коллекции" className="mt-6 flex gap-2 border-b border-line pb-3">{(['cards','achievements'] as const).map((value) => <button key={value} aria-pressed={tab===value} className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${tab===value ? 'bg-brand text-white' : 'text-muted hover:bg-white'}`} onClick={() => setTab(value)}>{value==='cards' ? 'Карточки' : `Достижения · ${data?.summary.achievements ?? 0}`}</button>)}</nav>
    {data && tab==='cards' && <>
      <div className="mt-5 flex gap-4 text-sm">{(['owned','all'] as const).map((value) => <button key={value} aria-pressed={filters.ownership===value} className={filters.ownership===value ? 'font-semibold text-brand' : 'text-muted'} onClick={() => setFilters({ ...filters,ownership:value })}>{value==='owned' ? 'Мои карточки' : 'Все карточки'}</button>)}</div>
      <CollectionFilters value={filters} onChange={setFilters} museums={data.museums} tags={data.tags} />
    </>}
    <ResourceStatus loading={loading} error={error} onRetry={reload} />
    {data && tab==='cards' && <section aria-label="Карточки коллекции" aria-busy={loading} className="mt-6">
      <p className="mb-4 text-xs text-muted" aria-live="polite">Показано: {data.items.length}</p>
      {data.items.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">{data.items.map((card) => <CardTile key={card.id} card={card} onSelect={setSelected} />)}</div> : <div className="rounded-3xl border border-dashed border-line bg-white p-10 text-center"><BookOpen className="mx-auto mb-4 size-10 text-brand" /><h2 className="text-xl font-semibold text-ink">{filters.ownership==='owned' && data.summary.owned===0 ? 'Первое открытие впереди' : 'Карточки не найдены'}</h2><p className="mt-3 text-sm leading-6 text-muted">Пройди задание музея, чтобы получить карточки, или измени фильтры.</p><Link to="/catalog" className="button-primary mt-5">Выбрать музей</Link></div>}
    </section>}
    {data && tab==='achievements' && <AchievementList achievements={data.achievements} />}
    {selected && <CardDetails card={selected} onClose={() => setSelected(null)} />}
  </AppFrame>
}
