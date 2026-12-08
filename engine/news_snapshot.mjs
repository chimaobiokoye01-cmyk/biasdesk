// Writes site/data/news.json (fallback when the live /api/news is unavailable, and for previews).
import { collect } from '../lib/news-core.mjs';
import { writeFileSync } from 'node:fs';
const d = await collect(fetch);
writeFileSync(new URL('../site/data/news.json', import.meta.url), JSON.stringify(d));
console.log('news.json:', d.items.length, 'items from', d.sources, 'feeds');
