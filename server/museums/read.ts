import type pg from 'pg'
import { HttpError } from './errors.js'

export type Database = Pick<pg.PoolClient, 'query'>
const tagJson = (relation: 'museum' | 'card', alias: string) => `COALESCE((SELECT jsonb_agg(jsonb_build_object('slug',t.slug,'label',t.label) ORDER BY t.label)
  FROM ${relation}_tags rt JOIN tags t ON t.id=rt.tag_id WHERE rt.${relation}_id=${alias}.id),'[]'::jsonb)`

export async function listMuseums(db: Database, preview: boolean) {
  const result = await db.query(`SELECT m.id,m.slug,m.name,m.short_name AS "shortName",m.description,m.address,
    m.latitude,m.longitude,m.kind,m.website,m.access_note AS "accessNote",m.coordinate_note AS "coordinateNote",
    m.status <> 'published' AS preview,m.verified_at AS "verifiedAt",${tagJson('museum','m')} AS tags,
    (SELECT count(*)::int FROM cards c WHERE c.museum_id=m.id AND (c.status='published' OR $1)) AS "cardCount",
    (SELECT c.image_url FROM cards c WHERE c.museum_id=m.id AND (c.status='published' OR ($1 AND c.status='review')) ORDER BY c.sort_order LIMIT 1) AS "coverImageUrl"
    FROM museums m WHERE m.status='published' OR ($1 AND m.status='review') ORDER BY m.name`, [preview])
  return result.rows
}

export async function museumDetail(db: Database, slug: string, preview: boolean) {
  const museums = await listMuseums(db, preview)
  const museum = museums.find((item) => item.slug === slug || item.id === slug)
  if (!museum) throw new HttpError(404, 'Музей не найден или ещё не опубликован.')
  const sources = await db.query(`SELECT title,url,checked_at AS "checkedAt",review_status AS status FROM content_sources
    WHERE museum_id=$1 AND (review_status='published' OR ($2 AND review_status='review')) ORDER BY title`, [museum.id,preview])
  const cards = await listCards(db, preview, { museum: museum.slug })
  const quests = await db.query(`SELECT q.id,q.slug,q.title,q.description,q.sort_order AS "sortOrder",
    (SELECT count(*)::int FROM quest_steps s WHERE s.quest_id=q.id) AS "stepCount",
    (SELECT jsonb_agg(card_id) FROM quest_reward_cards r WHERE r.quest_id=q.id) AS "rewardCardIds"
    FROM quests q WHERE q.museum_id=$1 AND (q.status='published' OR ($2 AND q.status='review')) ORDER BY q.sort_order`, [museum.id,preview])
  return { ...museum, sources: sources.rows, cards, quests: quests.rows }
}

export type CardFilters = { museum?: string; tags?: string[]; rarity?: string; q?: string; ownership?: 'owned' | 'all' }
export async function listCards(db: Database, preview: boolean, filters: CardFilters = {}, userId?: string) {
  const result = await db.query(`SELECT c.id,c.slug,c.title,c.rarity,c.description,c.reward_note AS "rewardNote",
    c.image_url AS "imageUrl",c.image_index AS "imageIndex",c.image_alt AS "imageAlt",c.rights_note AS "rightsNote",
    c.status <> 'published' AS preview,c.status,m.id AS "museumId",m.slug AS "museumSlug",m.short_name AS "museumName",m.kind AS "museumKind",
    ${tagJson('card','c')} AS tags,uc.acquired_at AS "acquiredAt",uc.user_id IS NOT NULL AS owned,COALESCE(uc.preview,false) AS "previewReward"
    FROM cards c JOIN museums m ON m.id=c.museum_id
    LEFT JOIN user_cards uc ON uc.card_id=c.id AND uc.user_id=$2 AND ($1 OR NOT uc.preview)
    WHERE ((c.status='published' AND m.status='published') OR ($1 AND c.status IN ('review','published') AND m.status IN ('review','published')) OR (c.status='archived' AND uc.user_id IS NOT NULL))
      AND ($3::text IS NULL OR m.slug=$3)
      AND ($4::text IS NULL OR c.rarity::text=$4)
      AND (cardinality($5::text[])=0 OR EXISTS(SELECT 1 FROM card_tags ct JOIN tags t ON t.id=ct.tag_id WHERE ct.card_id=c.id AND t.slug=ANY($5::text[])))
      AND ($6='' OR c.title COLLATE "pg_c_utf8" ILIKE '%' || $6 || '%' OR c.description COLLATE "pg_c_utf8" ILIKE '%' || $6 || '%' OR m.name COLLATE "pg_c_utf8" ILIKE '%' || $6 || '%')
      AND (NOT $7 OR uc.user_id IS NOT NULL)
    ORDER BY m.name,c.sort_order`, [preview,userId ?? null,filters.museum ?? null,filters.rarity ?? null,filters.tags ?? [],(filters.q ?? '').replace(/[\\%_]/g,'\\$&'),filters.ownership === 'owned'])
  return result.rows
}

