import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import type pg from 'pg'
import { root } from '../config.js'

const stableId = (slug: string) => {
  const hex = createHash('sha256').update(`culturequest:${slug}`).digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}
type SeedCard = { id: string; slug: string; title: string; rarity: string; description: string; rewardNote: string; imageUrl: string; imageIndex: number; imageAlt: string; tags: string[]; question: string; options: { id: string; label: string }[]; correctOption: string; stepId: string }
type SeedMuseum = { id: string; slug: string; name: string; shortName: string; kind: string; latitude: number; longitude: number; address: string; description: string; website: string; tags: string[]; accessNote: string; coordinateNote: string; sourceDocument: string; sources: { title: string; url: string }[]; cards: SeedCard[]; quests: { id: string; slug: string; title: string; description: string; sortOrder: number; cardIds: string[] }[] }

export async function seedMuseums(pool: pg.Pool) {
  const data = JSON.parse(await readFile(resolve(root, 'data/museums.json'), 'utf8')) as { tags: { id: string; slug: string; label: string }[]; museums: SeedMuseum[] }
  const tagIds = new Map(data.tags.map((tag) => [tag.slug, tag.id]))
  for (const museum of data.museums) {
    if (museum.cards.length !== 10 || museum.quests.length !== 3) throw new Error('Ожидается 10 карточек и 3 задания на музей.')
    if (['common', 'medium', 'epic', 'legendary'].map((rarity) => museum.cards.filter((card) => card.rarity === rarity).length).join('/') !== '4/2/2/2') throw new Error('Неверное распределение редкости.')
    const rewards = museum.quests.flatMap((quest) => quest.cardIds)
    if (new Set(rewards).size !== 10 || museum.cards.some((card) => !rewards.includes(card.id))) throw new Error('Неверные награды заданий.')
    for (const card of museum.cards) {
      if (!card.options.some((option) => option.id === card.correctOption) || card.tags.some((tag) => !tagIds.has(tag))) throw new Error('Некорректный вопрос или тег.')
    }
  }
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT pg_advisory_xact_lock(82716402)')
    for (const tag of data.tags) await client.query('INSERT INTO tags(id, slug, label) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [tag.id, tag.slug, tag.label])
    for (const museum of data.museums) {
      await client.query(`INSERT INTO museums(id,slug,name,short_name,description,address,latitude,longitude,kind,website,access_note,coordinate_note,source_document,verified_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'2026-10-27') ON CONFLICT DO NOTHING`,
      [museum.id,museum.slug,museum.name,museum.shortName,museum.description,museum.address,museum.latitude,museum.longitude,museum.kind,museum.website,museum.accessNote,museum.coordinateNote,museum.sourceDocument])
      for (const tag of museum.tags) await client.query('INSERT INTO museum_tags VALUES ($1,$2) ON CONFLICT DO NOTHING', [museum.id, tagIds.get(tag)])
      for (const source of museum.sources) await client.query('INSERT INTO content_sources(id,museum_id,title,url) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING', [stableId(source.url), museum.id, source.title, source.url])
      for (const [index, card] of museum.cards.entries()) {
        await client.query(`INSERT INTO cards(id,museum_id,slug,title,rarity,description,reward_note,image_url,image_index,image_alt,rights_note,sort_order)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT DO NOTHING`,
        [card.id,museum.id,card.slug,card.title,card.rarity,card.description,card.rewardNote,card.imageUrl,card.imageIndex,card.imageAlt,'Оригинальная стилизованная иллюстрация из материалов проекта; не репродукция. Права и соответствие проверяются перед публикацией.',index+1])
        for (const tag of card.tags) await client.query('INSERT INTO card_tags VALUES ($1,$2) ON CONFLICT DO NOTHING', [card.id, tagIds.get(tag)])
      }
      for (const quest of museum.quests) {
        await client.query('INSERT INTO quests(id,museum_id,slug,title,description,sort_order) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING', [quest.id,museum.id,quest.slug,quest.title,quest.description,quest.sortOrder])
        for (const [index, cardId] of quest.cardIds.entries()) {
          const card = museum.cards.find((card) => card.id === cardId)!
          await client.query(`INSERT INTO quest_steps(id,quest_id,museum_id,card_id,sort_order,title,story,question,options,correct_option,explanation)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT DO NOTHING`,
          [card.stepId,quest.id,museum.id,card.id,index+1,card.title,card.description,card.question,JSON.stringify(card.options),card.correctOption,card.description])
          await client.query('INSERT INTO quest_reward_cards VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [quest.id,card.id,museum.id])
        }
      }
      await client.query('INSERT INTO achievements(id,slug,title,description,museum_id,required_cards) VALUES ($1,$2,$3,$4,$5,10) ON CONFLICT DO NOTHING',
        [stableId('achievement-'+museum.slug),'museum-'+museum.slug,`Знаток: ${museum.shortName}`,'Собрать все 10 карточек музея.',museum.id])
    }
    await client.query(`INSERT INTO achievements(id,slug,title,description,required_cards) VALUES
      ($1,'first-discovery','Первое открытие','Получить первую карточку.',1),
      ($2,'complete-collection','Три музея — тридцать историй','Собрать 30 карточек трёх музеев.',30) ON CONFLICT DO NOTHING`, [stableId('first-discovery'),stableId('complete-collection')])
    await client.query('COMMIT')
  } catch (error) { await client.query('ROLLBACK'); throw error }
  finally { client.release() }
}
