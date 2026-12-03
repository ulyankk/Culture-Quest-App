import { X } from 'lucide-react'
import type { MapVenue } from './types'

type Props = { venue: MapVenue; onClose: () => void; onSelect?: (venue: MapVenue) => void }

export default function VenuePopup({ venue, onClose, onSelect }: Props) {
  return (
    <article className="absolute left-3 top-3 z-10 max-h-[60%] w-[min(300px,calc(100%-80px))] overflow-auto rounded-2xl border border-line bg-white p-4 shadow-lg">
      <button type="button" aria-label="Закрыть площадку" onClick={onClose} className="float-right ml-2 rounded-lg p-1 text-muted"><X className="size-4" /></button>
      <h3 className="font-semibold text-ink">{venue.name}</h3>
      {venue.address && <p className="mt-2 text-sm text-muted">{venue.address}</p>}
      <p className="mt-2 text-xs font-semibold text-brand">{venue.cardCount ?? 10} карточек · 3 задания</p>
      {venue.description && <p className="mt-2 text-sm leading-6 text-muted">{venue.description}</p>}
      {onSelect && <button className="button-primary mt-3" onClick={() => onSelect(venue)}>Подробнее</button>}
    </article>
  )
}
