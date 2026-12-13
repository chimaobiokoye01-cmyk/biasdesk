// Shared by the live API (/api/news on Cloudflare) and the snapshot script (engine/news_snapshot.mjs).
// Headlines + the publisher's own short summary + a link to the original. We never copy full articles.
export const FEEDS = [
  { url: 'https://www.federalreserve.gov/feeds/press_monetary.xml', src: 'Federal Reserve', kind: 'official' },
  { url: 'https://www.federalreserve.gov/feeds/speeches.xml', src: 'Federal Reserve', kind: 'official' },
  { url: 'https://www.ecb.europa.eu/rss/press.html', src: 'ECB', kind: 'official' },
  { url: 'https://www.bankofcanada.ca/content_type/press-releases/feed/', src: 'Bank of Canada', kind: 'official' },
  { url: 'https://www.rba.gov.au/rss/rss-cb-media-releases.xml', src: 'RBA', kind: 'official' },
  { url: 'https://www.boj.or.jp/en/rss/whatsnew.xml', src: 'Bank of Japan', kind: 'official' },
  { url: 'https://www.bankofengland.co.uk/rss/news', src: 'Bank of England', kind: 'official' },
  { url: 'https://www.investing.com/rss/news_95.rss', src: 'Investing.com', kind: 'news' },   // economic indicators
  { url: 'https://www.investing.com/rss/news_14.rss', src: 'Investing.com', kind: 'news' },   // economy
  { url: 'https://www.investing.com/rss/news_1.rss', src: 'Investing.com', kind: 'news' },    // forex
  { url: 'https://www.investing.com/rss/news_11.rss', src: 'Investing.com', kind: 'news' },   // commodities
  { url: 'https://www.investing.com/rss/news_25.rss', src: 'Investing.com', kind: 'news' },   // stocks
  { url: 'https://www.investing.com/rss/news_301.rss', src: 'Investing.com', kind: 'news' },  // crypto
  { url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories', src: 'MarketWatch', kind: 'news' },
  { url: 'https://feeds.content.dowjones.io/public/rss/mw_bulletins', src: 'MarketWatch', kind: 'news' },
  { url: 'https://feeds.content.dowjones.io/public/rss/mw_realtimeheadlines', src: 'MarketWatch', kind: 'news' },
  { url: 'https://feeds.a.dj.com/rss/RSSMarketsMain.xml', src: 'Wall Street Journal', kind: 'news' },
  { url: 'https://www.ft.com/markets?format=rss', src: 'Financial Times', kind: 'news' },
  { url: 'https://seekingalpha.com/market_currents.xml', src: 'Seeking Alpha', kind: 'news' },
  { url: 'https://markets.businessinsider.com/rss/news', src: 'Business Insider', kind: 'news' },
  { url: 'https://www.economist.com/finance-and-economics/rss.xml', src: 'The Economist', kind: 'news' },
  { url: 'https://www.actionforex.com/feed/', src: 'Action Forex', kind: 'news' },
  { url: 'https://www.nasdaq.com/feed/rssoutbound?category=Markets', src: 'Nasdaq', kind: 'news' },
  { url: 'https://oilprice.com/rss/main', src: 'OilPrice', kind: 'news' },
  { url: 'https://cointelegraph.com/rss', src: 'Cointelegraph', kind: 'news' },
  { url: 'https://decrypt.co/feed', src: 'Decrypt', kind: 'news' },
  { url: 'https://www.theblock.co/rss.xml', src: 'The Block', kind: 'news' },
  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', src: 'BBC World', kind: 'news' },
  { url: 'https://www.aljazeera.com/xml/rss/all.xml', src: 'Al Jazeera', kind: 'news' },
  { url: 'https://feeds.bbci.co.uk/news/business/rss.xml', src: 'BBC', kind: 'news' },
  { url: 'https://www.fxstreet.com/rss/news', src: 'FXStreet', kind: 'news' },          // blocked from some servers; skipped if so
  { url: 'https://investinglive.com/feed/news', src: 'investingLive', kind: 'news' },
];

const unent = s => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const strip = s => unent(unent(s)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (it, t) => { const m = it.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'i')); return m ? m[1] : ''; };

