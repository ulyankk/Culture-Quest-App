import {useEffect,useState} from 'react'
import {useAuth} from '../auth'
import {api} from '../api'
import AppFrame from '../components/layout/AppFrame'
import AdminLogin from '../components/admin/AdminLogin'
import MuseumEditor from '../components/admin/MuseumEditor'
import AdminReport from '../components/admin/AdminReport'
import {STATUSES,type AdminMuseum,type MuseumItem,type Library} from '../components/admin/types'

export default function AdminPage(){
  const {user,loading,logout}=useAuth(),[tab,setTab]=useState<'content'|'report'>('content'),[items,setItems]=useState<MuseumItem[]>([]),[library,setLibrary]=useState<Library>({assets:[],tags:[]}),[selected,setSelected]=useState<AdminMuseum|null>(null),[name,setName]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[dirty,setDirty]=useState(false)
  const load=async()=>{const [list,lib]=await Promise.all([api<{items:MuseumItem[]}>('/admin/museums'),api<Library>('/admin/library')]);setItems(list.items);setLibrary(lib)}
  useEffect(()=>{if(user?.role==='admin'){setBusy(true);load().catch(e=>setError(e.message)).finally(()=>setBusy(false))}},[user?.id,user?.role])
  const canLeave=()=>!dirty||window.confirm('Есть несохранённые изменения. Перейти без сохранения?')
  const open=async(id:string)=>{if(!canLeave())return;setError('');setBusy(true);try{setSelected(await api<AdminMuseum>(`/admin/museums/${id}`));setDirty(false)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
  const create=async()=>{if(!canLeave())return;setBusy(true);setError('');try{const m=await api<AdminMuseum>('/admin/museums',{name});setSelected(m);setDirty(false);setName('');await load()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
  if(loading)return <AppFrame><p>Проверяем доступ…</p></AppFrame>
  if(!user)return <AppFrame><AdminLogin/></AppFrame>
  if(user.role!=='admin')return <AppFrame><h1 className="text-2xl font-semibold">Недостаточно прав</h1><p className="my-4">Этот раздел доступен администраторам.</p><button onClick={()=>void logout()} className="button-secondary">Выйти и сменить аккаунт</button></AppFrame>
  return <AppFrame wide><div className="mb-7 flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-widest text-brand">КультурКвест / Управление</p><h1 className="mt-2 text-3xl font-semibold">Панель администратора</h1><p className="mt-2 text-xs text-muted">{user.email}</p></div><button className="button-secondary" onClick={()=>{if(canLeave())void logout()}}>Выйти</button></div>
    <nav aria-label="Разделы управления" className="mb-7 flex gap-3">{[['content','Музеи и задания'],['report','Сводный отчёт']].map(([v,l])=><button key={v} aria-current={tab===v?'page':undefined} className={tab===v?'button-primary':'button-secondary'} onClick={()=>{if(canLeave()){setTab(v as typeof tab);setSelected(null);setDirty(false)}}}>{l}</button>)}</nav>
    {error&&<p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-danger">{error} <button className="underline" onClick={()=>void load().catch(e=>setError(e.message))}>Обновить список</button></p>}
    {tab==='report'?<AdminReport museums={items}/>:<div className="grid items-start gap-6 lg:grid-cols-[270px_1fr]"><aside className="space-y-4"><form className="rounded-2xl bg-white p-4" onSubmit={e=>{e.preventDefault();void create()}}><label className="text-xs font-medium text-muted">Новый музей<input className="input my-3" placeholder="Название музея" minLength={2} maxLength={200} required value={name} onChange={e=>setName(e.target.value)}/></label><button disabled={busy} className="button-primary w-full">Добавить музей</button></form><div className="space-y-2">{items.map(m=><button key={m.id} disabled={busy} onClick={()=>void open(m.id)} className={`w-full rounded-xl border p-4 text-left ${selected?.id===m.id?'border-brand bg-brand/5':'border-line bg-white'}`}><span className="block text-sm font-semibold">{m.name}</span><span className="mt-1 block text-xs text-muted">{STATUSES[m.status]}</span></button>)}</div></aside>
      {busy?<p role="status">Загружаем…</p>:selected?<MuseumEditor key={selected.id} initial={selected} library={library} onDirty={setDirty} onSaved={m=>{setSelected(m);void load().catch(e=>setError(e.message))}}/>:<div className="rounded-3xl border border-dashed border-line bg-white p-10"><h2 className="text-xl font-semibold">Выберите музей или создайте новый</h2><p className="mt-3 text-sm leading-7 text-muted">Укажите координаты, заполните три задания и десять вопросов, выберите дизайны и редкость наград. Сохраните черновик или опубликуйте музей для всех посетителей.</p></div>}</div>}
  </AppFrame>
}
