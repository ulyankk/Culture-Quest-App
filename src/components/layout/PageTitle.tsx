import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function PageTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    const title = ({ '/': 'Вход', '/login': 'Вход', '/register': 'Регистрация', '/catalog': 'Открытия', '/account': 'Мой аккаунт', '/collection': 'Моя коллекция' } as Record<string, string>)[pathname] ?? (pathname.startsWith('/museums/') ? 'Музей' : pathname.startsWith('/visits/') ? 'Квест' : 'Страница не найдена')
    document.title = `${pathname === '/admin' ? 'Управление музеями' : title} · КультурКвест`
  }, [pathname])
  return null
}