export function parse(xml, feed) {
  const out = [];
  for (const it of xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || []) {
    const title = strip(tag(it, 'title'));
    let link = strip(tag(it, 'link')) || (it.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || '';
    let date = strip(tag(it, 'pubDate') || tag(it, 'dc:date') || tag(it, 'updated'));
    let t = Date.parse(date);
    if (isNaN(t) && /^\d{4}-\d\d-\d\d \d\d:\d\d/.test(date)) t = Date.parse(date.replace(' ', 'T') + 'Z');
    if (!title || !link || isNaN(t)) continue;
    let sum = strip(tag(it, 'description'));
    if (sum.toLowerCase().startsWith(title.toLowerCase().slice(0, 40))) sum = '';
    out.push({ title, link, t, src: feed.src, kind: feed.kind, sum: sum.length > 280 ? sum.slice(0, 277).replace(/\s\S*$/, '') + '…' : sum });
  }
  return out;
}

// ---- relevance + tagging
const K = [
  // [regex, weight, topic, markets]
  [/\b(u\.?s\.? (inflation|jobs|economy|cpi|gdp)|fomc|federal reserve|the fed|fed's|powell|warsh|fed (chair|governor|official)|rate (cut|hike|decision)s?|interest rates?|monetary policy|central bank)\b/i, 3, 'Central banks', ['USD']],
  [/\b(ecb|lagarde|eurozone|euro area|euro)\b/i, 2, 'Central banks', ['EUR']],
  [/\b(bank of england|boe|sterling|pound|uk economy|gilts?)\b/i, 2, null, ['GBP']],
  [/\b(bank of japan|boj|yen|japan)\b/i, 2, null, ['JPY']],
  [/\b(rba|reserve bank of australia|aussie|australia)\b/i, 2, null, ['AUD']],
  [/\b(rbnz|new zealand|kiwi)\b/i, 2, null, ['NZD']],
  [/\b(bank of canada|boc|loonie|canada)\b/i, 2, null, ['CAD']],
  [/\b(snb|swiss|franc)\b/i, 2, null, ['CHF']],
  [/\b(cpi|pce|ppi|inflation|prices rose|price index|core prices)\b/i, 3, 'Inflation', []],
  [/\b(payrolls|nfp|jobs report|jobless|unemployment|labor market|labour market|jobs data|employment)\b/i, 3, 'Jobs', []],
  [/\b(gdp|recession|pmi|ism|retail sales|factory orders|industrial (output|production)|consumer confidence|economy|economic)\b/i, 2, 'Growth', []],
  [/\b(dollar|greenback|dxy|forex|currenc(y|ies)|fx)\b/i, 2, 'Forex', ['USD']],
  [/\b(treasur(y|ies)|bond yields?|yields?|10-year|2-year|note auction)\b/i, 2, 'Bonds', ['USD']],
  [/\b(gold|bullion|silver (prices?|futures)|precious metals?)\b/i, 3, 'Gold & Oil', ['Gold']],
  [/\b(oil|crude|brent|wti|opec|natural gas|lng|energy prices)\b/i, 2, 'Gold & Oil', ['Oil']],
  [/\b(nasdaq|s&p ?500|s&p|dow|wall street|stocks?|shares|equities|index futures)\b/i, 1, 'Stocks', ['US500']],
  [/\b(nvidia|apple|microsoft|amazon|alphabet|google|meta|broadcom|tesla|netflix|amd|oracle|palantir|berkshire|jpmorgan|eli lilly|visa|mastercard|walmart|exxon|costco|earnings|guidance|buyback)\b/i, 1, 'Stocks', ['US100']],
  [/\b(bitcoin|btc|ether(eum)?|eth|crypto|stablecoins?|etf inflows?|solana|xrp)\b/i, 1.5, 'Crypto', ['BTC']],
  [/\b(tariffs?|trade war|sanctions?|war|missile|ceasefire|strike on|geopolitic|election|shutdown|debt ceiling)\b/i, 2, 'Geopolitics', []],
  [/\b(china|chinese|beijing|pboc|yuan)\b/i, 1, null, ['AUD']],
];
const NOISE = /\b(approval of application|enforcement action|termination of enforcement|retire|my husband|my wife|horoscope|recipe|celebrity|nfl|nba|premier league|obituary|advice:|dear|sponsored|press release:|launches multi|airdrop|meme coin|better buy|too cheap|should you buy|buy and hold|millionaire|best .{0,20}stocks? to buy|warren buffett|motley)/i;
const WHY = {
  'Central banks': 'Rate expectations drive currencies first, then gold, indices and crypto.',
  'Inflation': 'Inflation decides how long rates stay high: hotter = firmer currency, pressure on gold and tech.',
  'Jobs': 'A strong job market lets the central bank keep rates high; a weak one brings cuts closer.',
  'Growth': 'Growth data shifts recession and rate-cut odds, moving the currency and stock indices.',
  'Forex': 'Currency moves ripple into gold, oil and US stocks through the dollar.',
  'Bonds': 'Yields are the price of money: rising yields lift the dollar and weigh on gold and tech.',
  'Gold & Oil': 'Commodities react to the dollar, yields, supply news and fear.',
  'Stocks': 'Big company news can move the whole index, especially US100.',
  'Crypto': 'Crypto trades like a high-risk asset: liquidity, rates and regulation drive it.',
  'Geopolitics': 'Shocks push money into safe havens: dollar, yen, franc and gold.',
  'Markets': 'General market news.',
};
export const TOPICS = ['Central banks', 'Inflation', 'Jobs', 'Growth', 'Forex', 'Bonds', 'Gold & Oil', 'Stocks', 'Crypto', 'Geopolitics'];

export function score(item) {
  const text = item.title + ' ' + item.sum;
  if (NOISE.test(text)) return null;
  let s = 0, topics = {}, mk = new Set();
  for (const [re, w, topic, m] of K) {
    if (re.test(item.title)) { s += w * 1.5; if (topic) topics[topic] = (topics[topic] || 0) + w * 1.5; m.forEach(x => mk.add(x)); }
    else if (re.test(item.sum)) { s += w * 0.5; if (topic) topics[topic] = (topics[topic] || 0) + w * 0.5; }
  }
  if (item.kind === 'official') s += 2;
  if (s < 2.5) return null;
  const topic = Object.entries(topics).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Markets';
  return { ...item, score: s, topic, markets: [...mk].slice(0, 4), why: WHY[topic], id: hash(item.link) };
}
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); }

const words = t => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 3));
function similar(a, b) { const A = words(a), B = words(b); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(1, Math.min(A.size, B.size)); }

