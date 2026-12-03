type Props = { error: string; onRetry: () => void }

export default function MapStatus({ error, onRetry }: Props) {
  return (
    <div role={error ? 'alert' : 'status'} className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-paper p-6 text-center">
      <p className={`max-w-md text-sm leading-6 ${error ? 'text-danger' : 'text-muted'}`}>{error || 'Загружаем Яндекс Карты…'}</p>
      {error && <button className="button-secondary" onClick={onRetry}>Попробовать снова</button>}
    </div>
  )
}
