import { useCallback, useState } from 'react'
import { ArrowLeft, Trophy } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import type { AnswerResult, Museum, Visit } from '../domain/museums'
import { useApiResource } from '../hooks/useApiResource'
import { useQuestAnswer } from '../hooks/useQuestAnswer'
import AppFrame from '../components/layout/AppFrame'
import PreviewNotice from '../components/museums/PreviewNotice'
import ResourceStatus from '../components/ui/ResourceStatus'
import QuestQuestion from '../components/quests/QuestQuestion'
import QuestProgress from '../components/quests/QuestProgress'
import QuestFeedback from '../components/quests/QuestFeedback'

export default function QuestPage() {
  const { id = '' } = useParams()
  return <QuestSession key={id} id={id} />
}

function QuestSession({ id }: { id: string }) {
  const { data,setData,loading,error,reload } = useApiResource<{ visit: Visit }>(`/visit-sessions/${encodeURIComponent(id)}`)
  const [result,setResult] = useState<AnswerResult | null>(null)
  const onResult = useCallback((value: AnswerResult) => { setData({ visit:value.visit }); setResult(value) }, [setData])
  const answer = useQuestAnswer(id,onResult)
  const visit = data?.visit
  const step = visit?.steps.find((step) => step.id===visit.currentStepId)
  const suggestions = useApiResource<{ items: Museum[] }>('/venues')
  return <AppFrame wide>
    <Link to={visit ? `/museums/${visit.museumSlug}` : '/catalog'} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-brand"><ArrowLeft className="size-4" />К музею</Link>
    <header><p className="text-xs font-semibold uppercase tracking-widest text-brand">Открываем музей шаг за шагом</p><h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">{visit?.museumName || 'Твой маршрут'}</h1></header>
    {visit?.preview && <PreviewNotice />}
    <ResourceStatus loading={loading} error={error} onRetry={reload} />
    {visit && <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1fr_300px]"><div>
      {result?.correct ? <QuestFeedback result={result} onContinue={() => setResult(null)} /> : visit.status==='completed' ? <section className="rounded-3xl border border-line bg-white p-8"><Trophy className="mb-5 size-12 text-accent" /><h2 className="text-3xl font-semibold tracking-tight text-ink">Десять историй — в коллекции</h2><p className="mt-4 text-sm leading-7 text-muted">Все три задания пройдены. Карточки и достижения сохранены в аккаунте.</p><Link to="/collection" className="button-primary mt-6">Открыть коллекцию</Link><h3 className="mt-8 font-semibold text-ink">Следующее открытие</h3><p className="mt-2 text-xs text-muted">Другие музеи пилота, где можно продолжить коллекцию.</p><ul className="mt-3 space-y-2">{suggestions.data?.items.filter((museum) => museum.id!==visit.museumId).map((museum) => <li key={museum.id}><Link className="text-sm font-semibold text-brand" to={`/museums/${museum.slug}`}>{museum.shortName}</Link></li>)}</ul></section> : step ? <>
        <QuestQuestion step={step} card={visit.cards.find((card) => card.id===step.cardId)} busy={answer.busy || !!answer.pending} onAnswer={(option) => answer.answer(step.id,option)} />
        {result && !result.correct && <p role="alert" className="mt-4 rounded-xl border border-danger/15 bg-white p-4 text-sm text-danger">{result.message}</p>}
      </> : <ResourceStatus error="Сейчас нет доступного шага. Обновите маршрут." onRetry={reload} />}
      <ResourceStatus error={answer.error} />
      {answer.pending && !answer.busy && <aside className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-xs leading-6 text-amber-950">Ответ ещё не подтверждён сервером. Прогресс не потерян; повторная отправка не выдаст дубликаты карточек.</p><button className="button-secondary mt-3" onClick={answer.retry}>Повторить отправку</button></aside>}
    </div><QuestProgress visit={visit} /></div>}
  </AppFrame>
}
