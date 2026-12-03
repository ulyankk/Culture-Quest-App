CREATE TYPE content_status AS ENUM ('draft', 'review', 'published', 'archived');
CREATE TYPE card_rarity AS ENUM ('common', 'medium', 'epic', 'legendary');

CREATE TABLE museums (
  id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  short_name text NOT NULL,
  description text NOT NULL,
  address text NOT NULL,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  kind text NOT NULL CHECK (kind IN ('gallery', 'city', 'kremlin')),
  website text NOT NULL,
  access_note text NOT NULL,
  coordinate_note text NOT NULL,
  source_document text NOT NULL,
  status content_status NOT NULL DEFAULT 'review',
  verified_at date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE tags (id uuid PRIMARY KEY, slug text NOT NULL UNIQUE, label text NOT NULL);
CREATE TABLE museum_tags (
  museum_id uuid NOT NULL REFERENCES museums ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES tags,
  PRIMARY KEY (museum_id, tag_id)
);
CREATE TABLE cards (
  id uuid PRIMARY KEY,
  museum_id uuid NOT NULL REFERENCES museums,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  rarity card_rarity NOT NULL,
  description text NOT NULL,
  reward_note text NOT NULL,
  image_url text NOT NULL,
  image_index smallint NOT NULL CHECK (image_index BETWEEN 0 AND 9),
  image_alt text NOT NULL,
  rights_note text NOT NULL,
  sort_order smallint NOT NULL,
  status content_status NOT NULL DEFAULT 'review',
  UNIQUE (id, museum_id),
  UNIQUE (museum_id, sort_order)
);
CREATE TABLE card_tags (
  card_id uuid NOT NULL REFERENCES cards ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES tags,
  PRIMARY KEY (card_id, tag_id)
);
CREATE INDEX card_tags_tag_idx ON card_tags(tag_id, card_id);
CREATE TABLE content_sources (
  id uuid PRIMARY KEY,
  museum_id uuid NOT NULL REFERENCES museums,
  title text NOT NULL,
  url text NOT NULL,
  checked_at date,
  review_status content_status NOT NULL DEFAULT 'review'
);
CREATE TABLE quests (
  id uuid PRIMARY KEY,
  museum_id uuid NOT NULL REFERENCES museums,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  sort_order smallint NOT NULL CHECK (sort_order BETWEEN 1 AND 3),
  status content_status NOT NULL DEFAULT 'review',
  UNIQUE (id, museum_id),
  UNIQUE (museum_id, sort_order)
);
CREATE TABLE quest_steps (
  id uuid PRIMARY KEY,
  quest_id uuid NOT NULL,
  museum_id uuid NOT NULL,
  card_id uuid NOT NULL,
  sort_order smallint NOT NULL,
  title text NOT NULL,
  story text NOT NULL,
  question text NOT NULL,
  options jsonb NOT NULL CHECK (jsonb_typeof(options) = 'array'),
  correct_option text NOT NULL,
  explanation text NOT NULL,
  FOREIGN KEY (quest_id, museum_id) REFERENCES quests(id, museum_id),
  FOREIGN KEY (card_id, museum_id) REFERENCES cards(id, museum_id),
  UNIQUE (quest_id, sort_order)
);
CREATE TABLE quest_reward_cards (
  quest_id uuid NOT NULL,
  card_id uuid NOT NULL,
  museum_id uuid NOT NULL,
  PRIMARY KEY (quest_id, card_id),
  FOREIGN KEY (quest_id, museum_id) REFERENCES quests(id, museum_id),
  FOREIGN KEY (card_id, museum_id) REFERENCES cards(id, museum_id)
);
CREATE TABLE visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  museum_id uuid NOT NULL REFERENCES museums,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  preview boolean NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (id, user_id),
  UNIQUE (id, museum_id)
);
CREATE UNIQUE INDEX one_active_visit_idx ON visits(user_id, museum_id, preview) WHERE status = 'active';
CREATE TABLE step_progress (
  visit_id uuid NOT NULL REFERENCES visits ON DELETE CASCADE,
  step_id uuid NOT NULL REFERENCES quest_steps,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (visit_id, step_id)
);
CREATE TABLE quest_completions (
  visit_id uuid NOT NULL,
  quest_id uuid NOT NULL,
  museum_id uuid NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (visit_id, quest_id),
  FOREIGN KEY (visit_id, museum_id) REFERENCES visits(id, museum_id) ON DELETE CASCADE,
  FOREIGN KEY (quest_id, museum_id) REFERENCES quests(id, museum_id)
);
CREATE TABLE user_cards (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  card_id uuid NOT NULL REFERENCES cards,
  visit_id uuid NOT NULL,
  preview boolean NOT NULL,
  acquired_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, card_id),
  FOREIGN KEY (visit_id, user_id) REFERENCES visits(id, user_id) ON DELETE CASCADE
);
CREATE INDEX user_cards_acquired_idx ON user_cards(user_id, acquired_at DESC);
CREATE TABLE answer_events (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  idempotency_key uuid NOT NULL,
  visit_id uuid NOT NULL,
  request_hash text NOT NULL,
  response jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, idempotency_key),
  FOREIGN KEY (visit_id, user_id) REFERENCES visits(id, user_id) ON DELETE CASCADE
);
CREATE TABLE achievements (
  id uuid PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  museum_id uuid REFERENCES museums,
  required_cards smallint NOT NULL CHECK (required_cards > 0)
);
CREATE TABLE user_achievements (
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES achievements,
  preview boolean NOT NULL,
  acquired_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, achievement_id)
);
