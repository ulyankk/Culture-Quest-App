import { useEffect } from 'react'
import { useYandexMap } from './YandexMapContext'

export default function MapControls() {
  const { map, api } = useYandexMap()
  useEffect(() => {
    const element = document.createElement('div')
    element.className = 'map-zoom-controls'
    for (const [label, text, delta] of [['Приблизить карту', '+', 1], ['Отдалить карту', '−', -1]] as const) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = text
      button.setAttribute('aria-label', label)
      button.onclick = () => map.setLocation({ zoom: Math.max(3, Math.min(20, map.zoom + delta)), duration: 200 })
      element.append(button)
    }
    const controls = new api.YMapControls({ position: 'right top' })
    controls.addChild(new api.YMapControl({}, element))
    map.addChild(controls)
    return () => { map.removeChild(controls) }
  }, [map, api])
  return null
}
