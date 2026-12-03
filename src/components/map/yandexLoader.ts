export type YandexApi = typeof import('@yandex/ymaps3-types')
let pending: Promise<YandexApi> | undefined

export function loadYandexMaps(): Promise<YandexApi> {
  const key = import.meta.env.VITE_YANDEX_MAPS_API_KEY?.trim()
  if (!key) return Promise.reject(new Error('Добавьте VITE_YANDEX_MAPS_API_KEY в .env и перезапустите приложение.'))
  if (window.location.hostname === '127.0.0.1') {
    return Promise.reject(new Error('Для вашего локального ключа откройте сайт по адресу http://localhost:5173/catalog вместо 127.0.0.1.'))
  }
  if (pending) return pending

  pending = new Promise<YandexApi>((resolve, reject) => {
    const script = document.createElement('script')
    let settled = false
    let downloaded = false
    const fail = (message: string) => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      script.remove()
      reject(new Error(message))
    }
    const timeout = window.setTimeout(() => fail(downloaded
      ? 'Скрипт Яндекса загружен, но API не завершил запуск за 20 секунд. Проверьте доступность yastatic.net и соединение с Яндексом.'
      : 'Сервер api-maps.yandex.ru не ответил за 20 секунд. Проверьте доступ к Яндексу через вашу сеть, VPN или прокси и повторите попытку.'), 20000)
    script.async = true
    script.referrerPolicy = 'strict-origin-when-cross-origin'
    script.src = `https://api-maps.yandex.ru/v3/?apikey=${encodeURIComponent(key)}&lang=ru_RU`
    script.onerror = () => fail('Браузер не смог загрузить скрипт api-maps.yandex.ru. Возможны ошибка сети, блокировщик или отказ API. Проверьте соединение и настройки ключа JavaScript API.')
    script.onload = async () => {
      if (settled) return
      downloaded = true
      try {
        const api = (window as Window & { ymaps3?: YandexApi }).ymaps3
        if (!api) {
          fail('Ответ Яндекса получен, но SDK недоступен. Проверьте, что ключ подключён к JavaScript API и разрешён домен localhost.')
          return
        }
        await api.ready
        if (settled) return
        settled = true
        clearTimeout(timeout)
        resolve(api)
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : ''
        if (/referer|referrer|domain/i.test(message)) {
          fail('Яндекс отклонил адрес сайта. Добавьте localhost в ограничение по HTTP Referer ключа и откройте http://localhost:5173/catalog.')
        } else if (/apikey|api.?key|invalid.?key/i.test(message)) {
          fail('Яндекс отклонил API-ключ. Проверьте подключение JavaScript API и значение VITE_YANDEX_MAPS_API_KEY, затем перезапустите приложение.')
        } else {
          fail('Яндекс API загрузился, но не смог запуститься. Проверьте доступность сервисов Яндекса и повторите попытку.')
        }
      }
    }
    document.head.append(script)
  }).catch((error: unknown) => {
    pending = undefined
    throw error
  })
  return pending
}
