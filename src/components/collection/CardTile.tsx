import { Check, LockKeyhole } from 'lucide-react'
import type { Card } from '../../domain/museums'
import CardArtwork from './CardArtwork'
import RarityBadge from './RarityBadge'
import CardMotion from './CardMotion'

export default function CardTile({ card, onSelect, showOwnership = true }: { card: Card; onSelect: (card: Card) => void; showOwnership?: boolean }) {
  return <CardMotion><button onClick={() => onSelect(card)} className="group h-full w-full overflow-hidden rounded-2xl border border-line bg-white text-left shadow-sm transition hover:border-brand/30 hover:shadow-lg" aria-label={showOwnership ? `${card.title}, ${card.owned ? 'получена' : 'ещё не получена'}` : card.title}>
    <div className="relative">
      <CardArtwork {...card} muted={showOwnership && !card.owned} />
      <span className="absolute left-2 top-2"><RarityBadge rarity={card.rarity} /></span>
      {showOwnership && <span className="absolute bottom-2 right-2 flex size-8 items-center justify-center rounded-full bg-white/95 text-brand shadow-sm">{card.owned ? <Check className="size-4" /> : <LockKeyhole className="size-4" />}</span>}
    </div>
    <div className="p-3.5"><p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted">{card.museumName}</p><h3 className="text-sm font-semibold leading-5 text-ink">{card.title}</h3><p className="mt-2 line-clamp-1 text-[11px] text-muted">{card.tags.map((tag) => tag.label).join(' · ')}</p></div>
  </button></CardMotion>
}
