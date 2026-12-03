import type { Rarity } from '../../domain/museums'
import CardFoil from './CardFoil'
type Props = { imageUrl: string; imageAlt: string; rarity?: Rarity; muted?: boolean; className?: string }

// Keep the original image proportions, including the full frame and bottom strip.
export default function CardArtwork({ imageUrl, imageAlt, rarity, muted = false, className = '' }: Props) {
  return <div role="img" aria-label={imageAlt} className={`relative overflow-hidden bg-[#f7efdf] ${className}`}>
    <img src={imageUrl} alt="" aria-hidden="true" loading="lazy" decoding="async" className={`block h-auto w-full object-contain ${muted ? 'opacity-65 grayscale-[35%]' : ''}`} />
    <CardFoil rarity={rarity} />
  </div>
}
