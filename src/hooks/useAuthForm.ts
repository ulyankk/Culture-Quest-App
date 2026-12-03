import { useEffect, useId, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import { useAuth } from '../auth'
import { authReturnPath } from '../utils/authReturnPath'

export function useAuthForm(register: boolean) {
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fields, setFields] = useState<Record<string, string>>({})
  const formId = useId()
  useEffect(() => { setPassword(''); setConfirm(''); setVisible(false); setError(''); setFields({}) }, [register])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const next: Record<string, string> = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim().length > 254) next.email = 'Укажите корректный email.'
    if (password.length < 10 || password.length > 128) next.password = 'Используйте от 10 до 128 символов.'
    if (register && password !== confirm) next.confirm = 'Пароли не совпадают.'
    setFields(next); setError('')
    if (Object.keys(next).length) {
      document.getElementById(`${formId}-${Object.keys(next)[0]}`)?.focus()
      return
    }
    setBusy(true)
    try {
      await auth.authenticate(register ? 'register' : 'login', email.trim(), password)
      setPassword(''); setConfirm('')
      navigate(authReturnPath(location.state), { replace: true })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Не удалось войти. Попробуйте ещё раз.')
      if (error instanceof ApiError && error.fields) setFields(Object.fromEntries(Object.entries(error.fields).map(([key, value]) => [key, value[0]])))
    } finally { setBusy(false) }
  }

  return { email, setEmail, password, setPassword, confirm, setConfirm, visible, setVisible, busy, error, fields, formId, submit, loading: auth.loading }
}
