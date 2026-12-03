import { ArrowRight, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Museum } from '../../domain/museums'
import CardArtwork from '../collection/CardArtwork'

export default function MuseumDirectory({ museums, onFocus }: { museums: Museum[]; onFocus: (museum: Museum) => void }) {
  return <section aria-label="Список музеев" className="mt-7 grid gap-5 md:grid-cols-3">{museums.map((museum) => <article key={museum.id} className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
    <div className="flex flex-col items-center gap-3 bg-paper p-4">{museum.coverImageUrl && <CardArtwork imageUrl={museum.coverImageUrl} imageAlt={`Иллюстрация коллекции: ${museum.shortName}`} className="w-36 rounded-lg" />}<span className="rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-brand">{museum.cardCount} карточек · 3 задания</span></div>
    <div className="p-5"><h3 className="text-lg font-semibold leading-6 text-ink">{museum.shortName}</h3><p className="mt-2 min-h-10 text-xs leading-5 text-muted">{museum.address}</p><div className="mt-3 flex flex-wrap gap-1.5">{museum.tags.slice(0,3).map((tag) => <span key={tag.slug} className="rounded-full bg-paper px-2 py-1 text-[10px] text-muted">{tag.label}</span>)}</div>
      <div className="mt-5 flex flex-wrap items-center gap-3"><Link to={`/museums/${museum.slug}`} className="button-primary min-h-10 px-4 py-2">Открыть музей<ArrowRight className="size-4" /></Link><button aria-label={`Показать на карте: ${museum.shortName}`} onClick={() => onFocus(museum)} className="inline-flex items-center gap-1 text-xs font-semibold text-brand"><MapPin className="size-4" />На карте</button></div>
    </div>
  </article>)}</section>
}
