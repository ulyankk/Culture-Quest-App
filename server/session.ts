import { createHash } from 'node:crypto'
import type { Request, RequestHandler } from 'express'
import type pg from 'pg'

export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex')
export function requestToken(req: Request): string | undefined {
  const token = req.cookies?.cq_session
  return typeof token === 'string' && /^[a-f0-9]{64}$/.test(token) ? token : undefined
}

export function requireUser(pool: pg.Pool): RequestHandler {
  return async (req, res, next) => {
    const token = requestToken(req)
    if (!token) return void res.status(401).json({ message: 'Для личной коллекции и сохранения прогресса войдите в аккаунт.' })
    const result = await pool.query(
      `SELECT u.id, u.email, u.role FROM users u JOIN sessions s ON s.user_id = u.id
       WHERE s.token_hash = $1 AND s.expires_at > now() AND u.status = 'active'`, [tokenHash(token)])
    if (!result.rows[0]) return void res.status(401).json({ message: 'Сессия завершилась. Войдите снова.' })
    res.locals.user = result.rows[0]
    next()
  }
}
