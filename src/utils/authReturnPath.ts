export function authReturnPath(state: unknown) {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' && /^\/(?:catalog|collection|account|museums\/[a-z0-9-]+|visits\/[a-f0-9-]+)(?:[?#].*)?$/.test(from) ? from : '/catalog'
}
