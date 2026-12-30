const VALID_TYPES = new Set(['movie', 'series']);
const VALID_STATUSES = new Set(['plan', 'watching', 'done', 'dropped']);

function validateShow(req, res, next) {
  const { title, type, year, genres, status, rating } = req.body;
  const errors = [];

  if (!title || typeof title !== 'string' || !title.trim()) errors.push('title is required');
  if (!VALID_TYPES.has(type)) errors.push('type must be movie or series');
  if (!Number.isInteger(year) || year < 1888 || year > 2100) errors.push('year must be 1888..2100');
  if (!Array.isArray(genres) || genres.length < 1 || !genres.every((g) => typeof g === 'string' && g.trim())) {
    errors.push('genres must be a non-empty array of strings');
  }
  if (!VALID_STATUSES.has(status)) errors.push('status must be plan, watching, done, or dropped');
  if (rating !== undefined && rating !== null && (typeof rating !== 'number' || rating < 1 || rating > 10)) {
    errors.push('rating must be between 1 and 10');
  }

  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });
  next();
}

function validateReview(req, res, next) {
  const { author, score, text } = req.body;
  const errors = [];

  if (!author || typeof author !== 'string' || !author.trim()) errors.push('author is required');
  if (!Number.isInteger(score) || score < 1 || score > 10) errors.push('score must be an integer 1..10');
  if (!text || typeof text !== 'string' || !text.trim()) errors.push('text is required');

  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });
  next();
}

module.exports = { validateShow, validateReview };