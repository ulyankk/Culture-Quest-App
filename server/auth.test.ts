import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID, createHash } from 'node:crypto'
import pg from 'pg'
import request from 'supertest'
import { createApp } from './app.js'
import { migrate } from './migrate.js'
import { seedMuseums } from './museums/seed.js'
import './config.js'
import { verifyPassword } from './password.js'

const url = process.env.TEST_DATABASE_URL
if (!url || !new URL(url).pathname.endsWith('_test') || url === process.env.DATABASE_URL) {
  throw new Error('Укажите отдельную TEST_DATABASE_URL с именем базы, оканчивающимся на _test. npm run setup:local создаёт её автоматически.')
}
const pool = new pg.Pool({ connectionString: url, connectionTimeoutMillis: 5000 })
const options = { production: false, origins: ['http://127.0.0.1:5173'], authLimit: 100 }
const app = createApp(pool, options)
const email = `test-${randomUUID()}@example.test`
const password = 'Тестовый-пароль-42!'
const emails = [email]
const cookieOf = (res: request.Response) => {
  const headers = res.headers['set-cookie'] as unknown as string[]
  return headers[0].split(';')[0]
}

before(async () => { await migrate(pool); await seedMuseums(pool) })
after(async () => {
  try { await pool.query('DELETE FROM users WHERE email = ANY($1::text[])', [emails]) }
  finally { await pool.end() }
})

