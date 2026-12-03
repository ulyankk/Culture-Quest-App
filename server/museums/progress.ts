import { createHash } from 'node:crypto'
import type pg from 'pg'
import { HttpError } from './errors.js'
import { visitState } from './read.js'

export async function startVisit(pool: pg.Pool, userId: string, museumId: string, preview: boolean) {
  const museum = await pool.query(`SELECT id,status FROM museums WHERE id=$1 AND (status='published' OR ($2 AND status='review'))`, [museumId,preview])
  if (!museum.rows[0]) throw new HttpError(404,'Музей не найден.')
  const ready = await pool.query(`SELECT
    (SELECT count(*)::int FROM quests WHERE museum_id=$1 AND (status='published' OR ($2 AND status='review'))) AS quests,
    (SELECT count(*)::int FROM cards WHERE museum_id=$1 AND (status='published' OR ($2 AND status='review'))) AS cards,
    EXISTS(SELECT 1 FROM quests WHERE museum_id=$1 AND status='review') OR EXISTS(SELECT 1 FROM cards WHERE museum_id=$1 AND status='review') AS preview`, [museumId,preview])
  if (ready.rows[0].quests !== 3 || ready.rows[0].cards !== 10) throw new HttpError(409,'Маршрут ещё не подготовлен к прохождению.')
  const mode = museum.rows[0].status !== 'published' || ready.rows[0].preview
  const result = await pool.query(`INSERT INTO visits(user_id,museum_id,preview) VALUES ($1,$2,$3)
    ON CONFLICT (user_id,museum_id,preview) WHERE status='active' DO UPDATE SET user_id=EXCLUDED.user_id RETURNING id`, [userId,museumId,mode])
  return visitState(pool,result.rows[0].id,userId,preview)
}

export type AnswerInput = { stepId: string; optionId: string; idempotencyKey: string }
export async function answerStep(pool: pg.Pool, userId: string, visitId: string, input: AnswerInput, preview: boolean) {
  const client = await pool.connect()
  const hash = createHash('sha256').update(JSON.stringify([visitId,input.stepId,input.optionId])).digest('hex')
  try {
    await client.query('BEGIN')
    // Единый порядок блокировок предотвращает гонки между посещениями одного пользователя.
    await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [userId])
    const found = await client.query('SELECT * FROM visits WHERE id=$1 AND user_id=$2 FOR UPDATE', [visitId,userId])
    const visit = found.rows[0]
    if (!visit || (visit.preview && !preview)) throw new HttpError(404,'Посещение не найдено.')
    const previous = await client.query('SELECT request_hash,response FROM answer_events WHERE user_id=$1 AND idempotency_key=$2', [userId,input.idempotencyKey])
    if (previous.rows[0]) {
      if (previous.rows[0].request_hash !== hash) throw new HttpError(409,'Этот идентификатор запроса уже использован для другого ответа.')
      const response = { ...previous.rows[0].response, visit: await visitState(client,visitId,userId,preview) }
      await client.query('COMMIT')
      return response
    }
    if (visit.status !== 'active') throw new HttpError(409,'Маршрут уже завершён.')
    const next = await client.query(`SELECT s.* FROM quest_steps s JOIN quests q ON q.id=s.quest_id JOIN museums m ON m.id=s.museum_id
      WHERE s.museum_id=$1 AND (m.status='published' OR ($2 AND m.status='review')) AND (q.status='published' OR ($2 AND q.status='review'))
      AND NOT EXISTS(SELECT 1 FROM step_progress p WHERE p.visit_id=$3 AND p.step_id=s.id)
      ORDER BY q.sort_order,s.sort_order LIMIT 1`, [visit.museum_id,preview,visitId])
    const step = next.rows[0]
    if (!step || step.id !== input.stepId) throw new HttpError(409,'Откройте текущий шаг маршрута. Пропускать шаги нельзя.')
    if (!step.options.some((option: { id: string }) => option.id === input.optionId)) throw new HttpError(400,'Выберите один из предложенных ответов.')
    const correct = input.optionId === step.correct_option
    let questCompleted = false
    let rewardCardIds: string[] = []
    let achievementIds: string[] = []
    if (correct) {
      await client.query('INSERT INTO step_progress(visit_id,step_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [visitId,step.id])
      const remaining = await client.query(`SELECT 1 FROM quest_steps s WHERE s.quest_id=$1 AND NOT EXISTS(SELECT 1 FROM step_progress p WHERE p.visit_id=$2 AND p.step_id=s.id)`, [step.quest_id,visitId])
      if (!remaining.rowCount) {
        const completed = await client.query('INSERT INTO quest_completions VALUES ($1,$2,$3,now()) ON CONFLICT DO NOTHING RETURNING quest_id', [visitId,step.quest_id,visit.museum_id])
        questCompleted = !!completed.rowCount
        if (questCompleted) {
          const awarded = await client.query(`INSERT INTO user_cards(user_id,card_id,visit_id,preview)
            SELECT $1,r.card_id,$2,$3 FROM quest_reward_cards r JOIN cards c ON c.id=r.card_id
            WHERE r.quest_id=$4 AND (c.status='published' OR ($5 AND c.status='review'))
            ON CONFLICT (user_id,card_id) DO UPDATE SET preview=false,visit_id=EXCLUDED.visit_id,acquired_at=now()
              WHERE user_cards.preview AND NOT EXCLUDED.preview RETURNING card_id`, [userId,visitId,visit.preview,step.quest_id,preview])
          rewardCardIds = awarded.rows.map((row) => row.card_id)
          const achievements = await client.query(`INSERT INTO user_achievements(user_id,achievement_id,preview)
            SELECT $1,a.id,$2 FROM achievements a WHERE
              (SELECT count(*) FROM user_cards uc JOIN cards c ON c.id=uc.card_id WHERE uc.user_id=$1 AND ($2 OR NOT uc.preview) AND (a.museum_id IS NULL OR c.museum_id=a.museum_id)) >= a.required_cards
            ON CONFLICT (user_id,achievement_id) DO UPDATE SET preview=false,acquired_at=now()
              WHERE user_achievements.preview AND NOT EXCLUDED.preview RETURNING achievement_id`, [userId,visit.preview])
          achievementIds = achievements.rows.map((row) => row.achievement_id)
        }
      }
      const unfinished = await client.query('SELECT 1 FROM quest_steps s WHERE s.museum_id=$1 AND NOT EXISTS(SELECT 1 FROM step_progress p WHERE p.visit_id=$2 AND p.step_id=s.id)', [visit.museum_id,visitId])
      if (!unfinished.rowCount) await client.query("UPDATE visits SET status='completed',completed_at=now() WHERE id=$1", [visitId])
    }
    const state = await visitState(client,visitId,userId,preview)
    const response = { correct, message: correct ? 'Верно! Открытие сохранено.' : 'Попробуйте ещё раз: ответ можно найти в истории над вопросом.',
      explanation: correct ? step.explanation : null, questCompleted, rewardCardIds, achievementIds, visit: state }
    await client.query('INSERT INTO answer_events(user_id,idempotency_key,visit_id,request_hash,response) VALUES ($1,$2,$3,$4,$5)', [userId,input.idempotencyKey,visitId,hash,JSON.stringify(response)])
    await client.query('COMMIT')
    return response
  } catch (error) { await client.query('ROLLBACK'); throw error }
  finally { client.release() }
}
