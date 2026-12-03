import { lazy, Suspense, useMemo, useState } from 'react'
import { MapPin, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Museum } from '../../domain/museums'
import { useApiResource } from '../../hooks/useApiResource'
import MuseumDirectory from '../museums/MuseumDirectory'
import PreviewNotice from '../museums/PreviewNotice'
import ResourceStatus from '../ui/ResourceStatus'

const MoscowMap = lazy(() => import('../map/MoscowMap'))

export default function CatalogMap() {
  const { data,loading,error,reload } = useApiResource<{ items: Museum[]; preview: boolean }>('/venues')
  const [selected,setSelected] = useState<Museum | null>(null)
  const [q,setQ] = useState('')
  const [tag,setTag] = useState('')
  const navigate = useNavigate()
  const tags = useMemo(() => [...new Map((data?.items ?? []).flatMap((museum) => museum.tags).map((tag) => [tag.slug,tag])).values()], [data])
  const venues = useMemo(() => (data?.items ?? []).filter((museum) => (!tag || museum.tags.some((item) => item.slug===tag)) && `${museum.name} ${museum.address}`.toLocaleLowerCase('ru').includes(q.trim().toLocaleLowerCase('ru'))), [data,q,tag])
  return <>
    {data?.preview && <PreviewNotice />}
    <section aria-label="Поиск музеев" className="mt-6 grid gap-3 sm:grid-cols-[1fr_260px]">
      <label className="relative"><span className="sr-only">Найти музей</span><Search className="absolute left-3 top-3.5 size-4 text-muted" /><input className="input bg-white pl-10" placeholder="Найти музей по названию или адресу" value={q} maxLength={120} onChange={(e) => setQ(e.target.value)} /></label>
      <label><span className="sr-only">Тема музея</span><select className="input bg-white" value={tag} onChange={(e) => setTag(e.target.value)}><option value="">Все темы</option>{tags.map((tag) => <option key={tag.slug} value={tag.slug}>{tag.label}</option>)}</select></label>
    </section>
    <ResourceStatus loading={loading} error={error} onRetry={reload} />
    <section aria-labelledby="moscow-map-heading" className="mt-6 rounded-3xl border border-line bg-white p-4 sm:p-6">
      <header className="mb-4"><h2 id="moscow-map-heading" className="flex items-center gap-2 text-xl font-semibold text-ink"><MapPin className="size-5 text-brand" />Музеи на карте</h2><p className="mt-2 text-sm leading-6 text-muted">Выбери метку или музей в списке. Подготовлены три коллекции, в каждой — десять карточек.</p></header>
      <Suspense fallback={<div role="status" className="moscow-map-size flex items-center justify-center rounded-2xl bg-paper text-muted">Загружаем карту…</div>}>
        <MoscowMap venues={venues} selectedVenue={selected} onVenueSelect={(museum) => navigate(`/museums/${museum.slug}`)} />
      </Suspense>
    </section>
    <p aria-live="polite" className="mt-6 text-xs text-muted">Найдено музеев: {venues.length}</p>
    <MuseumDirectory museums={venues} onFocus={(museum) => {
      setSelected({ ...museum })
      document.getElementById('moscow-map-heading')?.scrollIntoView({ behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',block:'start' })
    }} />
    {data && venues.length===0 && <p className="my-8 text-sm text-muted">По этим условиям музеев не найдено. Измени поиск или тему.</p>}
  </>
}
