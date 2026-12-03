import { useEffect } from 'react'
import type { MapVenue } from './types'
import { useYandexMap } from './YandexMapContext'

type Props = { venues: MapVenue[]; onVenueSelect: (venue: MapVenue) => void }

export default function VenueMarkers({ venues, onVenueSelect }: Props) {
  const { map, api } = useYandexMap()
  useEffect(() => {
    const markers = venues.map((venue) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'venue-map-marker'
      button.title = venue.name
      button.dataset.kind = venue.kind || 'gallery'
      const symbol = document.createElement('span')
      symbol.textContent = venue.kind==='city' ? 'ММ' : venue.kind==='kremlin' ? 'МК' : 'ТГ'
      symbol.setAttribute('aria-hidden','true')
      const label = document.createElement('span')
      label.className = 'venue-map-label'
      label.textContent = venue.shortName || venue.name
      button.append(symbol,label)
      button.setAttribute('aria-label', `Открыть площадку: ${venue.name}`)
      button.onclick = () => onVenueSelect(venue)
      const marker = new api.YMapMarker({
        coordinates:[venue.longitude,venue.latitude], id:venue.id, blockBehaviors:true,
        onClick: (_event,mapEvent) => { mapEvent.stopPropagation(); onVenueSelect(venue) },
      },button)
      map.addChild(marker)
      return marker
    })
    return () => { for (const marker of markers) map.removeChild(marker) }
  }, [map, api, venues, onVenueSelect])
  return null
}
