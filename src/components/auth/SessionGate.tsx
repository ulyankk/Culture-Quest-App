import { useEffect, type ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth'

export default function SessionGate({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const location = useLocation()
  // Повторно проверяем серверную сессию при открытии закрытой страницы.
  useEffect(() => { void auth.refresh() }, [auth.refresh])
  if (auth.loading) return <main role="status" className="flex min-h-svh items-center justify-center gap-2 bg-paper text-brand"><LoaderCircle className="size-5 animate-spin" />Проверяем сессию…</main>
  if (auth.error) return <div className="flex min-h-svh items-center justify-center bg-paper p-6"><div className="max-w-sm rounded-3xl bg-white p-8"><p role="alert" className="mb-5 text-sm leading-6 text-danger">{auth.error}</p><button className="button-primary" onClick={() => void auth.refresh()}>Попробовать снова</button><Link to="/catalog" className="mt-4 block text-sm text-brand">Открыть как гость</Link></div></div>
  return auth.user ? children : <Navigate to="/login" state={{ from:location.pathname+location.search }} replace />
}
