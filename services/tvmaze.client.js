const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

async function fetchShowByQuery(q) {
  if (!q || typeof q !== 'string' || !q.trim()) {
    throw httpError(400, 'Query parameter q is required');
  }

  const key = q.trim().toLowerCase();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { ...cached.data, cached: true };
  }

  const baseUrl = (process.env.TVMAZE_BASE_URL || 'https://api.tvmaze.com').replace(/\/+$/, '');
  const url = `${baseUrl}/singlesearch/shows?q=${encodeURIComponent(key)}&embed=episodes`;

  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw httpError(504, 'TVMaze API timeout');
    }
    throw httpError(502, 'TVMaze API unreachable');
  }

  if (res.status === 404) throw httpError(404, 'Show not found in TVMaze');
  if (!res.ok) throw httpError(502, `TVMaze API error (${res.status})`);

  let json;
  try {
    json = await res.json();
  } catch {
    throw httpError(502, 'Invalid JSON from TVMaze API');
  }

  const episodes = Array.isArray(json._embedded?.episodes) ? json._embedded.episodes : [];
  const totalMinutes = episodes.reduce((sum, ep) => sum + (ep.runtime || json.averageRuntime || 0), 0);

  const data = {
    title: json.name,
    premiereYear: json.premiered ? Number(json.premiered.slice(0, 4)) : null,
    genres: Array.isArray(json.genres) ? json.genres : [],
    posterUrl: json.image?.medium || json.image?.original || null,
    episodeCount: episodes.length || null,
    estimatedHours: Math.round((totalMinutes / 60) * 10) / 10,
  };

  cache.set(key, { data, fetchedAt: Date.now() });
  return { ...data, cached: false };
}

module.exports = { fetchShowByQuery };