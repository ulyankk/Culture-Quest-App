import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import pg from 'pg'
import { readConfig, root } from './config.js'

export async function migrate(pool: pg.Pool) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(82716401)')
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())')
    const files = (await readdir(resolve(root, 'migrations'))).filter((file) => file.endsWith('.sql')).sort()
    for (const file of files) {
      const applied = await client.query('SELECT 1 FROM schema_migrations WHERE name = $1', [file])
      if (applied.rowCount) continue
      await client.query(await readFile(resolve(root, 'migrations', file), 'utf8'))
      await client.query('INSERT INTO schema_migrations(name) VALUES ($1)', [file])
      console.log(`Миграция применена: ${file}`)
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally { client.release() }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const pool = new pg.Pool({ connectionString: readConfig().databaseUrl, connectionTimeoutMillis: 5000 })
  try { await migrate(pool); console.log('База данных готова.') }
  catch { console.error('Не удалось применить миграции. Проверьте .env и доступность PostgreSQL.'); process.exitCode = 1 }
  finally { await pool.end() }
}
