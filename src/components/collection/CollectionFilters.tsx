import { Search } from 'lucide-react'
import { RARITIES, type Museum, type Tag } from '../../domain/museums'

export type CollectionFiltersValue = { q: string; museum: string; rarity: string; tags: string[]; ownership: 'owned' | 'all' }
type Props = { value: CollectionFiltersValue; onChange: (value: CollectionFiltersValue) => void; museums: Museum[]; tags: Tag[] }

export default function CollectionFilters({ value, onChange, museums, tags }: Props) {
  const update = (part: Partial<CollectionFiltersValue>) => onChange({ ...value, ...part })
  return <section aria-label="Фильтры карточек" className="mt-6 rounded-2xl border border-line bg-white p-4 sm:p-5">
    <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
      <label className="relative"><span className="sr-only">Поиск карточек</span><Search className="absolute left-3 top-3.5 size-4 text-muted" /><input className="input pl-10" value={value.q} maxLength={120} onChange={(e) => update({ q: e.target.value })} placeholder="Название карточки или музея" /></label>
      <label><span className="sr-only">Музей</span><select className="input" value={value.museum} onChange={(e) => update({ museum: e.target.value })}><option value="">Все музеи</option>{museums.map((museum) => <option key={museum.id} value={museum.slug}>{museum.shortName}</option>)}</select></label>
      <label><span className="sr-only">Редкость</span><select className="input" value={value.rarity} onChange={(e) => update({ rarity: e.target.value })}><option value="">Любая редкость</option>{Object.entries(RARITIES).map(([key, rarity]) => <option key={key} value={key}>{rarity.label}</option>)}</select></label>
    </div>
    <fieldset className="mt-4"><legend className="mb-2 text-xs text-muted">Темы — любой из выбранных тегов</legend><div className="flex flex-wrap gap-2">{tags.map((tag) => <button key={tag.slug} aria-pressed={value.tags.includes(tag.slug)} onClick={() => update({ tags: value.tags.includes(tag.slug) ? value.tags.filter((slug) => slug !== tag.slug) : [...value.tags, tag.slug].slice(-10) })} className={`rounded-full border px-3 py-1.5 text-xs transition ${value.tags.includes(tag.slug) ? 'border-brand bg-brand text-white' : 'border-line text-muted hover:border-brand/40'}`}>{tag.label}</button>)}</div></fieldset>
    {(value.q || value.museum || value.rarity || value.tags.length > 0) && <button className="mt-4 text-xs font-semibold text-brand" onClick={() => update({ q: '', museum: '', rarity: '', tags: [] })}>Сбросить фильтры</button>}
  </section>
}
