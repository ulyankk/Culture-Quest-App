import { Check, LockKeyhole } from 'lucide-react'
import type { Visit } from '../../domain/museums'

export default function QuestProgress({ visit }: { visit: Visit }) {
  const groups = [...new Set(visit.steps.map((step) => step.questId))]
  return <aside aria-label="Прогресс маршрута" className="rounded-2xl border border-line bg-white p-5"><h2 className="font-semibold text-ink">Твой маршрут</h2><progress aria-label="Шаги маршрута" max={visit.totalSteps || 10} value={visit.completedSteps} className="mt-4 h-2 w-full accent-brand" /><p className="mt-2 text-xs text-muted">Пройдено {visit.completedSteps} из {visit.totalSteps} шагов</p><ol className="mt-5 space-y-4">{groups.map((id) => {
    const steps = visit.steps.filter((step) => step.questId===id)
    const completed = steps.every((step) => step.completed)
    return <li key={id} className="flex gap-3"><span className={`flex size-7 shrink-0 items-center justify-center rounded-lg text-xs ${completed ? 'bg-brand text-white' : 'bg-paper text-muted'}`}>{completed ? <Check className="size-4" /> : <LockKeyhole className="size-3.5" />}</span><div><p className="text-xs font-semibold leading-5 text-ink">{steps[0].questTitle}</p><p className="mt-1 text-[11px] text-muted">{steps.filter((step) => step.completed).length} / {steps.length} · {steps.length} карточки</p></div></li>
  })}</ol></aside>
}
