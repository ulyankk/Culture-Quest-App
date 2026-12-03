import { z } from 'zod'
import type pg from 'pg'
import { randomUUID } from 'node:crypto'
import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { root } from '../config.js'
import { HttpError } from '../museums/errors.js'

const text = z.string().trim().min(1).max(4000)
const status = z.enum(['draft','review','published','archived'])
export const museumSchema = z.object({
  revision:z.number().int().positive(), name:text, shortName:text, description:text, address:text,
  latitude:z.number().min(-90).max(90), longitude:z.number().min(-180).max(180),
  kind:z.enum(['gallery','city','kremlin']), website:z.union([z.literal(''),z.url().regex(/^https?:\/\//)]),
  accessNote:z.string().max(4000), status,
  quests:z.array(z.object({ id:z.uuid(),title:text,description:text })).length(3),
  cards:z.array(z.object({ id:z.uuid(),title:text,description:text,rarity:z.enum(['common','medium','epic','legendary']),
    imageUrl:text,tags:z.array(z.string().max(80)).max(20),question:text,
    options:z.array(z.object({id:text,label:text})).min(2).max(6),correctOption:text,explanation:text,
  }).refine(c=> new Set(c.options.map(o=>o.id)).size===c.options.length && c.options.some(o=>o.id===c.correctOption), 'Укажите правильный ответ')).length(10),
})
export async function assets() {
  return (await readdir(resolve(root,'public/museum-art/cards'))).filter(f=>/^[a-z0-9-]+\.png$/.test(f)).sort().map(f=>`/museum-art/cards/${f}`)
}
export async function detail(db:pg.Pool | pg.PoolClient,id:string) {
  const m = await db.query(`SELECT id,slug,name,short_name AS "shortName",description,address,latitude,longitude,kind,website,access_note AS "accessNote",status,revision FROM museums WHERE id=$1`,[id])
  if (!m.rows[0]) throw new HttpError(404,'Музей не найден.')
  const quests=await db.query('SELECT id,title,description FROM quests WHERE museum_id=$1 ORDER BY sort_order',[id])
  const cards=await db.query(`SELECT c.id,c.title,c.description,c.rarity,c.image_url AS "imageUrl",
    COALESCE((SELECT jsonb_agg(t.slug) FROM card_tags ct JOIN tags t ON t.id=ct.tag_id WHERE ct.card_id=c.id),'[]') AS tags,
    s.question,s.options,s.correct_option AS "correctOption",s.explanation
    FROM cards c LEFT JOIN quest_steps s ON s.card_id=c.id WHERE c.museum_id=$1 ORDER BY c.sort_order`,[id])
  return {...m.rows[0],quests:quests.rows,cards:cards.rows}
}
export async function createMuseum(pool:pg.Pool,name:string) {
  const db=await pool.connect(),id=randomUUID(), slug=`museum-${id}`
  try {
    await db.query('BEGIN')
    await db.query(`INSERT INTO museums(id,slug,name,short_name,description,address,latitude,longitude,kind,website,access_note,coordinate_note,source_document,status)
      VALUES($1,$2,$3,$3,'Добавьте описание','Укажите адрес',55.7558,37.6176,'gallery','','Уточните правила посещения','Координаты указаны администратором','admin','draft')`,[id,slug,name])
    const designs=await assets()
    for(let q=0;q<3;q++) {
      const quest=randomUUID()
      await db.query(`INSERT INTO quests(id,museum_id,slug,title,description,sort_order,status) VALUES($1,$2,$3,$4,'Заполните вопросы и ответы',$5,'draft')`,[quest,id,`${slug}-${q+1}`,`Задание ${q+1}`,q+1])
      for(let k=0;k<(q===2?2:4);k++) {
        const n=q*4+k,card=randomUUID(),rarity=n<4?'common':n<6?'medium':n<8?'epic':'legendary'
        await db.query(`INSERT INTO cards(id,museum_id,slug,title,rarity,description,reward_note,image_url,image_index,image_alt,rights_note,sort_order,status)
          VALUES($1,$2,$3,$4,$5,'Добавьте описание',$6,$7,0,$4,'Дизайн из библиотеки проекта',$8,'draft')`,[card,id,`${slug}-card-${n+1}`,`Карточка ${n+1}`,rarity,`Награда за задание ${q+1}`,designs[n%designs.length],n+1])
        await db.query(`INSERT INTO quest_steps(id,quest_id,museum_id,card_id,sort_order,title,story,question,options,correct_option,explanation)
          VALUES($1,$2,$3,$4,$5,$6,'Добавьте историю','Добавьте вопрос',$7,'a','Добавьте объяснение')`,[randomUUID(),quest,id,card,k+1,`Вопрос ${n+1}`,JSON.stringify([{id:'a',label:'Вариант 1'},{id:'b',label:'Вариант 2'},{id:'c',label:'Вариант 3'},{id:'d',label:'Вариант 4'}])])
        await db.query('INSERT INTO quest_reward_cards VALUES($1,$2,$3)',[quest,card,id])
      }
    }
    await db.query('COMMIT'); return await detail(pool,id)
  } catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
}
export async function saveMuseum(pool:pg.Pool,id:string,input:z.infer<typeof museumSchema>) {
  if(input.status==='published' && (input.description==='Добавьте описание' || input.address==='Укажите адрес' || input.cards.some(c=>c.question==='Добавьте вопрос'||c.description==='Добавьте описание'||c.explanation==='Добавьте объяснение'||c.options.some(o=>/^Вариант [1-4]$/.test(o.label))))) throw new HttpError(400,'Перед публикацией заполните адрес, описания, все вопросы, варианты ответов и объяснения.')
  const designs=await assets()
  if(input.cards.some(c=>!designs.includes(c.imageUrl))) throw new HttpError(400,'Выберите дизайн из библиотеки.')
  const db=await pool.connect()
  try {
    await db.query('BEGIN')
    const old=await db.query('SELECT revision FROM museums WHERE id=$1 FOR UPDATE',[id])
    if(!old.rows[0]) throw new HttpError(404,'Музей не найден.')
    if(old.rows[0].revision!==input.revision) throw new HttpError(409,'Музей уже изменён другим администратором. Откройте его заново.')
    const current=await detail(db,id)
    if(input.cards.some((c,i)=>c.id!==current.cards[i]?.id)||input.quests.some((q,i)=>q.id!==current.quests[i]?.id)) throw new HttpError(400,'Нельзя менять состав или порядок идентификаторов.')
    const tags=await db.query('SELECT slug,id FROM tags')
    const tagMap=new Map(tags.rows.map(t=>[t.slug,t.id]))
    if(input.cards.some(c=>c.tags.some(t=>!tagMap.has(t)))) throw new HttpError(400,'Неизвестный тег.')
    await db.query(`UPDATE museums SET name=$2,short_name=$3,description=$4,address=$5,latitude=$6,longitude=$7,kind=$8,website=$9,access_note=$10,status=$11,revision=revision+1 WHERE id=$1`,[id,input.name,input.shortName,input.description,input.address,input.latitude,input.longitude,input.kind,input.website,input.accessNote,input.status])
    for(const q of input.quests) await db.query('UPDATE quests SET title=$2,description=$3,status=$4 WHERE id=$1',[q.id,q.title,q.description,input.status])
    for(const c of input.cards) {
      await db.query(`UPDATE cards SET title=$2,description=$3,rarity=$4,image_url=$5,image_alt=$2,status=$6 WHERE id=$1`,[c.id,c.title,c.description,c.rarity,c.imageUrl,input.status])
      await db.query('UPDATE quest_steps SET title=$2,story=$3,question=$4,options=$5,correct_option=$6,explanation=$7 WHERE card_id=$1',[c.id,c.title,c.description,c.question,JSON.stringify(c.options),c.correctOption,c.explanation])
      await db.query('DELETE FROM card_tags WHERE card_id=$1',[c.id])
      for(const t of new Set(c.tags)) await db.query('INSERT INTO card_tags VALUES($1,$2)',[c.id,tagMap.get(t)])
    }
    await db.query('DELETE FROM museum_tags WHERE museum_id=$1',[id])
    for(const t of new Set(input.cards.flatMap(c=>c.tags))) await db.query('INSERT INTO museum_tags VALUES($1,$2)',[id,tagMap.get(t)])
    await db.query('COMMIT');return await detail(pool,id)
  }catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
}
