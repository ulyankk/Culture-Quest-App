import { ArrowRight, Compass, ShieldCheck } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import AuthForm from './AuthForm'

export default function AuthPanel({ register }: { register: boolean }) {
  const { state } = useLocation()
  return (
    <section aria-labelledby="auth-heading" className="flex flex-col px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
        <div className="mb-8 flex items-center justify-between text-xs text-muted lg:mb-14"><span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-accent" />Твоё следующее открытие</span><span>01 / начало</span></div>
        <div className="mx-auto w-full max-w-[370px]">
          <div className="mb-5 flex size-11 items-center justify-center rounded-2xl bg-brand/7 text-brand"><Compass className="size-6" strokeWidth={1.5} /></div>
          <h2 id="auth-heading" className="text-[29px] font-semibold leading-tight tracking-[-0.04em] text-ink">{register ? 'Начнём твою историю' : 'С возвращением'}</h2>
          <p className="mt-2.5 text-sm leading-6 text-muted">{register ? 'Создай аккаунт для своих будущих открытий.' : 'Войди, чтобы продолжить свои открытия.'}</p>
          <nav aria-label="Вход или регистрация" className="my-7 grid grid-cols-2 rounded-xl bg-paper p-1">
            <Link to="/login" state={state} aria-current={!register ? 'page' : undefined} className={`rounded-lg px-2 py-2.5 text-center text-sm font-semibold transition ${!register ? 'bg-white text-brand shadow-sm' : 'text-muted hover:text-ink'}`}>Вход</Link>
            <Link to="/register" state={state} aria-current={register ? 'page' : undefined} className={`rounded-lg px-2 py-2.5 text-center text-sm font-semibold transition ${register ? 'bg-white text-brand shadow-sm' : 'text-muted hover:text-ink'}`}>Регистрация</Link>
          </nav>
          <AuthForm register={register} />
          <div className="my-5 flex items-center gap-3 text-[11px] text-muted"><span className="h-px flex-1 bg-line" />или начни с прогулки<span className="h-px flex-1 bg-line" /></div>
          <Link to="/catalog" className="button-secondary w-full">Продолжить как гость<ArrowRight className="size-4" /></Link>
          <p className="mt-4 text-center text-xs leading-5 text-muted">Знакомиться с местами можно без аккаунта.</p>
          {register && <p className="mt-4 text-[11px] leading-5 text-muted">Email используется для входа в аккаунт. Пароль хранится в защищённом виде.</p>}
        </div>
        <div className="mt-8 flex items-center justify-center gap-1.5 pt-3 text-[11px] text-muted lg:mt-auto lg:pt-8"><ShieldCheck className="size-3.5" />Любопытство — всё, что нужно для начала</div>
      </section>
  )
}
