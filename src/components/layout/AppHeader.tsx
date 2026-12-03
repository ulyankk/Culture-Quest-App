import { BookOpen, MapPin, UserRound } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../../auth'
import Brand from '../ui/Brand'

export default function AppHeader() {
  const { user } = useAuth()
  return <header className="border-b border-line bg-white"><div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
    <div className="mr-auto"><Brand /></div>
    <nav aria-label="Основная навигация" className="order-last flex w-full gap-2 sm:order-none sm:w-auto">
      <NavLink to="/catalog" className={({ isActive }) => `inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${isActive ? 'bg-brand/7 text-brand' : 'text-muted hover:bg-paper'}`}><MapPin className="size-4" />Музеи</NavLink>
      <NavLink to="/collection" className={({ isActive }) => `inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${isActive ? 'bg-brand/7 text-brand' : 'text-muted hover:bg-paper'}`}><BookOpen className="size-4" />Коллекция</NavLink>
    </nav>
    {user?.role === 'admin' && <Link to="/admin" className="rounded-xl bg-brand/7 px-3 py-2 text-sm font-semibold text-brand">Управление</Link>}
    <Link to={user ? '/account' : '/login'} className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-brand"><UserRound className="size-4" /><span>{user ? 'Аккаунт' : 'Войти'}</span></Link>
  </div></header>
}
