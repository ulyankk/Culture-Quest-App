import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useYandexMapInstance } from '../../hooks/useYandexMapInstance'
import { YandexMapContext } from './YandexMapContext'
import type { MapVenue } from './types'
import MapControls from './MapControls'
import MapStatus from './MapStatus'
import VenueMarkers from './VenueMarkers'
import VenuePopup from './VenuePopup'

type Props = {
  venues?: MapVenue[]
  selectedVenue?: MapVenue | null
  onVenueSelect?: (venue: MapVenue) => void
  children?: ReactNode
}

export default function MoscowMap({ venues = [], selectedVenue, onVenueSelect, children }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [revision, setRevision] = useState(0)
  const { instance, error } = useYandexMapInstance(container, revision)
  const [activeVenue, setActiveVenue] = useState<MapVenue | null>(null)
  const selectVenue = useCallback((venue: MapVenue) => setActiveVenue(venue), [])

  useEffect(() => {
    if (!instance || !venues.length) return
    if (venues.length === 1) {
      instance.map.setLocation({ center:[venues[0].longitude,venues[0].latitude],zoom:14,duration:300 })
    } else {
      const lons = venues.map((venue) => venue.longitude), lats = venues.map((venue) => venue.latitude)
      const dx = Math.max((Math.max(...lons)-Math.min(...lons))*0.3,0.004)
      const dy = Math.max((Math.max(...lats)-Math.min(...lats))*0.3,0.003)
      instance.map.setLocation({ bounds:[[Math.min(...lons)-dx,Math.min(...lats)-dy],[Math.max(...lons)+dx,Math.max(...lats)+dy]],duration:0 })
    }
  }, [instance,venues])

  useEffect(() => {
    if (selectedVenue && instance) {
      instance.map.setLocation({ center: [selectedVenue.longitude, selectedVenue.latitude], zoom: 15, duration: 300 })
      setActiveVenue(selectedVenue)
    }
  }, [instance, selectedVenue])

  return (
    <div role="region" aria-label="Интерактивная карта Москвы" className="relative isolate overflow-hidden rounded-2xl border border-line bg-paper">
      <div ref={container} className="moscow-map-size w-full" />
      {!instance && <MapStatus error={error} onRetry={() => setRevision((value) => value + 1)} />}
      {instance && <YandexMapContext.Provider value={instance}>
        <MapControls />
        <VenueMarkers venues={venues} onVenueSelect={selectVenue} />
        {children}
      </YandexMapContext.Provider>}
      {instance && activeVenue && <VenuePopup venue={activeVenue} onClose={() => setActiveVenue(null)} onSelect={onVenueSelect} />}
    </div>
  )
}