describe('Этап 1: реальные API и PostgreSQL', { concurrency: false }, () => {
  it('проверяет поля на сервере', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ email: 'bad', password: '123' })
    assert.equal(res.status, 400)
    assert.ok(res.body.fields.email)
    assert.ok(res.body.fields.password)
    assert.equal((await request(app).post('/api/v1/auth/login').send({})).status, 400)
  })

  it('регистрирует, нормализует email, хеширует пароль и создаёт HttpOnly-сессию', async () => {
    const res = await request(app).post('/api/v1/auth/register').set('Origin', options.origins[0])
      .send({ email: `  ${email.toUpperCase()}  `, password })
    assert.equal(res.status, 201)
    assert.equal(res.body.user.email, email)
    assert.deepEqual(Object.keys(res.body.user).sort(), ['createdAt', 'email', 'id', 'role'])
    assert.equal(res.body.user.role, 'visitor')
    const setCookie = String(res.headers['set-cookie'])
    assert.match(setCookie, /HttpOnly/)
    assert.match(setCookie, /SameSite=Lax/)
    assert.match(setCookie, /Max-Age=604800/)
    const row = (await pool.query('SELECT * FROM users WHERE email = $1', [email])).rows[0]
    assert.notEqual(row.password_hash, password)
    assert.ok(await verifyPassword(password, row.password_hash))
    const token = cookieOf(res).split('=')[1]
    const stored = (await pool.query('SELECT token_hash FROM sessions WHERE user_id = $1', [row.id])).rows[0].token_hash
    assert.notEqual(stored, token)
    assert.equal(stored, createHash('sha256').update(token).digest('hex'))
    const profile = await request(app).get('/api/v1/me').set('Cookie', cookieOf(res))
    assert.equal(profile.status, 200)
    assert.equal(profile.body.user.email, email)
    assert.equal(profile.headers['cache-control'], 'no-store')
  })

  it('не создаёт дубликаты email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ email: email.toUpperCase(), password })
    assert.equal(res.status, 409)
    assert.equal((await pool.query('SELECT count(*) FROM users WHERE email = $1', [email])).rows[0].count, '1')
  })

  it('отклоняет неверный пароль и неизвестный email одинаковым сообщением', async () => {
    const badPassword = await request(app).post('/api/v1/auth/login').send({ email, password: 'wrong-password-42' })
    const missing = await request(app).post('/api/v1/auth/login').send({ email: 'absent@example.test', password })
    assert.equal(badPassword.status, 401)
    assert.equal(missing.status, 401)
    assert.equal(badPassword.body.message, missing.body.message)
  })

  it('входит и заменяет предыдущую сессию этого браузера', async () => {
    const first = await request(app).post('/api/v1/auth/login').send({ email, password })
    assert.equal(first.status, 200)
    const second = await request(app).post('/api/v1/auth/login').set('Cookie', cookieOf(first)).send({ email, password })
    assert.equal(second.status, 200)
    assert.notEqual(cookieOf(first), cookieOf(second))
    assert.equal((await request(app).get('/api/v1/me').set('Cookie', cookieOf(first))).status, 401)
    assert.equal((await request(app).get('/api/v1/me').set('Cookie', cookieOf(second))).status, 200)
  })

  it('закрывает профиль для гостя, оставляет каталог публичным', async () => {
    assert.equal((await request(app).get('/api/v1/me')).status, 401)
    const catalog = await request(app).get('/api/v1/venues')
    assert.equal(catalog.status, 200)
    assert.equal(catalog.body.items.length, 3)
    assert.equal((await request(app).get('/api/v1/me').set('Cookie', `cq_session=${'a'.repeat(64)}`)).status, 401)
  })

  it('отклоняет истёкшую сессию', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email, password })
    const token = cookieOf(login).split('=')[1]
    await pool.query('UPDATE sessions SET expires_at = now() - interval \'1 second\' WHERE token_hash = $1', [createHash('sha256').update(token).digest('hex')])
    assert.equal((await request(app).get('/api/v1/me').set('Cookie', cookieOf(login))).status, 401)
  })

  it('сохраняет сессию между экземплярами API и отзывает её при выходе', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email, password })
    const restarted = createApp(pool, options)
    assert.equal((await request(restarted).get('/api/v1/me').set('Cookie', cookieOf(login))).status, 200)
    const logout = await request(restarted).post('/api/v1/auth/logout').set('Cookie', cookieOf(login)).send({})
    assert.equal(logout.status, 204)
    assert.match(String(logout.headers['set-cookie']), /Expires=Thu, 01 Jan 1970/)
    assert.equal((await request(app).get('/api/v1/me').set('Cookie', cookieOf(login))).status, 401)
  })

  it('не допускает вход заблокированного пользователя', async () => {
    const login = await request(app).post('/api/v1/auth/login').send({ email, password })
    await pool.query("UPDATE users SET status = 'disabled' WHERE email = $1", [email])
    try {
      assert.equal((await request(app).get('/api/v1/me').set('Cookie', cookieOf(login))).status, 401)
      assert.equal((await request(app).post('/api/v1/auth/login').send({ email, password })).status, 401)
    } finally { await pool.query("UPDATE users SET status = 'active' WHERE email = $1", [email]) }
  })

  it('защищает изменяющие запросы от чужого Origin и неверного формата', async () => {
    assert.equal((await request(app).post('/api/v1/auth/logout').set('Origin', 'https://other.example').send({})).status, 403)
    assert.equal((await request(app).post('/api/v1/auth/logout').set('Sec-Fetch-Site', 'cross-site').send({})).status, 403)
    assert.equal((await request(app).post('/api/v1/auth/logout').type('form').send({})).status, 415)
    assert.equal((await request(app).post('/api/v1/auth/register').send({ email, password: 'x'.repeat(9000) })).status, 413)
    assert.equal((await request(app).post('/api/v1/auth/register').type('json').send('{bad')).status, 400)
  })

  it('ограничивает частоту попыток входа', async () => {
    const limited = createApp(pool, { ...options, authLimit: 2 })
    await request(limited).post('/api/v1/auth/login').send({})
    await request(limited).post('/api/v1/auth/login').send({})
    const res = await request(limited).post('/api/v1/auth/login').send({})
    assert.equal(res.status, 429)
    assert.ok(res.headers.ratelimit)
  })

  it('помечает cookie как Secure в production', async () => {
    const secure = createApp(pool, { ...options, production: true, origins: ['https://culturequest.example'] })
    const login = await request(secure).post('/api/v1/auth/login').set('Origin', 'https://culturequest.example').send({ email, password })
    assert.equal(login.status, 200)
    assert.match(String(login.headers['set-cookie']), /; Secure/)
  })
})
