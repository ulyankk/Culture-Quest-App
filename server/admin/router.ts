import { Router, type ErrorRequestHandler } from 'express'
import type pg from 'pg'
import { z } from 'zod'
import { requireUser } from '../session.js'
import { HttpError } from '../museums/errors.js'
import { assets,createMuseum,detail,museumSchema,saveMuseum } from './content.js'

export function adminRouter(pool:pg.Pool) {
  const r=Router()
  r.use(requireUser(pool))
  r.use((_req,res,next)=>{if(res.locals.user.role!=='admin') return void res.status(403).json({message:'Доступ только для администратора.'});next()})
  r.get('/library',async (_req,res)=>res.json({assets:await assets(),tags:(await pool.query('SELECT slug,label FROM tags ORDER BY label')).rows}))
  r.get('/museums',async (_req,res)=>res.json({items:(await pool.query('SELECT id,name,status,revision FROM museums ORDER BY name')).rows}))
  r.post('/museums',async(req,res)=>{
    const p=z.object({name:z.string().trim().min(2).max(200)}).safeParse(req.body)
    if(!p.success) throw new HttpError(400,'Введите название музея (2–200 символов).')
    res.status(201).json(await createMuseum(pool,p.data.name))
  })
  r.param('id',(req,_res,next,id)=>{if(!z.uuid().safeParse(id).success) return next(new HttpError(400,'Некорректный идентификатор.'));next()})
  r.get('/museums/:id',async(req,res)=>res.json(await detail(pool,String(req.params.id))))
  r.post('/museums/:id',async(req,res)=>{
    const p=museumSchema.safeParse(req.body)
    if(!p.success) throw new HttpError(400,`Проверьте поля: ${p.error.issues.map(i=>i.path.join('.')).slice(0,5).join(', ')}. Все вопросы, ответы и описания обязательны.`)
    res.json(await saveMuseum(pool,String(req.params.id),p.data))
  })
  r.get('/report',async(req,res)=>{
    const p=z.object({museum:z.uuid().optional(),from:z.iso.date().optional(),to:z.iso.date().optional()}).safeParse(req.query)
    if(!p.success) throw new HttpError(400,'Проверьте музей и даты отчёта.')
    const {museum,from,to}=p.data
    if(from&&to&&from>to) throw new HttpError(400,'Начало периода должно быть раньше окончания.')
    const result=await pool.query(`SELECT m.id,m.name,m.status,m.address,m.latitude,m.longitude,
      (SELECT count(*)::int FROM cards c WHERE c.museum_id=m.id) AS cards,
      (SELECT count(*)::int FROM quests q WHERE q.museum_id=m.id) AS quests,
      (SELECT count(*)::int FROM quest_steps s WHERE s.museum_id=m.id) AS steps,
      (SELECT count(*)::int FROM cards c WHERE c.museum_id=m.id AND c.status='published') AS "publishedCards",
      v.visits,v.completed,v.active,v.participants,v.preview,
      (SELECT count(*)::int FROM user_cards uc JOIN cards c ON c.id=uc.card_id WHERE c.museum_id=m.id AND ($2::date IS NULL OR uc.acquired_at >= $2::date) AND ($3::date IS NULL OR uc.acquired_at < $3::date+interval '1 day')) AS awards,
      (SELECT count(*)::int FROM quest_completions qc WHERE qc.museum_id=m.id AND ($2::date IS NULL OR qc.completed_at >= $2::date) AND ($3::date IS NULL OR qc.completed_at < $3::date+interval '1 day')) AS "completedQuests"
      FROM museums m CROSS JOIN LATERAL (SELECT count(*)::int AS visits,
        count(*) FILTER(WHERE status='completed')::int AS completed,count(*) FILTER(WHERE status='active')::int AS active,
        count(DISTINCT user_id)::int AS participants,count(*) FILTER(WHERE preview)::int AS preview
        FROM visits WHERE museum_id=m.id AND ($2::date IS NULL OR started_at >= $2::date) AND ($3::date IS NULL OR started_at < $3::date+interval '1 day')) v
      WHERE ($1::uuid IS NULL OR m.id=$1) ORDER BY m.name`,[museum??null,from??null,to??null])
    res.json({generatedAt:new Date().toISOString(),items:result.rows})
  })
  const errors:ErrorRequestHandler=(e,_req,res,next)=>{if(e instanceof HttpError)res.status(e.status).json({message:e.message});else next(e)}
  r.use(errors);return r
}
