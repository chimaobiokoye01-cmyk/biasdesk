// GET /api/news -> latest market-moving headlines from free RSS feeds (headline, short summary, link to source).
// Cached at Cloudflare's edge for 90 seconds, so new headlines show up within ~2 minutes of release.
import { collect } from '../../../lib/news-core.mjs';
export async function onRequestGet({ request, waitUntil }) {
  const cache = caches.default;
  const key = new Request(new URL('/api/news', request.url).toString());
  let res = await cache.match(key);
  if (res) return res;
  const data = await collect(fetch);
  res = new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=90' } });
  waitUntil(cache.put(key, res.clone()));
  return res;
}
