import { ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useAuthForm } from '../../hooks/useAuthForm'
import FormField from '../ui/FormField'

export default function AuthForm({ register }: { register: boolean }) {
  const { email, setEmail, password, setPassword, confirm, setConfirm, visible, setVisible, busy, error, fields, formId, submit, loading } = useAuthForm(register)

  return (
    <form aria-label={register ? "Регистрация" : "Вход"} onSubmit={submit} noValidate className="space-y-4" aria-busy={busy}>
            <fieldset disabled={busy} className="space-y-4 disabled:opacity-70">
              <legend className="sr-only">Данные аккаунта</legend>
              <FormField id={`${formId}-email`} label="Email" error={fields.email}><input id={`${formId}-email`} type="email" name="email" autoComplete="email" autoCapitalize="none" spellCheck={false} inputMode="email" placeholder="you@example.com" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!fields.email} aria-describedby={fields.email ? `${formId}-email-error` : undefined} className="input" /></FormField>
              <FormField id={`${formId}-password`} label="Пароль" error={fields.password}><div className="relative"><input id={`${formId}-password`} type={visible ? 'text' : 'password'} name="password" autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? 'Не меньше 10 символов' : 'Введи пароль'} required minLength={10} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!fields.password} aria-describedby={fields.password ? `${formId}-password-error` : undefined} className="input pr-12" /><button type="button" aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'} aria-pressed={visible} onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-muted hover:text-brand">{visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></FormField>
              {register && <FormField id={`${formId}-confirm`} label="Повтори пароль" error={fields.confirm}><input id={`${formId}-confirm`} type={visible ? 'text' : 'password'} name="confirm" autoComplete="new-password" placeholder="Ещё раз, чтобы без опечаток" required maxLength={128} value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={!!fields.confirm} aria-describedby={fields.confirm ? `${formId}-confirm-error` : undefined} className="input" /></FormField>}
            </fieldset>
            {error && <p role="alert" className="rounded-xl border border-danger/15 bg-danger/5 px-3 py-2.5 text-sm leading-5 text-danger">{error}</p>}
            <button disabled={busy || loading} className="button-primary mt-2 w-full" type="submit">{busy ? <><LoaderCircle className="size-4 animate-spin" />{register ? 'Создаём аккаунт…' : 'Входим…'}</> : <>{register ? 'Создать аккаунт' : 'Войти'}<ArrowRight className="size-4" /></>}</button>
          </form>
  )
}
