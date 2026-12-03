export type User = { id: string; email: string; createdAt: string; role: 'visitor' | 'admin' }

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields?: Record<string, string[]>) { super(message) }
}

export async function api<T>(path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
  } catch { throw new ApiError('Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.', 0) }
  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(data?.message ?? 'Сервис временно недоступен. Попробуйте ещё раз.', response.status, data?.fields)
  if (data === null) throw new ApiError('Сервер вернул неожиданный ответ. Попробуйте ещё раз.', 0)
  return data as T
}
