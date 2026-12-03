import express, { type ErrorRequestHandler, type Request, type Response } from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import type pg from 'pg'
import { hashPassword, verifyPassword } from './password.js'
import { requestToken, tokenHash } from './session.js'
import { museumRouter } from './museums/router.js'
import { adminRouter } from './admin/router.js'

const COOKIE = 'cq_session'
const SESSION_MS = 7 * 24 * 60 * 60 * 1000
const credentials = z.object({
  email: z.string().trim().toLowerCase().max(254).email('Укажите корректный email.'),
  password: z.string().min(10, 'Пароль должен содержать минимум 10 символов.').max(128, 'Пароль должен содержать не больше 128 символов.'),
})
type UserRow = { id: string; email: string; created_at: Date; password_hash: string; status: string; role: string }
const publicUser = (user: UserRow) => ({ id: user.id, email: user.email, createdAt: user.created_at, role: user.role })


export function createApp(pool: pg.Pool, options: { production: boolean; origins: string[]; authLimit?: number; previewContent?: boolean }) {
  const app = express()
  app.disable('x-powered-by')
  app.use(helmet({
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    // Растровый режим Яндекс Карт не требует unsafe-eval. Разрешены только ресурсы SDK.
    contentSecurityPolicy: { directives: {
      scriptSrc: ["'self'", 'https://api-maps.yandex.ru', 'https://*.api-maps.yandex.ru', 'https://yastatic.net'],
      connectSrc: ["'self'", 'https://api-maps.yandex.ru', 'https://*.api-maps.yandex.ru', 'https://*.maps.yandex.net'],
      imgSrc: ["'self'", 'data:', 'https://api-maps.yandex.ru', 'https://*.api-maps.yandex.ru', 'https://*.maps.yandex.net', 'https://yastatic.net'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://api-maps.yandex.ru', 'https://*.api-maps.yandex.ru', 'https://yastatic.net'],
      workerSrc: ["'self'", 'data:', 'https://api-maps.yandex.ru', 'https://*.api-maps.yandex.ru', 'https://yastatic.net'],
    } },
  }))
  app.use('/api', (_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next() })
  app.use(cookieParser())
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
    const origin = req.get('origin')
    if ((origin && !options.origins.includes(origin)) || req.get('sec-fetch-site') === 'cross-site') {
      return res.status(403).json({ message: 'Запрос с этого сайта запрещён.' })
    }
    if (!req.is('application/json')) return res.status(415).json({ message: 'Ожидается JSON-запрос.' })
    next()
  })
  app.use('/api/v1/admin', express.json({ limit: '256kb' }))
  app.use(express.json({ limit: '8kb' }))
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, limit: options.authLimit ?? 20,
    standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Слишком много попыток. Попробуйте через 15 минут.' },
  })
  // Неизвестный email проходит такое же вычисление scrypt, как существующий.
  const dummyHash = hashPassword(randomBytes(32).toString('hex'))
  const cookieOptions = { httpOnly: true, secure: options.production, sameSite: 'lax' as const, path: '/' }

  async function newSession(client: pg.PoolClient, userId: string, req: Request) {
    const token = randomBytes(32).toString('hex')
    const previous = requestToken(req)
    if (previous) await client.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash(previous)])
    await client.query('DELETE FROM sessions WHERE expires_at <= now()')
    await client.query('INSERT INTO sessions(token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
      [tokenHash(token), userId, new Date(Date.now() + SESSION_MS)])
    return token
  }

  app.get('/api/v1/health', async (_req, res) => {
    await pool.query('SELECT 1')
    res.json({ status: 'ok', database: 'connected' })
  })

  app.post('/api/v1/auth/register', authLimiter, async (req, res) => {
    const parsed = credentials.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Проверьте поля формы.', fields: z.flattenError(parsed.error).fieldErrors })
    const { email, password } = parsed.data
    const passwordHash = await hashPassword(password)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const result = await client.query<UserRow>('INSERT INTO users(email, password_hash) VALUES ($1, $2) RETURNING *', [email, passwordHash])
      const user = result.rows[0]
      const token = await newSession(client, user.id, req)
      await client.query('COMMIT')
      res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS })
      res.status(201).json({ user: publicUser(user) })
    } catch (error) {
      await client.query('ROLLBACK')
      if ((error as { code?: string }).code === '23505') return res.status(409).json({ message: 'Этот email уже зарегистрирован. Войдите в аккаунт.' })
      throw error
    } finally { client.release() }
  })

  app.post('/api/v1/auth/login', authLimiter, async (req, res) => {
    const parsed = credentials.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ message: 'Проверьте поля формы.', fields: z.flattenError(parsed.error).fieldErrors })
    const { email, password } = parsed.data
    const result = await pool.query<UserRow>('SELECT * FROM users WHERE email = $1', [email])
    const user = result.rows[0]
    const valid = await verifyPassword(password, user?.password_hash ?? await dummyHash)
    if (!user || !valid || user.status !== 'active') return res.status(401).json({ message: 'Неверный email или пароль.' })
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const token = await newSession(client, user.id, req)
      await client.query('COMMIT')
      res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_MS })
      res.json({ user: publicUser(user) })
    } catch (error) { await client.query('ROLLBACK'); throw error }
    finally { client.release() }
  })

  app.post('/api/v1/auth/logout', async (req, res) => {
    const token = requestToken(req)
    if (token) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash(token)])
    res.clearCookie(COOKIE, cookieOptions)
    res.status(204).end()
  })

  app.get('/api/v1/me', async (req, res) => {
    const token = requestToken(req)
    if (!token) return res.status(401).json({ message: 'Войдите, чтобы открыть аккаунт.' })
    const result = await pool.query<UserRow>(
      `SELECT u.* FROM users u JOIN sessions s ON s.user_id = u.id
       WHERE s.token_hash = $1 AND s.expires_at > now() AND u.status = 'active'`, [tokenHash(token)])
    if (!result.rows[0]) {
      res.clearCookie(COOKIE, cookieOptions)
      return res.status(401).json({ message: 'Сессия завершилась. Войдите снова.' })
    }
    res.json({ user: publicUser(result.rows[0]) })
  })

  app.use('/api/v1/admin',adminRouter(pool))
  app.use('/api/v1',museumRouter(pool,options.previewContent ?? !options.production))
  app.use('/api', (_req, res) => res.status(404).json({ message: 'Такой API-метод не найден.' }))
  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error.type === 'entity.too.large') return void res.status(413).json({ message: 'Запрос слишком большой.' })
    if (error.type === 'entity.parse.failed') return void res.status(400).json({ message: 'Некорректный JSON.' })
    console.error('Ошибка API:', typeof error.code === 'string' ? error.code : 'internal_error')
    res.status(503).json({ message: 'Сервис временно недоступен. Повторите попытку чуть позже.' })
  }
  app.use(onError)
  return app
}
