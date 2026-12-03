import { useCallback, useEffect, useRef, useState } from 'react'
import { api, ApiError } from '../api'
import { useAuth } from '../auth'
import type { AnswerResult } from '../domain/museums'

type Pending = { stepId: string; optionId: string; idempotencyKey: string }
export function useQuestAnswer(visitId: string, onResult: (result: AnswerResult) => void) {
  const { user } = useAuth()
  const storageKey = `cq-answer:${user!.id}:${visitId}`
  const read = () => {
    try { const value = JSON.parse(localStorage.getItem(storageKey) || 'null'); return value && ['stepId','optionId','idempotencyKey'].every((key) => typeof value[key]==='string') ? value as Pending : null }
    catch { return null }
  }
  const [pending,setPending] = useState<Pending | null>(read)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const inFlight = useRef(false)
  const send = useCallback(async (payload: Pending) => {
    if (inFlight.current) return
    inFlight.current=true; setBusy(true); setError(''); setPending(payload)
    let persisted = true
    try { localStorage.setItem(storageKey,JSON.stringify(payload)) } catch { persisted=false }
    try {
      const result = await api<AnswerResult>(`/visit-sessions/${visitId}/answers`,payload)
      try { localStorage.removeItem(storageKey) } catch { /* Ответ подтверждён сервером. */ }
      setPending(null); onResult(result)
    } catch (error) {
      if (error instanceof ApiError && error.status!==0 && error.status!==503) {
        try { localStorage.removeItem(storageKey) } catch { /* Без изменения подтверждённого прогресса. */ }
        setPending(null)
      }
      setError(`${error instanceof Error ? error.message : 'Ответ пока не подтверждён.'}${!persisted ? ' Не закрывайте вкладку: локальное сохранение недоступно.' : ''}`)
    } finally { inFlight.current=false; setBusy(false) }
  }, [storageKey,visitId,onResult])
  const retry = useCallback(() => { if (pending) void send(pending) }, [pending,send])
  useEffect(() => { window.addEventListener('online',retry); return () => window.removeEventListener('online',retry) }, [retry])
  return { pending,busy,error,retry,answer: (stepId: string,optionId: string) => void send({ stepId,optionId,idempotencyKey:crypto.randomUUID() }) }
}
