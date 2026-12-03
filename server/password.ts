import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const options = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }
const derive = (password: string, salt: string) => new Promise<Buffer>((resolve, reject) => {
  scrypt(password, salt, 64, options, (error, key) => error ? reject(error) : resolve(key))
})

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const key = await derive(password, salt)
  return `scrypt$${options.N}$${options.r}$${options.p}$${salt}$${key.toString('hex')}`
}

export async function verifyPassword(password: string, encoded: string) {
  const [algorithm, n, r, p, salt, hex] = encoded.split('$')
  if (algorithm !== 'scrypt' || Number(n) !== options.N || Number(r) !== options.r || Number(p) !== options.p || !salt || !hex) return false
  const expected = Buffer.from(hex, 'hex')
  const actual = await derive(password, salt)
  return expected.length === actual.length && timingSafeEqual(actual, expected)
}
