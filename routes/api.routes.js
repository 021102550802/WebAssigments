const express = require('express');
const showsRepo = require('../models/shows.repository');
const reviewsRepo = require('../models/reviews.repository');
const { fetchShowByQuery } = require('../services/tvmaze.client');
const { validateShow, validateReview } = require('../middleware/validate');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.get('/shows', wrap(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page || '1', 10));
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit || '10', 10)));
  if (Number.isNaN(page) || Number.isNaN(limit)) {
    return res.status(400).json({ error: 'Invalid pagination parameters' });
  }
  const result = await showsRepo.findAll({
    q: req.query.q,
    status: req.query.status,
    sort: req.query.sort,
    order: req.query.order,
    page,
    limit,
  });
  res.json(result);
}));

router.get('/shows/:id', wrap(async (req, res) => {
  const show = await showsRepo.findById(req.params.id);
  if (!show) return res.status(404).json({ error: 'Show not found' });
  if (req.query.include === 'external') {
    try {
      show.external = await fetchShowByQuery(show.title);
    } catch {
      show.external = null;
    }
  }
  res.json(show);
}));

router.post('/shows', validateShow, wrap(async (req, res) => {
  let payload = { ...req.body };
  if (req.query.enrich === 'true') {
    const ext = await fetchShowByQuery(payload.title);
    payload.poster_url = payload.poster_url || ext.posterUrl;
    payload.episode_count = payload.episode_count || ext.episodeCount;
  }
  const created = await showsRepo.create(payload);
  res.status(201).location(`/api/shows/${created.id}`).json(created);
}));

router.put('/shows/:id', validateShow, wrap(async (req, res) => {
  const updated = await showsRepo.update(req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Show not found' });
  res.json(updated);
}));

router.delete('/shows/:id', wrap(async (req, res) => {
  const deleted = await showsRepo.remove(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Show not found' });
  res.status(204).end();
}));

router.get('/shows/:id/reviews', wrap(async (req, res) => {
  const reviews = await reviewsRepo.findByShowId(req.params.id);
  if (reviews === null) return res.status(404).json({ error: 'Show not found' });
  res.json(reviews);
}));

router.post('/shows/:id/reviews', validateReview, wrap(async (req, res) => {
  const created = await reviewsRepo.createWithRatingUpdate(req.params.id, req.body);
  if (!created) return res.status(404).json({ error: 'Show not found' });
  res.status(201).json(created);
}));

router.get('/reports/reviews-summary', wrap(async (req, res) => {
  const rows = await showsRepo.getReviewsReport({ from: req.query.from, to: req.query.to });
  res.json(rows);
}));

router.get('/external/tvmaze', wrap(async (req, res) => {
  const data = await fetchShowByQuery(req.query.q);
  res.json(data);
}));

module.exports = router;