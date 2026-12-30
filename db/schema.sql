CREATE EXTENSION IF NOT EXISTS pgcrypto;

DROP TABLE IF EXISTS show_genres;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS genres;
DROP TABLE IF EXISTS shows;

CREATE TABLE shows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  type text NOT NULL CHECK (type IN ('movie', 'series')),
  year integer NOT NULL CHECK (year BETWEEN 1888 AND 2100),
  status text NOT NULL CHECK (status IN ('plan', 'watching', 'done', 'dropped')),
  rating numeric(3,1) CHECK (rating IS NULL OR (rating BETWEEN 1 AND 10)),
  poster_url text,
  episode_count integer CHECK (episode_count IS NULL OR episode_count >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (title, year)
);

CREATE TABLE genres (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE show_genres (
  show_id uuid NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  genre_id uuid NOT NULL REFERENCES genres(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (show_id, genre_id)
);

CREATE TABLE reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  show_id uuid NOT NULL REFERENCES shows(id) ON DELETE RESTRICT,
  author text NOT NULL,
  score integer NOT NULL CHECK (score BETWEEN 1 AND 10),
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_shows_title ON shows (title);
CREATE INDEX idx_show_genres_show_id ON show_genres (show_id);
CREATE INDEX idx_show_genres_genre_id ON show_genres (genre_id);
CREATE INDEX idx_reviews_show_id ON reviews (show_id);