import { config as loadEnv } from 'dotenv'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export const root = fileURLToPath(new URL('../', import.meta.url))
loadEnv({ path: resolve(root, '.env'), quiet: true })

export function readConfig() {
  if (!process.env.DATABASE_URL) throw new Error('Нет DATABASE_URL. Выполните npm run setup:local или заполните .env.')
  const production = process.env.NODE_ENV === 'production'
  const origins = (process.env.APP_ORIGINS ?? 'http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:3001')
    .split(',').map((origin) => origin.trim()).filter(Boolean)
  if (production && origins.some((origin) => !origin.startsWith('https://'))) {
    throw new Error('Для production укажите HTTPS-адреса в APP_ORIGINS.')
  }
  const port = Number(process.env.PORT ?? 3001)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Некорректный PORT.')
  return { databaseUrl: process.env.DATABASE_URL, port, production, origins, previewContent: process.env.CONTENT_PREVIEW === undefined ? !production : process.env.CONTENT_PREVIEW === 'true' }
}