export async function collection(db: Database, userId: string, preview: boolean, filters: CardFilters) {
  const [items, all, museums, tags, achievements] = await Promise.all([
    listCards(db,preview,filters,userId), listCards(db,preview,{},userId), listMuseums(db,preview),
    db.query('SELECT slug,label FROM tags ORDER BY label'),
    db.query(`SELECT a.id,a.slug,a.title,a.description,a.required_cards AS "requiredCards",a.museum_id AS "museumId",
      ua.acquired_at AS "acquiredAt",COALESCE(ua.preview,false) AS "previewReward"
      FROM achievements a LEFT JOIN user_achievements ua ON ua.achievement_id=a.id AND ua.user_id=$1 AND ($2 OR NOT ua.preview)
      WHERE a.museum_id IS NULL OR EXISTS(SELECT 1 FROM museums m WHERE m.id=a.museum_id AND (m.status='published' OR ($2 AND m.status='review')))
      ORDER BY a.required_cards,a.title`, [userId,preview]),
  ])
  return {
    items, museums, tags: tags.rows, preview,
    summary: { owned: all.filter((card) => card.owned).length, total: all.length, achievements: achievements.rows.filter((a) => a.acquiredAt).length },
    achievements: achievements.rows.map((a) => ({ ...a, progress: all.filter((card) => card.owned && (!a.museumId || card.museumId === a.museumId)).length })),
  }
}

export async function visitState(db: Database, visitId: string, userId: string, preview: boolean) {
  const found = await db.query(`SELECT v.id,v.museum_id AS "museumId",v.status,v.preview,v.started_at AS "startedAt",v.completed_at AS "completedAt",m.slug AS "museumSlug",m.short_name AS "museumName"
    FROM visits v JOIN museums m ON m.id=v.museum_id WHERE v.id=$1 AND v.user_id=$2 AND (m.status='published' OR ($3 AND m.status='review')) AND ($3 OR NOT v.preview)`, [visitId,userId,preview])
  const visit = found.rows[0]
  if (!visit) throw new HttpError(404,'Посещение не найдено или недоступно для этого аккаунта.')
  const steps = await db.query(`SELECT s.id,s.quest_id AS "questId",s.title,s.story,s.question,s.options,s.sort_order AS "sortOrder",s.card_id AS "cardId",
    q.title AS "questTitle",q.sort_order AS "questOrder",p.completed_at IS NOT NULL AS completed
    FROM quest_steps s JOIN quests q ON q.id=s.quest_id
    LEFT JOIN step_progress p ON p.step_id=s.id AND p.visit_id=$1
    WHERE s.museum_id=$2 AND (q.status='published' OR ($3 AND q.status='review')) ORDER BY q.sort_order,s.sort_order`, [visitId,visit.museumId,preview])
  const cards = await listCards(db,preview,{ museum: visit.museumSlug },userId)
  return { ...visit, steps: steps.rows, cards, completedSteps: steps.rows.filter((step) => step.completed).length, totalSteps: steps.rows.length,
    currentStepId: steps.rows.find((step) => !step.completed)?.id ?? null }
}
