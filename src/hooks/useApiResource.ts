import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'

export function useApiResource<T>(path: string) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const reload = useCallback(() => setRevision((value) => value + 1), [])
  useEffect(() => {
    let cancelled = false
    setLoading(true); setError('')
    void api<T>(path).then((result) => { if (!cancelled) setData(result) })
      .catch((error: unknown) => { if (!cancelled) setError(error instanceof Error ? error.message : 'Не удалось загрузить данные.') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [path, revision])
  return { data, setData, loading, error, reload }
}

export function useDebouncedValue(value: string, delay = 250) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => { const timer = setTimeout(() => setDebounced(value), delay); return () => clearTimeout(timer) }, [value, delay])
  return debounced
}
