import { createContext, useContext } from 'react'
import type { YMap } from '@yandex/ymaps3-types'
import type { YandexApi } from './yandexLoader'

export type YandexMapInstance = { map: YMap; api: YandexApi }
export const YandexMapContext = createContext<YandexMapInstance | null>(null)

export function useYandexMap() {
  const instance = useContext(YandexMapContext)
  if (!instance) throw new Error('Слой должен находиться внутри MoscowMap.')
  return instance
}
