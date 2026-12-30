const { pool } = require('../db/pool');

const SORT_WHITELIST = {
  title: 's.title',
  year: 's.year',
  rating: 's.rating',
  created_at: 's.created_at',
};

async function findAll({ q, status, sort = 'created_at', order = 'desc', page = 1, limit = 10 }) {
  const sortCol = SORT_WHITELIST[sort] || 's.created_at';
  const sortOrder = String(order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const conds = [];
  const params = [];

  if (q) {
    params.push(`%${q}%`);
    conds.push(`s.title ILIKE $${params.length}`);
  }
  if (status) {
    params.push(status);
    conds.push(`s.status = $${params.length}`);
  }

  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const countRes = await pool.query(`SELECT COUNT(*)::int AS total FROM shows s ${where}`, params);
  const total = countRes.rows[0].total;

  params.push(limit, (page - 1) * limit);
  const sql = `
    SELECT s.*,
      COALESCE(ARRAY_AGG(DISTINCT g.name) FILTER (WHERE g.name IS NOT NULL), '{}') AS genres
    FROM shows s
    LEFT JOIN show_genres sg ON sg.show_id = s.id
    LEFT JOIN genres g ON g.id = sg.genre_id
    ${where}
    GROUP BY s.id
    ORDER BY ${sortCol} ${sortOrder}
    LIMIT $${params.length - 1} OFFSET $${params.length}
  `;
  const { rows } = await pool.query(sql, params);
  return { data: rows, meta: { page, limit, total } };
}

async function findById(id) {
  const sql = `
    SELECT s.*,
      COALESCE(ARRAY_AGG(DISTINCT g.name) FILTER (WHERE g.name IS NOT NULL), '{}') AS genres,
      COALESCE(
        JSONB_AGG(DISTINCT JSONB_BUILD_OBJECT(
          'id', r.id, 'author', r.author, 'score', r.score, 'text', r.text, 'created_at', r.created_at
        )) FILTER (WHERE r.id IS NOT NULL),
        '[]'::jsonb
      ) AS reviews
    FROM shows s
    LEFT JOIN show_genres sg ON sg.show_id = s.id
    LEFT JOIN genres g ON g.id = sg.genre_id
    LEFT JOIN reviews r ON r.show_id = s.id
    WHERE s.id = $1
    GROUP BY s.id
  `;
  const { rows } = await pool.query(sql, [id]);
  return rows[0] || null;
}

async function upsertGenres(client, showId, genres) {
  await client.query('DELETE FROM show_genres WHERE show_id = $1', [showId]);
  for (const raw of genres) {
    const name = raw.trim();
    const gRes = await client.query(
      `INSERT INTO genres (name) VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [name]
    );
    await client.query(
      'INSERT INTO show_genres (show_id, genre_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [showId, gRes.rows[0].id]
    );
  }
}

async function create(data) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query(
      `INSERT INTO shows (title, type, year, status, rating, poster_url, episode_count)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [data.title.trim(), data.type, data.year, data.status, data.rating ?? null, data.poster_url ?? null, data.episode_count ?? null]
    );
    await upsertGenres(client, res.rows[0].id, data.genres);
    await client.query('COMMIT');
    return findById(res.rows[0].id);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function update(id, data) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const res = await client.query(
      `UPDATE shows
       SET title = $1, type = $2, year = $3, status = $4, rating = $5, poster_url = $6, episode_count = $7
       WHERE id = $8
       RETURNING *`,
      [data.title.trim(), data.type, data.year, data.status, data.rating ?? null, data.poster_url ?? null, data.episode_count ?? null, id]
    );
    if (!res.rows[0]) {
      await client.query('ROLLBACK');
      return null;
    }
    await upsertGenres(client, id, data.genres);
    await client.query('COMMIT');
    return findById(id);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function remove(id) {
  const { rowCount } = await pool.query('DELETE FROM shows WHERE id = $1', [id]);
  return rowCount > 0;
}

async function getReviewsReport({ from, to } = {}) {
  const conds = [];
  const params = [];
  if (from) { params.push(from); conds.push(`r.created_at >= $${params.length}`); }
  if (to) { params.push(to); conds.push(`r.created_at <= $${params.length}`); }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';

  const sql = `
    SELECT s.id, s.title, s.type, s.year,
      COUNT(r.id)::int AS review_count,
      ROUND(AVG(r.score), 2) AS avg_score
    FROM shows s
    LEFT JOIN reviews r ON r.show_id = s.id
    ${where}
    GROUP BY s.id
    ORDER BY review_count DESC, s.title ASC
  `;
  const { rows } = await pool.query(sql, params);
  return rows;
}

module.exports = { findAll, findById, create, update, remove, getReviewsReport };