import { randomBytes } from 'node:crypto'
import { writeFile,mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import pg from 'pg'
import {readConfig,root} from '../server/config.js'
import {hashPassword} from '../server/password.js'
import {migrate} from '../server/migrate.js'

const pool=new pg.Pool({connectionString:readConfig().databaseUrl})
try {
  await migrate(pool)
  const email='admin@culturequest.test'
  const exists=await pool.query('SELECT id FROM users WHERE email=$1',[email])
  if(exists.rowCount) console.log('Аккаунт уже существует. Пароль и права не изменены.')
  else {
    const password=randomBytes(18).toString('base64url')
    await pool.query("INSERT INTO users(email,password_hash,role) VALUES($1,$2,'admin')",[email,await hashPassword(password)])
    await mkdir(resolve(root,'.local'),{recursive:true})
    await writeFile(resolve(root,'.local/admin-account.txt'),`Вход: http://localhost:5173/admin\nEmail: ${email}\nПароль: ${password}\n`)
    console.log('Тестовый администратор создан. Данные для входа: .local/admin-account.txt (не публиковать).')
  }
}finally{await pool.end()}