export async function collect(fetcher = fetch, { maxAgeH = 72, limit = 120 } = {}) {
  const results = await Promise.allSettled(FEEDS.map(async f => {
    const r = await fetcher(f.url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BiasDesk/1.0)', Accept: 'application/rss+xml, application/xml, text/xml' } });
    if (!r.ok) throw new Error(f.url + ' ' + r.status);
    return parse(await r.text(), f);
  }));
  const now = Date.now();
  let all = results.flatMap(r => r.status === 'fulfilled' ? r.value : [])
    .filter(i => i.t <= now + 3600e3 && now - i.t < maxAgeH * 3600e3).map(score).filter(Boolean)
    .sort((a, b) => b.t - a.t);
  const out = [];
  for (const it of all) {
    const dup = out.find(o => Math.abs(o.t - it.t) < 18 * 3600e3 && similar(o.title, it.title) >= 0.6);
    if (dup) { (dup.also ||= []).push({ src: it.src, link: it.link }); if (!dup.sum && it.sum) dup.sum = it.sum; continue; }
    const cap = { Crypto: 16, Stocks: 24, Geopolitics: 14 }[it.topic];
    if (cap && out.filter(o => o.topic === it.topic).length >= cap) continue;
    out.push(it);
  }
  const ok = results.filter(r => r.status === 'fulfilled').length;
  return { updated: new Date(now).toISOString(), sources: ok, items: out.slice(0, limit) };
}
