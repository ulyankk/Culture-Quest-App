import { useEffect, useState } from 'react'
import type { Card, QuestStep } from '../../domain/museums'
import CardArtwork from '../collection/CardArtwork'

export default function QuestQuestion({ step, card, busy, onAnswer }: { step: QuestStep; card?: Card; busy: boolean; onAnswer: (optionId: string) => void }) {
  const [choice,setChoice] = useState('')
  useEffect(() => setChoice(''), [step.id])
  return <article className="overflow-hidden rounded-3xl border border-line bg-white"><div className="grid sm:grid-cols-[0.7fr_1fr]">
    {card && <CardArtwork {...card} />}
    <div className="p-5 sm:p-7"><p className="text-xs font-semibold text-brand">Задание {step.questOrder} · {step.questTitle}</p><h2 className="mt-3 text-2xl font-semibold tracking-tight text-ink">{step.title}</h2><p className="mt-4 rounded-2xl bg-paper p-4 text-sm leading-7 text-ink">{step.story}</p>
      <form className="mt-6" onSubmit={(event) => { event.preventDefault(); if (choice && !busy) onAnswer(choice) }}><fieldset disabled={busy}><legend className="mb-4 text-base font-semibold text-ink">{step.question}</legend><div className="space-y-2">{step.options.map((option) => <label key={option.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-6 ${choice===option.id ? 'border-brand bg-brand/5 text-brand' : 'border-line text-ink'}`}><input type="radio" name={step.id} value={option.id} checked={choice===option.id} onChange={() => setChoice(option.id)} className="mt-1.5 accent-brand" required /><span>{option.label}</span></label>)}</div></fieldset><button disabled={!choice || busy} className="button-primary mt-5 w-full">{busy ? 'Сохраняем ответ…' : 'Проверить ответ'}</button></form>
    </div>
  </div></article>
}
