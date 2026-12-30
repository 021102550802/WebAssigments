function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  switch (err.code) {
    case '23505':
      return res.status(409).json({ error: 'Conflict: duplicate value' });
    case '23503':
      return res.status(req.method === 'DELETE' ? 409 : 400).json({
        error: req.method === 'DELETE'
          ? 'Conflict: record is referenced by other rows'
          : 'Bad Request: unknown foreign key reference',
      });
    case '23514':
      return res.status(400).json({ error: 'Bad Request: constraint violation' });
    case '22P02':
      return res.status(400).json({ error: 'Bad Request: invalid input syntax' });
    default:
      return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { errorHandler };