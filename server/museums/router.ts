import { Router, type ErrorRequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'
import type pg from 'pg'
import { z } from 'zod'
import { requireUser } from '../session.js'
import { HttpError } from './errors.js'
import { collection, listMuseums, museumDetail, visitState } from './read.js'
import { answerStep, startVisit } from './progress.js'

const filtersSchema = z.object({
  museum: z.string().max(80).optional(), tags: z.string().max(400).optional(), q: z.string().trim().max(120).optional(),
  rarity: z.enum(['common','medium','epic','legendary']).optional(), ownership: z.enum(['owned','all']).default('owned'),
})
const answerSchema = z.object({ stepId: z.uuid(), optionId: z.string().min(1).max(24), idempotencyKey: z.uuid() }).strict()
const parseId = (value: unknown) => { const result = z.uuid().safeParse(value); if (!result.success) throw new HttpError(400,'Некорректный идентификатор.'); return result.data }

export function museumRouter(pool: pg.Pool, preview: boolean) {
  const router = Router()
  router.get('/venues', async (_req,res) => res.json({ items: await listMuseums(pool,preview), preview }))
  router.get('/venues/:slug', async (req,res) => res.json({ museum: await museumDetail(pool,String(req.params.slug),preview), preview }))
  router.use(['/me/collection','/visit-sessions'],requireUser(pool))
  router.get('/me/collection', async (req,res) => {
    const parsed = filtersSchema.safeParse(req.query)
    if (!parsed.success) throw new HttpError(400,'Некорректные фильтры коллекции.')
    const tags = parsed.data.tags?.split(',').filter(Boolean) ?? []
    if (tags.length > 10 || tags.some((tag) => !/^[a-z-]+$/.test(tag))) throw new HttpError(400,'Выберите не более 10 тегов.')
    res.json(await collection(pool,res.locals.user.id,preview,{ ...parsed.data,tags }))
  })
  const attempts = rateLimit({ windowMs: 60000,limit: 60,keyGenerator: (_req,res) => res.locals.user.id,
    standardHeaders:'draft-8',legacyHeaders:false,message:{ message:'Слишком много ответов. Попробуйте через минуту.' } })
  router.post('/visit-sessions', attempts, async (req,res) => {
    const museumId = parseId(req.body?.museumId)
    res.status(201).json({ visit: await startVisit(pool,res.locals.user.id,museumId,preview) })
  })
  router.get('/visit-sessions/:id', async (req,res) => res.json({ visit: await visitState(pool,parseId(req.params.id),res.locals.user.id,preview) }))
  router.post('/visit-sessions/:id/answers', attempts, async (req,res) => {
    const parsed = answerSchema.safeParse(req.body)
    if (!parsed.success) throw new HttpError(400,'Проверьте данные ответа.')
    res.json(await answerStep(pool,res.locals.user.id,parseId(req.params.id),parsed.data,preview))
  })
  const errors: ErrorRequestHandler = (error,_req,res,next) => {
    if (error instanceof HttpError) res.status(error.status).json({ message:error.message })
    else next(error)
  }
  router.use(errors)
  return router
}
