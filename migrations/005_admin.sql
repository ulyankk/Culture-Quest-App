ALTER TABLE users ADD COLUMN role text NOT NULL DEFAULT 'visitor' CHECK (role IN ('visitor','admin'));
ALTER TABLE museums ADD COLUMN revision integer NOT NULL DEFAULT 1;
