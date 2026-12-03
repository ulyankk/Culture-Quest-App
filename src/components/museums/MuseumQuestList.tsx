import { ArrowRight, LockKeyhole } from 'lucide-react'
import type { Quest } from '../../domain/museums'

export default function MuseumQuestList({ quests }: { quests: Quest[] }) {
  return <section aria-labelledby="quests-heading" className="mt-10"><h2 id="quests-heading" className="text-2xl font-semibold tracking-tight text-ink">Три задания — десять историй</h2><p className="mt-2 text-sm leading-6 text-muted">Карточки выдаются за завершение задания. Чем дальше проходишь, тем сложнее открытие.</p><ol className="mt-5 grid gap-4 md:grid-cols-3">{quests.map((quest) => <li key={quest.id} className="rounded-2xl border border-line bg-white p-5"><span className="mb-4 inline-flex size-9 items-center justify-center rounded-xl bg-brand/7 font-semibold text-brand">{quest.sortOrder}</span><h3 className="font-semibold text-ink">{quest.title}</h3><p className="mt-3 text-sm leading-6 text-muted">{quest.description}</p><p className="mt-4 flex items-center gap-2 text-xs font-semibold text-brand">{quest.sortOrder > 1 ? <LockKeyhole className="size-3.5" /> : <ArrowRight className="size-3.5" />}{quest.stepCount} шага · {quest.rewardCardIds.length} карточки</p></li>)}</ol></section>
}
