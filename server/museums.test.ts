import { after, before, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFile, access } from 'node:fs/promises'
import { resolve } from 'node:path'
import pg from 'pg'
import request from 'supertest'
import { createApp } from './app.js'
import { migrate } from './migrate.js'
import { seedMuseums } from './museums/seed.js'
import { root } from './config.js'

const url = process.env.TEST_DATABASE_URL
if (!url || !new URL(url).pathname.endsWith('_test') || url === process.env.DATABASE_URL) throw new Error('Нужна отдельная TEST_DATABASE_URL с окончанием _test.')
const pool = new pg.Pool({ connectionString:url,connectionTimeoutMillis:5000 })
const app = createApp(pool,{ production:false,origins:['http://localhost:5173'],authLimit:100,previewContent:true })
const alice = request.agent(app), bob = request.agent(app)
const emails = [`museum-a-${randomUUID()}@example.test`,`museum-b-${randomUUID()}@example.test`]
let museums: { id:string; slug:string }[] = []
let visit: any
let firstPayload: any
let finalPayload: any
let aliceCookie = ''
let correctOptions = new Map<string,string>()
const submit = (state: any) => ({ stepId:state.currentStepId,optionId:correctOptions.get(state.currentStepId),idempotencyKey:randomUUID() })
const answer = (state: any, payload: object = submit(state)) => alice.post(`/api/v1/visit-sessions/${state.id}/answers`).send(payload)

before(async () => {
  await migrate(pool); await seedMuseums(pool)
  const seed = JSON.parse(await readFile(resolve(root,'data/museums.json'),'utf8'))
  correctOptions = new Map(seed.museums.flatMap((museum: any) => museum.cards.map((card: any) => [card.stepId,card.correctOption])))
  const registered = await alice.post('/api/v1/auth/register').send({ email:emails[0],password:'Museum-test-password-42!' })
  assert.equal(registered.status,201)
  aliceCookie = (registered.headers['set-cookie'] as unknown as string[])[0].split(';')[0]
  assert.equal((await bob.post('/api/v1/auth/register').send({ email:emails[1],password:'Museum-test-password-42!' })).status,201)
})
after(async () => { try { await pool.query('DELETE FROM users WHERE email=ANY($1::text[])',[emails]) } finally { await pool.end() } })

