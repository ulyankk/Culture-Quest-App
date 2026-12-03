import { useState } from 'react'
import { LoaderCircle, LockKeyhole, LogOut, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth'

export default function AccountCard() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function logout() {
    setBusy(true); setError('')
    try { await auth.logout(); navigate('/login', { replace: true }) }
    catch (error) { setError(error instanceof Error ? error.message : 'Не удалось выйти.') }
    finally { setBusy(false) }
  }
  return (
    <section aria-labelledby="account-heading" className="max-w-xl rounded-3xl border border-line bg-white p-6 sm:p-10"><div className="mb-6 flex size-14 items-center justify-center rounded-2xl bg-brand/7 text-brand"><UserRound className="size-6" /></div><h1 id="account-heading" className="text-3xl font-semibold tracking-tight text-ink">Твой аккаунт</h1><p className="mt-3 text-sm leading-6 text-muted">Всё готово для будущих открытий.</p>
      <Link to="/collection" className="button-primary mt-5">Моя коллекция</Link>
      <dl className="my-8 space-y-6"><div><dt className="mb-1 text-xs text-muted">Email</dt><dd className="break-all font-semibold text-ink">{auth.user?.email}</dd></div><div><dt className="mb-1 text-xs text-muted">Дата регистрации</dt><dd className="text-sm text-ink">{auth.user && new Date(auth.user.createdAt).toLocaleDateString('ru-RU')}</dd></div></dl>
      <p className="mb-6 inline-flex items-center gap-2 text-xs text-muted"><LockKeyhole className="size-4 shrink-0" />Эта страница доступна только после входа.</p>
      {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
      <button className="button-secondary" disabled={busy} onClick={() => void logout()}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />}{busy ? 'Выходим…' : 'Выйти из аккаунта'}</button>
    </section>
  )
}
