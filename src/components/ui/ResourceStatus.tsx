import { LoaderCircle } from 'lucide-react'

export default function ResourceStatus({ loading, error, onRetry }: { loading?: boolean; error?: string; onRetry?: () => void }) {
  if (error) return <div role="alert" className="my-6 rounded-2xl border border-danger/15 bg-white p-6"><p className="text-sm leading-6 text-danger">{error}</p>{onRetry && <button className="button-secondary mt-4" onClick={onRetry}>Повторить</button>}</div>
  if (loading) return <p role="status" className="my-8 flex items-center gap-2 text-sm text-muted"><LoaderCircle className="size-4 animate-spin" />Загружаем истории…</p>
  return null
}
