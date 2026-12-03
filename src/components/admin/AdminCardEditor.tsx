import type {AdminCard,Library} from './types'
import {RARITIES} from '../../domain/museums'
import Field from './Field'
import CardArtwork from '../collection/CardArtwork'
export default function AdminCardEditor({card,index,library,onChange}:{card:AdminCard;index:number;library:Library;onChange:(card:AdminCard)=>void}) {
  const set=(patch:Partial<AdminCard>)=>onChange({...card,...patch})
  return <details className="rounded-2xl border border-line bg-white p-4"><summary className="cursor-pointer font-semibold">{index+1}. {card.title} <span className="ml-2 text-xs text-brand">{RARITIES[card.rarity].label}</span></summary>
    <div className="mt-5 grid gap-5 lg:grid-cols-[150px_1fr]"><div><CardArtwork {...card} imageAlt={card.title} className="rounded-xl"/><p className="mt-2 text-xs text-muted">Дизайн из общей библиотеки</p></div><div className="space-y-4">
      <Field label="Название карточки" value={card.title} onChange={title=>set({title})} required/>
      <Field label="Описание / история перед вопросом" value={card.description} onChange={description=>set({description})} multiline required/>
      <div className="grid gap-3 sm:grid-cols-2"><label className="text-xs text-muted">Редкость<select className="input mt-1" value={card.rarity} onChange={e=>set({rarity:e.target.value as AdminCard['rarity']})}>{Object.entries(RARITIES).map(([v,r])=><option key={v} value={v}>{r.label}</option>)}</select></label>
      <label className="text-xs text-muted">Дизайн<select className="input mt-1" value={card.imageUrl} onChange={e=>set({imageUrl:e.target.value})}>{library.assets.map(a=><option key={a} value={a}>{a.split('/').pop()?.replace('.png','')}</option>)}</select></label></div>
      <div className="flex flex-wrap gap-2">{library.tags.map(t=><label key={t.slug} className="flex items-center gap-1 rounded-full bg-paper px-2 py-1 text-xs"><input type="checkbox" checked={card.tags.includes(t.slug)} onChange={e=>set({tags:e.target.checked?[...card.tags,t.slug]:card.tags.filter(s=>s!==t.slug)})}/>{t.label}</label>)}</div>
      <Field label="Вопрос" value={card.question} onChange={question=>set({question})} multiline required/>
      <fieldset><legend className="mb-2 text-xs font-medium text-muted">Варианты — отметьте правильный ответ</legend><div className="space-y-2">{card.options.map((o,i)=><label key={o.id} className="flex items-center gap-3"><input aria-label={`Верный ответ ${i+1}`} type="radio" name={`answer-${card.id}`} checked={o.id===card.correctOption} onChange={()=>set({correctOption:o.id})}/><input aria-label={`Текст ответа ${i+1}`} className="input" required value={o.label} onChange={e=>set({options:card.options.map((v,n)=>n===i?{...v,label:e.target.value}:v)})}/></label>)}</div></fieldset>
      <Field label="Объяснение после правильного ответа" value={card.explanation} onChange={explanation=>set({explanation})} multiline required/>
    </div></div>
  </details>
}
