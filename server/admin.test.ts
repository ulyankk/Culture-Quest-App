import {before,after,it} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import pg from 'pg'
import request from 'supertest'
import {createApp} from './app.js'
import {migrate} from './migrate.js'
import {seedMuseums} from './museums/seed.js'
import './config.js'
const url=process.env.TEST_DATABASE_URL
if(!url||!new URL(url).pathname.endsWith('_test')||url===process.env.DATABASE_URL)throw Error('Нужна отдельная тестовая база.')
const pool=new pg.Pool({connectionString:url}),app=createApp(pool,{production:false,origins:['http://localhost:5173'],authLimit:100,previewContent:true})
const admin=request.agent(app),visitor=request.agent(app),email=`admin-${randomUUID()}@example.test`,email2=`visitor-${randomUUID()}@example.test`
let museum:any,visitorId:string,visitId:string
before(async()=>{await migrate(pool);await seedMuseums(pool);await admin.post('/api/v1/auth/register').send({email,password:'Admin-testing-42!',role:'admin'});await visitor.post('/api/v1/auth/register').send({email:email2,password:'Visitor-test-42!'});visitorId=(await visitor.get('/api/v1/me')).body.user.id})
after(async()=>{try{
  await pool.query('DELETE FROM users WHERE email=ANY($1::text[])',[[email,email2]])
  if(museum){for(const table of ['quest_reward_cards','quest_steps','quests','card_tags','museum_tags','content_sources','cards'])await pool.query(`DELETE FROM ${table} WHERE ${table==='card_tags'?'card_id IN (SELECT id FROM cards WHERE museum_id=$1)':'museum_id=$1'}`,[museum.id]);await pool.query('DELETE FROM museums WHERE id=$1',[museum.id])}
}finally{await pool.end()}})
it('закрывает все административные методы для гостя и посетителя, регистрация не назначает admin',async()=>{
  assert.equal((await request(app).get('/api/v1/admin/report')).status,401)
  assert.equal((await admin.get('/api/v1/me')).body.user.role,'visitor')
  for(const path of ['/library','/museums','/report'])assert.equal((await admin.get('/api/v1/admin'+path)).status,403)
  assert.equal((await visitor.post('/api/v1/admin/museums').send({name:'Нельзя'})).status,403)
  await pool.query("UPDATE users SET role='admin' WHERE email=$1",[email])
})
it('создаёт скрытый черновик с десятью дизайнами и связанными заданиями',async()=>{
  const res=await admin.post('/api/v1/admin/museums').send({name:'Тестовый музей'})
  assert.equal(res.status,201);museum=res.body
  assert.equal(museum.cards.length,10);assert.equal(museum.quests.length,3)
  assert.equal((await request(app).get('/api/v1/venues/'+museum.slug)).status,404)
  const library=await admin.get('/api/v1/admin/library');assert.equal(library.status,200);assert.ok(library.body.assets.includes(museum.cards[0].imageUrl))
})
it('проверяет координаты, ответы, дизайн, чужие ID и заполнение перед публикацией',async()=>{
  for(const patch of [{latitude:100},{cards:museum.cards.map((c:any,i:number)=>i?c:{...c,correctOption:'missing'})},{cards:museum.cards.map((c:any,i:number)=>i?c:{...c,imageUrl:'https://other.test/p.png'})},{cards:museum.cards.map((c:any,i:number)=>i?c:{...c,id:randomUUID()})},{status:'published'}])assert.equal((await admin.post('/api/v1/admin/museums/'+museum.id).send({...museum,...patch})).status,400)
})
it('публикует правки для всех, не раскрывая правильные ответы, защищает от потери обновлений',async()=>{
  const stale=structuredClone(museum)
  museum={...museum,status:'published',description:'Музей тестов',address:'Москва, тестовый адрес',latitude:55.76,longitude:37.62,cards:museum.cards.map((c:any,i:number)=>({...c,title:`Экспонат ${i+1}`,description:'История экспоната',question:'Какой ответ верный?',explanation:'Верный первый ответ',options:c.options.map((o:any,n:number)=>({...o,label:`Ответ ${n+1}`}))}))}
  const saved=await admin.post('/api/v1/admin/museums/'+museum.id).send(museum);assert.equal(saved.status,200);museum=saved.body
  assert.equal((await admin.post('/api/v1/admin/museums/'+museum.id).send(stale)).status,409)
  const publicView=await request(app).get('/api/v1/venues/'+museum.slug);assert.equal(publicView.status,200);assert.equal(publicView.body.museum.cards[0].title,'Экспонат 1');assert.ok(!JSON.stringify(publicView.body).includes('correctOption'))
  const started=await visitor.post('/api/v1/visit-sessions').send({museumId:museum.id});assert.equal(started.status,201);visitId=started.body.visit.id
  for(let i=0;i<4;i++){const state=(await visitor.get('/api/v1/visit-sessions/'+visitId)).body.visit;assert.equal((await visitor.post(`/api/v1/visit-sessions/${visitId}/answers`).send({stepId:state.currentStepId,optionId:'a',idempotencyKey:randomUUID()})).status,200)}
})
it('строит отчёт без размножения строк при соединении таблиц и фильтрует даты',async()=>{
  const report=await admin.get('/api/v1/admin/report?museum='+museum.id);assert.equal(report.status,200)
  const row=report.body.items[0];assert.equal(row.visits,1);assert.equal(row.active,1);assert.equal(row.awards,4);assert.equal(row.completedQuests,1);assert.equal(row.participants,1)
  assert.equal((await admin.get('/api/v1/admin/report?from=2099-01-01')).body.items.find((m:any)=>m.id===museum.id).visits,0)
  assert.equal((await admin.get('/api/v1/admin/report?from=2026-12-01&to=2026-01-01')).status,400)
})
it('архивирует музей без потери коллекции; отзыв роли сразу закрывает доступ',async()=>{
  assert.equal((await admin.post('/api/v1/admin/museums/'+museum.id).send({...museum,status:'archived'})).status,200)
  assert.equal((await request(app).get('/api/v1/venues/'+museum.slug)).status,404)
  const collection=await visitor.get('/api/v1/me/collection');assert.equal(collection.body.items.filter((c:any)=>c.museumId===museum.id).length,4)
  await pool.query("UPDATE users SET role='visitor' WHERE email=$1",[email]);assert.equal((await admin.get('/api/v1/admin/report')).status,403)
})
