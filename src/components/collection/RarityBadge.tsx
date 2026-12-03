import { RARITIES, type Rarity } from '../../domain/museums'

export default function RarityBadge({ rarity }: { rarity: Rarity }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide ${RARITIES[rarity].className}`}>{RARITIES[rarity].label}</span>
}
