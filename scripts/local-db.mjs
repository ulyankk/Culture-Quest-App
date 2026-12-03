import { existsSync, mkdirSync, writeFileSync, unlinkSync, readdirSync } from 'node:fs'
import { resolve, delimiter } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { config } from 'dotenv'
import pg from 'pg'

const root = fileURLToPath(new URL('../', import.meta.url))
const local = resolve(root, '.local')
const data = resolve(local, 'postgres')
const envPath = resolve(root, '.env')
const command = process.argv[2]
if (!['setup', 'start', 'stop'].includes(command)) throw new Error('Ожидается setup, start или stop.')
if (command === 'setup' && !existsSync(envPath)) {
  const password = randomBytes(24).toString('hex')
  const base = `postgresql://culturequest:${password}@127.0.0.1:55432/`
  writeFileSync(envPath, `DATABASE_URL=${base}culturequest\nTEST_DATABASE_URL=${base}culturequest_test\nPORT=3001\nAPP_ORIGINS=http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:3001\nNODE_ENV=development\n`, { mode: 0o600, flag: 'wx' })
  console.log('Создан .env со случайным локальным паролем.')
}
config({ path: envPath, quiet: true })
if (!process.env.DATABASE_URL) throw new Error('Нет .env. Выполните npm run setup:local.')
const database = new URL(process.env.DATABASE_URL)
if (database.hostname !== '127.0.0.1' || database.port !== '55432' || database.pathname !== '/culturequest') {
  throw new Error('Локальная команда рассчитана на 127.0.0.1:55432/culturequest. Для внешней базы используйте npm run db:migrate.')
}
const exe = (name) => process.platform === 'win32' ? `${name}.exe` : name
const candidates = [process.env.PG_BIN, ...process.env.PATH.split(delimiter)]
if (process.platform === 'win32') {
  const base = resolve(process.env.ProgramFiles || 'C:/Program Files', 'PostgreSQL')
  if (existsSync(base)) candidates.push(...readdirSync(base).sort().reverse().map((version) => resolve(base, version, 'bin')))
} else candidates.push('/usr/lib/postgresql/18/bin', '/usr/lib/postgresql/17/bin', '/opt/homebrew/opt/postgresql@17/bin')
const bin = candidates.find((candidate) => candidate && existsSync(resolve(candidate, exe('pg_ctl'))))
if (!bin) throw new Error('Не найдены утилиты PostgreSQL. Установите PostgreSQL и укажите PG_BIN в .env. См. README.md.')
// На Windows сервер может унаследовать pipe от pg_ctl и удерживать execFileSync.
// Вывод самого PostgreSQL уже перенаправлен в .local/postgres.log.
const run = (name, args) => execFileSync(resolve(bin, exe(name)), args, {
  windowsHide: true, encoding: 'utf8',
  stdio: name === 'pg_ctl' ? 'ignore' : ['ignore', 'pipe', 'pipe'],
})
const running = () => spawnSync(resolve(bin, exe('pg_ctl')), ['-D', data, 'status'], { windowsHide: true, stdio: 'ignore' }).status === 0

try {
  if (command === 'stop') {
    if (existsSync(data) && running()) run('pg_ctl', ['-D', data, '-m', 'fast', '-w', 'stop'])
    console.log('Локальная база остановлена. Данные сохранены.')
  } else {
    mkdirSync(local, { recursive: true })
    if (!existsSync(resolve(data, 'PG_VERSION'))) {
      if (command !== 'setup') throw new Error('Сначала выполните npm run setup:local.')
      const pwfile = resolve(local, 'init-password.tmp')
      try {
        writeFileSync(pwfile, decodeURIComponent(database.password), { mode: 0o600, flag: 'wx' })
        run('initdb', ['-D', data, '-U', decodeURIComponent(database.username), `--pwfile=${pwfile}`, '-A', 'scram-sha-256', '--encoding=UTF8', '--locale=C', '--no-instructions'])
      } finally { if (existsSync(pwfile)) unlinkSync(pwfile) }
      console.log('Создан отдельный кластер PostgreSQL в .local/postgres.')
    }
    if (!running()) run('pg_ctl', ['-D', data, '-l', resolve(local, 'postgres.log'), '-o', '-h 127.0.0.1 -p 55432', '-w', 'start'])
    console.log('PostgreSQL доступен на 127.0.0.1:55432.')
    if (command === 'setup') {
      const adminUrl = new URL(database); adminUrl.pathname = '/postgres'
      const client = new pg.Client({ connectionString: adminUrl.href, connectionTimeoutMillis: 5000 })
      await client.connect()
      try {
        for (const name of ['culturequest', 'culturequest_test']) {
          const found = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name])
          if (!found.rowCount) await client.query(`CREATE DATABASE "${name}"`)
        }
      } finally { await client.end() }
      const result = spawnSync(process.execPath, ['--import', 'tsx', 'server/migrate.ts'], { cwd: root, windowsHide: true, stdio: 'inherit' })
      if (result.status !== 0) throw new Error('Миграция не выполнена.')
      console.log('Готово. Запуск приложения: npm run dev')
    }
  }
} catch (error) {
  console.error(error.message)
  if (error.stderr) console.error(String(error.stderr))
  process.exitCode = 1
}
