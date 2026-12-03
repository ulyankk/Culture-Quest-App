import pg from 'pg'
import { readConfig } from '../server/config.js'
import { migrate } from '../server/migrate.js'
import { seedMuseums } from '../server/museums/seed.js'

const pool = new pg.Pool({ connectionString: readConfig().databaseUrl, connectionTimeoutMillis: 5000 })
try {
  await migrate(pool)
  await seedMuseums(pool)
  console.log('Загружены 3 музея, 30 карточек и 9 заданий. Существующие аккаунты и награды сохранены.')
} catch (error) {
  console.error('Импорт не выполнен:', error instanceof Error ? error.message.replace(/postgres(?:ql)?:\/\/\S+/g, '[DATABASE_URL]') : 'ошибка')
  process.exitCode = 1
} finally { await pool.end() }
