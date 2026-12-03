import pg from 'pg'
import express from 'express'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { readConfig, root } from './config.js'
import { createApp } from './app.js'

const config = readConfig()
const pool = new pg.Pool({ connectionString: config.databaseUrl, connectionTimeoutMillis: 5000, max: 10 })
pool.on('error', () => console.error('PostgreSQL: соединение прервано.'))
const app = createApp(pool, config)
if (config.production) {
  const dist = resolve(root, 'dist')
  if (!existsSync(resolve(dist, 'index.html'))) throw new Error('Сначала выполните npm run build.')
  app.use(express.static(dist))
  app.get('/{*path}', (_req, res) => res.sendFile(resolve(dist, 'index.html')))
}
const server = app.listen(config.port, '127.0.0.1', () => console.log(`API: http://127.0.0.1:${config.port}`))
async function stop() { server.close(async () => { await pool.end(); process.exit(0) }) }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
