import { Trophy } from 'lucide-react'
import type { Achievement } from '../../domain/museums'

export default function AchievementList({ achievements }: { achievements: Achievement[] }) {
  return <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{achievements.map((item) => <article key={item.id} className={`rounded-2xl border bg-white p-5 ${item.acquiredAt ? 'border-amber-300' : 'border-line'}`}>
    <span className={`mb-4 inline-flex size-12 items-center justify-center rounded-2xl ${item.acquiredAt ? 'bg-amber-100 text-amber-700' : 'bg-paper text-muted'}`}><Trophy className="size-6" /></span>
    <h2 className="font-semibold text-ink">{item.title}</h2><p className="mt-2 text-sm leading-6 text-muted">{item.description}</p>
    <progress className="mt-4 h-2 w-full accent-brand" max={item.requiredCards} value={Math.min(item.progress, item.requiredCards)} aria-label={`Прогресс: ${item.title}`} />
    <p className="mt-2 text-xs text-muted">{item.acquiredAt ? `Получено ${new Date(item.acquiredAt).toLocaleDateString('ru-RU')}${item.previewReward ? ' · прототип' : ''}` : `${Math.min(item.progress, item.requiredCards)} из ${item.requiredCards} карточек`}</p>
  </article>)}</div>
}
