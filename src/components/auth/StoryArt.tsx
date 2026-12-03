import { Sparkles } from 'lucide-react'

export default function StoryArt() {
  return <div className="story-art relative mx-auto mt-10 hidden h-[270px] w-full max-w-[460px] lg:block" aria-hidden="true">
    <svg className="absolute inset-0 size-full" viewBox="0 0 460 270" fill="none">
      <path d="M-30 240C55 80 130 330 255 151S417 42 492 80" stroke="#c3a5ff" strokeWidth="2" strokeDasharray="5 8" />
      <circle cx="52" cy="179" r="7" fill="#ed3f0e" stroke="#fff" strokeWidth="3" />
      <circle cx="402" cy="61" r="7" fill="#fff" /><path d="m380 221 5-13 5 13 13 5-13 5-5 13-5-13-13-5Z" fill="#f8b695" />
      <path d="m87 41 3-9 3 9 9 3-9 3-3 9-3-9-9-3Z" fill="white" />
    </svg>
    <div className="absolute left-[22%] top-6 h-[220px] w-[158px] -rotate-12 rounded-2xl border border-white/30 bg-[#e6d9fd] p-3 shadow-xl">
      <div className="flex h-[153px] items-end justify-center overflow-hidden rounded-xl bg-[#bfa0ef] px-4">
        <div className="h-[127px] w-full rounded-t-full border-[12px] border-[#7741bf] bg-[#d9c2f7]"><div className="mx-auto mt-8 h-20 w-5 rounded-t-full bg-[#a679dd]" /></div>
      </div><div className="mt-3 h-1.5 w-20 rounded-full bg-[#8051b6]" /><div className="mt-2 h-1 w-12 rounded-full bg-[#b397d4]" />
    </div>
    <div className="absolute left-[48%] top-12 h-[220px] w-[158px] rotate-12 rounded-2xl border border-white/50 bg-[#fff8ed] p-3 shadow-2xl">
      <div className="relative flex h-[153px] items-end justify-center overflow-hidden rounded-xl bg-[#f1a37a]">
        <div className="absolute right-4 top-4 size-10 rounded-full bg-[#ffdc9a]" />
        <svg viewBox="0 0 130 130" className="relative w-full" fill="none"><path d="M0 130 45 42 79 130Z" fill="#dc693d" /><path d="m45 42 11 22-11-7-10 7Z" fill="#ffead6" /><path d="m39 130 51-67 40 67Z" fill="#a94c36" /><path d="m90 63 12 20-13-7-12 5Z" fill="#fbd5b5" /></svg>
      </div><div className="mt-3 h-1.5 w-24 rounded-full bg-[#9e573b]" /><div className="mt-2 h-1 w-16 rounded-full bg-[#dbb398]" />
    </div>
    <span className="absolute bottom-0 left-[31%] rounded-full border border-white/25 bg-[#7030dc] px-4 py-2 text-[11px] font-medium text-white shadow-lg"><Sparkles className="mr-1.5 inline size-3.5 text-[#ffc7a8]" />У каждого открытия — своя история</span>
  </div>
}
