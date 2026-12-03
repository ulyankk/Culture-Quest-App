import { ArrowDown, MapPin } from 'lucide-react'
import Brand from '../ui/Brand'
import StoryArt from './StoryArt'

export default function AuthIntro() {
  return (
    <section aria-labelledby="intro-heading" className="relative overflow-hidden bg-brand px-6 pb-8 pt-6 text-white sm:px-10 sm:pt-9 lg:px-12 lg:pb-10">
        <div className="pointer-events-none absolute -right-24 -top-28 size-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-72 -left-56 size-[580px] rounded-full border border-white/10" />
        <Brand light />
        <div className="relative mt-6 sm:mt-10 lg:mt-16">
          <p className="mb-5 hidden items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#d7c6f8] sm:flex"><span className="size-1.5 rounded-full bg-[#ff9b74]" />Город ближе, чем кажется</p>
          <h1 id="intro-heading" className="max-w-[470px] text-[28px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[clamp(2rem,4vw,3.45rem)]">Открывай места.<br />Собирай <span className="text-[#ffc7a8]">истории.</span></h1>
          <p className="mt-5 hidden max-w-[355px] text-sm leading-7 text-[#e0d1f8] sm:block">Культурные места Москвы, короткие квесты и&nbsp;карточки, которые сохранят твои открытия.</p>
        </div>
        <StoryArt />
        <div className="relative mt-7 hidden items-center gap-3 border-t border-white/15 pt-5 sm:flex lg:mt-7">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/20"><MapPin className="size-4" /></span>
          <div><p className="text-xs font-semibold">Начинаем с Москвы</p><p className="mt-0.5 text-[11px] text-[#d7c6f8]">Маленькие открытия. Большой город.</p></div>
          <ArrowDown className="ml-auto size-4 text-white/60" />
        </div>
      </section>
  )
}
