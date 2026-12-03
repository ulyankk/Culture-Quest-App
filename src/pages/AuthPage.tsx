import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import AuthIntro from '../components/auth/AuthIntro'
import AuthPanel from '../components/auth/AuthPanel'
import { authReturnPath } from '../utils/authReturnPath'

export default function AuthPage() {
  const auth = useAuth()
  const { pathname, state } = useLocation()
  if (!auth.loading && auth.user) return <Navigate to={authReturnPath(state)} replace />

  return (
    <main className="min-h-svh bg-paper p-3 sm:p-6 lg:flex lg:items-center lg:p-8">
      <div className="mx-auto grid w-full max-w-[1240px] overflow-hidden rounded-[28px] bg-white shadow-[0_16px_80px_-36px_#33245240] lg:min-h-[740px] lg:grid-cols-[1.06fr_1fr]">
        <AuthIntro />
        <AuthPanel register={pathname === '/register'} />
      </div>
    </main>
  )
}
