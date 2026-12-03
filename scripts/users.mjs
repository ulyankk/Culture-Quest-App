import { config } from 'dotenv'
import pg from 'pg'
config({ path: new URL('../.env', import.meta.url), quiet: true })
if (!process.env.DATABASE_URL) throw new Error('Нет DATABASE_URL в .env.')
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 })
try {
  await client.connect()
  const result = await client.query('SELECT id, email, status, created_at FROM users ORDER BY created_at DESC LIMIT 20')
  console.table(result.rows)
} catch { console.error('База недоступна или миграции не применены. Выполните npm run setup:local.'); process.exitCode = 1 }
finally { await client.end() }
