import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Card } from '../../domain/museums'
import CardArtwork from './CardArtwork'
import RarityBadge from './RarityBadge'
import CardMotion from './CardMotion'

export default function CardDetails({ card, onClose }: { card: Card; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => { const el = dialog.current!; el.showModal(); return () => el.close() }, [])
  return <dialog ref={dialog} aria-labelledby={titleId} onCancel={onClose} className="m-auto max-h-[94svh] w-[min(900px,96vw)] overflow-auto rounded-3xl border-0 bg-white p-3 text-ink shadow-2xl backdrop:bg-ink/60 sm:p-5">
    <div className="grid items-center sm:grid-cols-[1fr_1.1fr]">
      <CardMotion className="min-w-0"><CardArtwork {...card} className="rounded-xl [&_img]:max-h-[78svh]" /></CardMotion>
      <div className="p-6"><button autoFocus onClick={onClose} aria-label="Закрыть карточку" className="float-right rounded-lg p-2 text-muted hover:bg-paper"><X className="size-5" /></button><RarityBadge rarity={card.rarity} /><h2 id={titleId} className="mt-4 text-2xl font-semibold tracking-tight">{card.title}</h2><p className="mt-1 text-xs text-muted">{card.museumName}</p>
        <p className="mt-5 text-sm leading-7">{card.description}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">{card.tags.map((tag) => <span key={tag.slug} className="rounded-full bg-paper px-2.5 py-1 text-[11px] text-muted">{tag.label}</span>)}</div>
        <p className="mt-5 rounded-xl bg-paper p-3 text-xs leading-6">{card.owned ? `Получена ${new Date(card.acquiredAt!).toLocaleDateString('ru-RU')}${card.previewReward ? ' · тестовая награда' : ''}` : card.rewardNote}</p>
        <p className="mt-3 text-[10px] leading-5 text-muted">{card.rightsNote}</p>
        <Link to={`/museums/${card.museumSlug}`} className="button-primary mt-5 w-full">Открыть музей и задания</Link>
      </div>
    </div>
  </dialog>
}
