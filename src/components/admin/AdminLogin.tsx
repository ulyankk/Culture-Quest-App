import {useState} from 'react'
import {useAuth} from '../../auth'
import Field from './Field'
export default function AdminLogin(){
  const {authenticate}=useAuth(),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  return <form className="mx-auto max-w-md space-y-5 rounded-3xl bg-white p-7" onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{await authenticate('login',email,password)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}}><h1 className="text-2xl font-semibold">Вход администратора</h1><p className="text-sm text-muted">Управление музеями, заданиями и коллекционными карточками.</p><Field label="Email" value={email} onChange={setEmail} type="email" autoComplete="username" required/><Field label="Пароль" value={password} onChange={setPassword} type="password" autoComplete="current-password" required/>{error&&<p role="alert" className="text-sm text-danger">{error}</p>}<button disabled={busy} className="button-primary w-full">{busy?'Входим…':'Войти в панель'}</button></form>
}
