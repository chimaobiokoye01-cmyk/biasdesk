// GET /api/sentiment -> share of traders long vs short, per market. Refreshed at most every 30 minutes.
// Forex, gold, silver, oil, indices: Myfxbook Community Outlook (free account: MYFXBOOK_EMAIL / MYFXBOOK_PASSWORD).
// Bitcoin, Ethereum: OKX public long/short account ratio (no account needed).
const MAP = { EURUSD: 'EURUSD', GBPUSD: 'GBPUSD', USDJPY: 'USDJPY', AUDUSD: 'AUDUSD', USDCAD: 'USDCAD', USDCHF: 'USDCHF', NZDUSD: 'NZDUSD',
  XAUUSD: 'XAUUSD', GOLD: 'XAUUSD', XAGUSD: 'XAGUSD', SILVER: 'XAGUSD', WTI: 'USOIL', USOIL: 'USOIL', XTIUSD: 'USOIL',
  NAS100: 'US100', USTEC: 'US100', US100: 'US100', NDX: 'US100', SPX500: 'US500', US500: 'US500', SP500: 'US500', US30: 'US30', DJI: 'US30',
  GER30: 'GER40', GER40: 'GER40', DE40: 'GER40', DAX: 'GER40', BTCUSD: 'BTC', ETHUSD: 'ETH' };
async function myfxbook(env) {
  if (!env.MYFXBOOK_EMAIL || !env.MYFXBOOK_PASSWORD) return {};
  const q = new URLSearchParams({ email: env.MYFXBOOK_EMAIL, password: env.MYFXBOOK_PASSWORD });
  const login = await fetch('https://www.myfxbook.com/api/login.json?' + q).then(r => r.json());
  if (login.error || !login.session) return {};
  const s = encodeURIComponent(decodeURIComponent(login.session));
  try {
    const d = await fetch(`https://www.myfxbook.com/api/get-community-outlook.json?session=${s}`).then(r => r.json());
    const out = {};
    for (const x of d.symbols || []) {
      const id = MAP[String(x.name).toUpperCase().replace(/[^A-Z0-9]/g, '')];
      if (!id || out[id]) continue;
      out[id] = { long: Math.round(+x.longPercentage), short: Math.round(+x.shortPercentage), traders: x.totalPositions ?? null, src: 'Myfxbook' };
    }
    return out;
  } finally { fetch(`https://www.myfxbook.com/api/logout.json?session=${s}`).catch(() => {}); }
}
async function okx() {
  const out = {};
  for (const [ccy, id] of [['BTC', 'BTC'], ['ETH', 'ETH']]) {
    try {
      const d = await fetch(`https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy=${ccy}&period=1H`).then(r => r.json());
      const ratio = +(d.data && d.data[0] && d.data[0][1]);
      if (ratio > 0) { const long = Math.round(ratio / (1 + ratio) * 100); out[id] = { long, short: 100 - long, src: 'OKX' }; }
    } catch (e) {}
  }
  return out;
}
export async function onRequestGet({ request, env, waitUntil }) {
  const cache = caches.default, key = new Request(new URL('/api/sentiment', request.url).toString());
  const hit = await cache.match(key); if (hit) return hit;
  const [a, b] = await Promise.all([myfxbook(env).catch(() => ({})), okx().catch(() => ({}))]);
  const res = new Response(JSON.stringify({ updated: new Date().toISOString(), items: { ...a, ...b } }),
    { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=1800' } });
  waitUntil(cache.put(key, res.clone()));
  return res;
}
