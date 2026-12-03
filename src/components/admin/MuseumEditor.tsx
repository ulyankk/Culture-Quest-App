import {useEffect,useState} from 'react'
import {api} from '../../api'
import type {AdminMuseum,Library} from './types'
import {STATUSES} from './types'
import Field from './Field'
import AdminCardEditor from './AdminCardEditor'

export default function MuseumEditor({initial,library,onSaved,onDirty}:{initial:AdminMuseum;library:Library;onSaved:(m:AdminMuseum)=>void;onDirty:(v:boolean)=>void}) {
  const [m,setM]=useState(initial),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
  const set=(patch:Partial<AdminMuseum>)=>{setM(v=>({...v,...patch}));setDirty(true);onDirty(true);setMessage('')}
  useEffect(()=>{const warn=(e:BeforeUnloadEvent)=>{if(dirty){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty])
  const save=async()=>{setBusy(true);setMessage('');try{const result=await api<AdminMuseum>(`/admin/museums/${m.id}`,m);setM(result);setDirty(false);onDirty(false);onSaved(result);setMessage('Сохранено. Опубликованные изменения доступны всем после обновления страницы.')}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}
  return <form onSubmit={e=>{e.preventDefault();void save()}} className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-semibold">{m.name}</h2><p className="mt-1 text-xs text-muted">{dirty?'Есть несохранённые изменения':'Версия '+m.revision} · 3 задания · 10 карточек</p></div><button className="button-primary" disabled={busy}>{busy?'Сохраняем…':'Сохранить музей'}</button></div>
    {message&&<p role="status" className="rounded-xl border border-line bg-white p-4 text-sm">{message}</p>}
    <fieldset disabled={busy} className="space-y-6"><section className="grid gap-4 rounded-2xl bg-white p-5 sm:grid-cols-2">
      <Field label="Полное название" value={m.name} onChange={name=>set({name})} required/><Field label="Краткое название" value={m.shortName} onChange={shortName=>set({shortName})} required/>
      <label className="text-xs text-muted">Статус<select className="input mt-1" value={m.status} onChange={e=>set({status:e.target.value})}>{Object.entries(STATUSES).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
      <label className="text-xs text-muted">Тип музея<select className="input mt-1" value={m.kind} onChange={e=>set({kind:e.target.value as AdminMuseum['kind']})}><option value="gallery">Галерея</option><option value="city">Городской музей</option><option value="kremlin">Исторический комплекс</option></select></label>
      <Field label="Адрес" value={m.address} onChange={address=>set({address})} required/><Field label="Официальный сайт" value={m.website} onChange={website=>set({website})} type="url"/>
      <Field label="Широта (−90…90)" value={m.latitude} onChange={v=>set({latitude:Number(v)})} type="number" step="any" min={-90} max={90} required/><Field label="Долгота (−180…180)" value={m.longitude} onChange={v=>set({longitude:Number(v)})} type="number" step="any" min={-180} max={180} required/>
      <Field label="Описание музея" value={m.description} onChange={description=>set({description})} multiline required/><Field label="Правила посещения" value={m.accessNote} onChange={accessNote=>set({accessNote})} multiline/>
    </section>
    <p className="text-xs leading-6 text-muted">Черновик и архив скрыты в каталоге. «На проверке» виден в ознакомительном режиме. «Опубликован» доступен всем. При архивации полученные карточки сохраняются. Изменение вопросов влияет и на текущие прохождения; перед публикацией проверьте ответы и координаты.</p>
    {m.quests.map((q,qi)=><section key={q.id} className="space-y-3"><div className="grid gap-3 rounded-2xl bg-brand/5 p-4 sm:grid-cols-2"><Field label={`Задание ${qi+1}: название`} value={q.title} required onChange={title=>set({quests:m.quests.map(v=>v.id===q.id?{...v,title}:v)})}/><Field label="Описание задания" value={q.description} required onChange={description=>set({quests:m.quests.map(v=>v.id===q.id?{...v,description}:v)})}/></div>
      {m.cards.slice(qi*4,qi===2?10:qi*4+4).map((c,i)=><AdminCardEditor key={c.id} card={c} index={qi*4+i} library={library} onChange={card=>set({cards:m.cards.map(v=>v.id===card.id?card:v)})}/>)}</section>)}
    </fieldset><button disabled={busy} className="button-primary">Сохранить все изменения</button>
  </form>
}
