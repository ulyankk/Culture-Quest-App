import { CheckCircle2, Sparkles } from 'lucide-react'
import type { AnswerResult } from '../../domain/museums'
import CardArtwork from '../collection/CardArtwork'
import RarityBadge from '../collection/RarityBadge'

export default function QuestFeedback({ result, onContinue }: { result: AnswerResult; onContinue: () => void }) {
  const rewards = result.visit.cards.filter((card) => result.rewardCardIds.includes(card.id))
  return <section aria-label="Результат ответа" className="rounded-3xl border border-brand/20 bg-white p-6 sm:p-8"><span className="mb-4 inline-flex size-12 items-center justify-center rounded-2xl bg-brand/7 text-brand">{result.questCompleted ? <Sparkles className="size-6" /> : <CheckCircle2 className="size-6" />}</span><h2 className="text-2xl font-semibold tracking-tight text-ink">{result.questCompleted ? 'Задание пройдено!' : 'Верно, открытие сохранено'}</h2><p className="mt-4 text-sm leading-7 text-muted">{result.explanation}</p>
    {rewards.length > 0 && <><p className="mb-3 mt-5 text-sm font-semibold text-brand">В коллекции — {rewards.length} новые карточки</p><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{rewards.map((card) => <article key={card.id} className="overflow-hidden rounded-xl border border-line"><CardArtwork {...card} /><div className="p-2"><RarityBadge rarity={card.rarity} /><h3 className="mt-1 text-xs font-semibold text-ink">{card.title}</h3></div></article>)}</div></>}
    {result.questCompleted && rewards.length===0 && <p className="mt-4 text-sm text-muted">Эти карточки уже есть в твоей коллекции — дубликаты не создаются.</p>}
    {result.achievementIds.length>0 && <p className="mt-4 text-sm font-semibold text-brand">Получено достижений: {result.achievementIds.length}. Они доступны в коллекции.</p>}
    <button onClick={onContinue} className="button-primary mt-6">{result.visit.status==='completed' ? 'Посмотреть результат маршрута' : 'Продолжить'}</button>
  </section>
}
