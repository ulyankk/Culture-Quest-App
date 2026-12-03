-- Посещение с выданными карточками нельзя удалить отдельно от пользователя.
-- При удалении аккаунта обе связанные записи удаляются в одной транзакции.
ALTER TABLE user_cards DROP CONSTRAINT user_cards_visit_id_user_id_fkey;
ALTER TABLE user_cards ADD CONSTRAINT user_cards_visit_id_user_id_fkey
  FOREIGN KEY (visit_id,user_id) REFERENCES visits(id,user_id)
  ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED;
