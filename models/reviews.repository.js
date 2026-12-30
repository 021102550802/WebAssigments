const { pool } = require('../db/pool');

async function findByShowId(showId) {
  const showCheck = await pool.query('SELECT id FROM shows WHERE id = $1', [showId]);
  if (!showCheck.rows[0]) return null;
  const { rows } = await pool.query(
    'SELECT * FROM reviews WHERE show_id = $1 ORDER BY created_at DESC',
    [showId]
  );
  return rows;
}

async function createWithRatingUpdate(showId, { author, score, text }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Блокируем родительскую строку shows (R6)
    const showRes = await client.query('SELECT id FROM shows WHERE id = $1 FOR UPDATE', [showId]);
    if (!showRes.rows[0]) {
      await client.query('ROLLBACK');
      return null;
    }

    const revRes = await client.query(
      `INSERT INTO reviews (show_id, author, score, text)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [showId, author.trim(), score, text.trim()]
    );

    // Пересчитываем рейтинг шоу в той же транзакции
    await client.query(
      `UPDATE shows
       SET rating = (SELECT ROUND(AVG(score)::numeric, 1) FROM reviews WHERE show_id = $1)
       WHERE id = $1`,
      [showId]
    );

    await client.query('COMMIT');
    return revRes.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { findByShowId, createWithRatingUpdate };