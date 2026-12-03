import type { Rarity } from '../../domain/museums'

export default function CardFoil({ rarity }: { rarity?: Rarity }) {
  if (rarity !== 'epic' && rarity !== 'legendary') return null
  return <span aria-hidden="true" className={`card-foil card-foil-${rarity}`}><span className="card-foil-glint" /></span>
}
