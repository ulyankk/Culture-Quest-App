export type MapVenue = {
  slug?: string
  shortName?: string
  kind?: 'gallery' | 'city' | 'kremlin'
  cardCount?: number
  id: string
  name: string
  latitude: number
  longitude: number
  address?: string
  description?: string
}

export function isMapVenue(value: unknown): value is MapVenue {
  if (!value || typeof value !== 'object') return false
  const venue = value as Partial<MapVenue>
  return typeof venue.id === 'string' && typeof venue.name === 'string'
    && typeof venue.latitude === 'number' && Number.isFinite(venue.latitude) && Math.abs(venue.latitude) <= 90
    && typeof venue.longitude === 'number' && Number.isFinite(venue.longitude) && Math.abs(venue.longitude) <= 180
    && (venue.address === undefined || typeof venue.address === 'string')
    && (venue.description === undefined || typeof venue.description === 'string')
}
