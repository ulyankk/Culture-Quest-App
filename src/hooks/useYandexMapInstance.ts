import { useEffect, useState, type RefObject } from 'react'
import { MOSCOW_CENTER, MOSCOW_ZOOM } from '../components/map/config'
import { loadYandexMaps } from '../components/map/yandexLoader'
import type { YandexMapInstance } from '../components/map/YandexMapContext'

export function useYandexMapInstance(container: RefObject<HTMLDivElement | null>, revision: number) {
  const [instance, setInstance] = useState<YandexMapInstance | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let disposed = false
    let owned: YandexMapInstance | null = null
    setInstance(null)
    setError('')
    void loadYandexMaps().then((api) => {
      if (disposed || !container.current) return
      const map = new api.YMap(container.current, {
        location: { center: MOSCOW_CENTER, zoom: MOSCOW_ZOOM },
        behaviors: ['drag', 'pinchZoom', 'dblClick'],
        showScaleInCopyrights: true,
        theme: 'light',
        mode: 'raster',
      })
      owned = { map, api }
      map.addChild(new api.YMapDefaultSchemeLayer({}))
      map.addChild(new api.YMapDefaultFeaturesLayer({}))
      setInstance(owned)
    }).catch((error: unknown) => {
      if (!disposed) setError(error instanceof Error ? error.message : 'Не удалось открыть карту.')
    })
    return () => {
      disposed = true
      const map = owned?.map
      // React сначала снимает дочерние слои; затем уничтожаем SDK-контейнер.
      if (map) queueMicrotask(() => map.destroy())
    }
  }, [container, revision])
  return { instance, error }
}