describe('Музеи, личные коллекции и серверные награды', { concurrency:false }, () => {
  it('импортирует три музея и по десять карточек 4/2/2/2', async () => {
    const response = await request(app).get('/api/v1/venues')
    assert.equal(response.status,200); assert.equal(response.body.items.length,3)
    museums = response.body.items
    for (const museum of museums) {
      const details = await request(app).get(`/api/v1/venues/${museum.slug}`)
      const data = details.body.museum
      assert.equal(data.cards.length,10); assert.equal(data.quests.length,3)
      assert.deepEqual(['common','medium','epic','legendary'].map((rarity) => data.cards.filter((card:any) => card.rarity===rarity).length),[4,2,2,2])
      assert.ok(data.latitude>55 && data.latitude<56 && data.longitude>37 && data.longitude<38)
      assert.ok(!JSON.stringify(data).includes('correctOption'))
      assert.ok(!JSON.stringify(data).includes('correct_option'))
    }
  })
  it('отдаёт 30 отдельных существующих изображений вместо общих листов', async () => {
    const urls = new Set<string>()
    for (const museum of museums) {
      const response = await request(app).get(`/api/v1/venues/${museum.slug}`)
      const data = response.body.museum
      assert.equal(data.coverImageUrl, data.cards[0].imageUrl)
      for (const card of data.cards) {
        assert.equal(card.imageUrl, `/museum-art/cards/${card.slug}.png`)
        assert.equal(card.imageIndex, 0)
        await access(resolve(root, 'public', card.imageUrl.slice(1)))
        urls.add(card.imageUrl)
      }
    }
    assert.equal(urls.size, 30)
  })
  it('закрывает личную коллекцию и посещения для гостя', async () => {
    assert.equal((await request(app).get('/api/v1/me/collection')).status,401)
    assert.equal((await request(app).post('/api/v1/visit-sessions').send({ museumId:museums[0].id })).status,401)
    const empty = await alice.get('/api/v1/me/collection')
    assert.equal(empty.body.summary.owned,0); assert.equal(empty.body.summary.total,30)
    assert.deepEqual(empty.body.items,[])
  })
  it('начинает и возобновляет одно активное посещение, скрывает его от другого пользователя', async () => {
    const museum = museums.find((museum) => museum.slug==='tretyakov')!
    const result = await alice.post('/api/v1/visit-sessions').send({ museumId:museum.id })
    assert.equal(result.status,201); visit=result.body.visit
    const resumed = await alice.post('/api/v1/visit-sessions').send({ museumId:museum.id })
    assert.equal(resumed.body.visit.id,visit.id)
    assert.equal((await bob.get(`/api/v1/visit-sessions/${visit.id}`)).status,404)
    assert.equal((await bob.post(`/api/v1/visit-sessions/${visit.id}/answers`).send(submit(visit))).status,404)
    assert.ok(!JSON.stringify(visit).includes('correct_option'))
  })
  it('не выдаёт карточки за неверный ответ и сохраняет текущий шаг', async () => {
    const step = visit.steps[0]
    const wrong = step.options.find((option:any) => option.id!==correctOptions.get(step.id))
    const response = await answer(visit,{ stepId:step.id,optionId:wrong.id,idempotencyKey:randomUUID() })
    assert.equal(response.status,200); assert.equal(response.body.correct,false)
    assert.equal(response.body.visit.completedSteps,0); assert.deepEqual(response.body.rewardCardIds,[])
    assert.equal((await alice.get('/api/v1/me/collection')).body.summary.owned,0)
  })
  it('не позволяет пропустить шаг или прислать награду с клиента', async () => {
    assert.equal((await answer(visit,{ ...submit(visit),stepId:visit.steps[4].id })).status,409)
    assert.equal((await answer(visit,{ ...submit(visit),rewardCardIds:['forged'] })).status,400)
    assert.equal((await answer(visit,{ ...submit(visit),optionId:'unknown' })).status,400)
  })
  it('обрабатывает параллельные повторы ровно один раз', async () => {
    firstPayload=submit(visit)
    const [a,b] = await Promise.all([answer(visit,firstPayload),answer(visit,firstPayload)])
    assert.equal(a.status,200); assert.equal(b.status,200)
    assert.equal(a.body.visit.completedSteps,1); assert.equal(b.body.visit.completedSteps,1)
    visit=a.body.visit
    assert.equal((await pool.query('SELECT count(*) FROM step_progress WHERE visit_id=$1',[visit.id])).rows[0].count,'1')
    assert.equal((await answer(visit,{ ...submit(visit),idempotencyKey:firstPayload.idempotencyKey })).status,409)
  })
  it('выдаёт четыре common-карточки только после всего первого задания', async () => {
    for (let i=0;i<3;i++) { const result=await answer(visit); assert.equal(result.status,200); visit=result.body.visit }
    const mine=await alice.get('/api/v1/me/collection')
    assert.equal(mine.body.summary.owned,4); assert.equal(mine.body.summary.achievements,1)
    assert.ok(mine.body.items.every((card:any) => card.rarity==='common' && card.owned))
    assert.equal((await bob.get('/api/v1/me/collection')).body.summary.owned,0)
    const allBob=await bob.get('/api/v1/me/collection?ownership=all')
    assert.ok(allBob.body.items.every((card:any) => !card.owned && card.acquiredAt===null))
  })
  it('фильтрует коллекцию по тегам, музею, редкости и поиску', async () => {
    const filtered=await alice.get('/api/v1/me/collection?tags=medieval&museum=tretyakov&rarity=common')
    assert.equal(filtered.status,200); assert.equal(filtered.body.items.length,1)
    assert.equal(filtered.body.items[0].slug,'tretyakov-common-george')
    const art=await alice.get('/api/v1/me/collection?ownership=all&tags=architecture,art')
    assert.ok(art.body.items.length>0)
    assert.ok(art.body.items.every((card:any) => card.tags.some((tag:any) => ['architecture','art'].includes(tag.slug))))
    for (const q of ['Весна','весна','ВЕСНА']) {
      const search=await alice.get('/api/v1/me/collection').query({ q })
      assert.equal(search.body.items.length,1)
      assert.equal(search.body.items[0].slug,'tretyakov-common-savrasov')
    }
    assert.equal((await alice.get('/api/v1/me/collection').query({ ownership:'all',q:'%' })).body.items.length,0)
    assert.equal((await alice.get('/api/v1/me/collection?rarity=forged')).status,400)
    assert.equal((await alice.get('/api/v1/me/collection?tags=art%27')).status,400)
  })
  it('завершает музей с десятью уникальными карточками и сохраняет результат', async () => {
    while (visit.currentStepId) { finalPayload=submit(visit); const response=await answer(visit,finalPayload); assert.equal(response.status,200); visit=response.body.visit }
    assert.equal(visit.status,'completed'); assert.equal(visit.completedSteps,10)
    assert.equal((await alice.get('/api/v1/me/collection')).body.summary.owned,10)
    const replay=await answer(visit,finalPayload)
    assert.equal(replay.status,200); assert.equal(replay.body.visit.completedSteps,10)
    const restarted=createApp(pool,{ production:false,origins:['http://localhost:5173'],previewContent:true })
    assert.equal((await request(restarted).get('/api/v1/me/collection').set('Cookie',aliceCookie)).body.summary.owned,10)
  })
  it('собирает три набора и пять разных достижений', async () => {
    for (const museum of museums.filter((museum) => museum.slug!=='tretyakov')) {
      let state=(await alice.post('/api/v1/visit-sessions').send({ museumId:museum.id })).body.visit
      while (state.currentStepId) { const result=await answer(state); assert.equal(result.status,200); state=result.body.visit }
    }
    const mine=(await alice.get('/api/v1/me/collection')).body
    assert.equal(mine.summary.owned,30); assert.equal(mine.summary.achievements,5)
    assert.equal(new Set(mine.items.map((card:any) => card.id)).size,30)
  })
  it('не позволяет удалить посещение вместе с уже выданными карточками', async () => {
    await assert.rejects(pool.query('DELETE FROM visits WHERE id=$1',[visit.id]),(error:any) => error.code==='23503')
    assert.equal((await alice.get('/api/v1/me/collection')).body.summary.owned,30)
  })
  it('не дублирует награды при повторном прохождении и повторном импорте', async () => {
    let state=(await alice.post('/api/v1/visit-sessions').send({ museumId:visit.museumId })).body.visit
    assert.notEqual(state.id,visit.id)
    let last:any
    for(let i=0;i<4;i++) { last=await answer(state); state=last.body.visit }
    assert.deepEqual(last.body.rewardCardIds,[])
    await seedMuseums(pool)
    assert.equal((await alice.get('/api/v1/me/collection')).body.summary.owned,30)
    assert.equal((await bob.get('/api/v1/me/collection')).body.summary.owned,0)
  })
  it('не публикует черновые музеи и тестовые награды в production', async () => {
    const production=createApp(pool,{ production:true,origins:['https://example.test'],previewContent:false })
    assert.deepEqual((await request(production).get('/api/v1/venues')).body.items,[])
    assert.equal((await request(production).get('/api/v1/venues/tretyakov')).status,404)
    const privateCollection=await request(production).get('/api/v1/me/collection?ownership=all').set('Cookie',aliceCookie)
    assert.equal(privateCollection.status,200); assert.deepEqual(privateCollection.body.items,[])
  })
  it('публикация площадки сама по себе не публикует её черновые материалы', async () => {
    const museum=museums[0]
    const production=createApp(pool,{ production:true,origins:['https://example.test'],previewContent:false })
    await pool.query("UPDATE museums SET status='published' WHERE id=$1",[museum.id])
    try {
      const response=await request(production).get(`/api/v1/venues/${museum.slug}`)
      assert.equal(response.status,200)
      assert.deepEqual(response.body.museum.cards,[])
      assert.deepEqual(response.body.museum.quests,[])
      assert.deepEqual(response.body.museum.sources,[])
    } finally { await pool.query("UPDATE museums SET status='review' WHERE id=$1",[museum.id]) }
  })
})
