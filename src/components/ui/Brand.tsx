import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Brand({ light = false }: { light?: boolean }) {
  return <Link to="/" aria-label="КультурКвест — на главную" className={`inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
    <span className={`flex size-9 items-center justify-center rounded-xl ${light ? 'bg-white/15' : 'bg-brand text-white'}`}><Compass className="size-6" strokeWidth={1.7} /></span>
    КультурКвест<span className={`ml-0.5 hidden rounded-full px-2 py-1 text-[9px] font-bold tracking-widest min-[380px]:inline ${light ? 'bg-white/12 text-white/80' : 'bg-brand/8 text-brand'}`}>ПИЛОТ</span>
  </Link>
}
