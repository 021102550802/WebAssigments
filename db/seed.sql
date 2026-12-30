INSERT INTO genres (name) VALUES
  ('Drama'), ('Sci-Fi'), ('Action'), ('Comedy'), ('Fantasy'), ('Crime')
ON CONFLICT (name) DO NOTHING;

INSERT INTO shows (title, type, year, status, rating, episode_count) VALUES
  ('Breaking Bad', 'series', 2008, 'done', 9.5, 62),
  ('Dark', 'series', 2017, 'done', 9.0, 26),
  ('Arcane', 'series', 2021, 'watching', 9.2, 18),
  ('Severance', 'series', 2022, 'watching', 8.8, 19),
  ('The Wire', 'series', 2002, 'plan', NULL, 60),
  ('Interstellar', 'movie', 2014, 'done', 9.0, 1),
  ('Dune', 'movie', 2021, 'done', 8.5, 1),
  ('Oppenheimer', 'movie', 2023, 'done', 8.7, 1),
  ('Chernobyl', 'series', 2019, 'done', 9.4, 5),
  ('The Bear', 'series', 2022, 'dropped', 7.5, 28)
ON CONFLICT (title, year) DO NOTHING;

INSERT INTO show_genres (show_id, genre_id)
SELECT s.id, g.id FROM shows s JOIN genres g ON
  (s.title = 'Breaking Bad' AND g.name IN ('Drama', 'Crime')) OR
  (s.title = 'Dark' AND g.name IN ('Drama', 'Sci-Fi')) OR
  (s.title = 'Arcane' AND g.name IN ('Action', 'Fantasy')) OR
  (s.title = 'Severance' AND g.name IN ('Drama', 'Sci-Fi')) OR
  (s.title = 'The Wire' AND g.name IN ('Drama', 'Crime')) OR
  (s.title = 'Interstellar' AND g.name = 'Sci-Fi') OR
  (s.title = 'Dune' AND g.name IN ('Sci-Fi', 'Action')) OR
  (s.title = 'Oppenheimer' AND g.name = 'Drama') OR
  (s.title = 'Chernobyl' AND g.name = 'Drama') OR
  (s.title = 'The Bear' AND g.name IN ('Drama', 'Comedy'))
ON CONFLICT DO NOTHING;

INSERT INTO reviews (show_id, author, score, text) VALUES
  ((SELECT id FROM shows WHERE title = 'Breaking Bad'), 'Kalizhan Makush', 10, 'Best pacing and character arc.'),
  ((SELECT id FROM shows WHERE title = 'Dark'), 'Alex', 9, 'Complex timeline, great payoff.'),
  ((SELECT id FROM shows WHERE title = 'Arcane'), 'Dana', 9, 'Incredible animation quality.'),
  ((SELECT id FROM shows WHERE title = 'Severance'), 'Timur', 9, 'Strong mystery and tension.'),
  ((SELECT id FROM shows WHERE title = 'Interstellar'), 'Aidar', 9, 'Unforgettable soundtrack and visuals.');   