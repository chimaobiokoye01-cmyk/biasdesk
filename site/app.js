(() => {
const $ = (s, r = document) => r.querySelector(s);
const view = $('#view');
const I = {
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v6a2 2 0 002 2h10a2 2 0 002-2v-6"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M17 14v4a1 1 0 01-1 1H6a1 1 0 01-1-1V8a1 1 0 011-1h4"/></svg>',
  tick: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  dot: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  sim: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>',
  chain: '<svg viewBox="0 0 24 24"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8 7.5l8 9"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 6h7"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M5 4.5h10a3 3 0 013 3v12H8a3 3 0 01-3-3z"/><path d="M5 16.5a3 3 0 013-3h10"/></svg>',
  crowd: '<svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M3 19c.6-3 2.6-5 5-5s4.4 2 5 5M13.5 18.5c.4-2.3 1.6-3.8 3-3.8s2.6 1.5 3 3.8"/></svg>',
  bank: '<svg viewBox="0 0 24 24"><path d="M3.5 9L12 4.5 20.5 9M5 9.5v8M9.5 9.5v8M14.5 9.5v8M19 9.5v8M3.5 19.5h17"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/></svg>',
  dec: '<svg viewBox="0 0 24 24"><rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M8 6v12M13 6v12"/></svg>',
};
const ENT = {amp:'&',lt:'<',gt:'>',quot:'"','#39':"'",apos:"'",rsquo:'\u2019',lsquo:'\u2018',rdquo:'\u201D',ldquo:'\u201C',ndash:'\u2013',mdash:'\u2014',nbsp:' ',hellip:'\u2026'};
const chgCell = m => m.week_so_far == null
  ? `<span class="chg num ${dir(m.last_week)}">${pct(m.last_week)}<small>last wk</small></span>`
  : `<span class="chg num ${dir(m.week_so_far)}">${pct(m.week_so_far)}</span>`;
const esc = s => String(s ?? '').replace(/&(#?\w+);/g, (m, k) => ENT[k] ?? m).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dir = v => v == null ? 'flat' : v > 0.05 ? 'up' : v < -0.05 ? 'dn' : 'flat';
const pct = v => v == null ? '–' : (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) + '%';
const effDir = e => /bull/i.test(e) ? 'up' : /bear/i.test(e) ? 'dn' : 'flat';
const CC = { USD: 'US', EUR: 'Euro', GBP: 'UK', JPY: 'Japan', AUD: 'Australia', CAD: 'Canada', CHF: 'Swiss', NZD: 'NZ', CNY: 'China', ALL: 'Global' };
const lc = s => String(s || '').replace(/ (AM|PM)$/, (m, p) => ' ' + p.toLowerCase());
let W = null, R = null;
const getMy = () => { try { return JSON.parse(localStorage.getItem('my') || '[]'); } catch (e) { return []; } };
const setMy = a => { try { localStorage.setItem('my', JSON.stringify(a)); } catch (e) {} syncAlerts(); };
const myCcys = () => getMy().filter(x => x.startsWith('C:')).map(x => x.slice(2));
const myMks = () => getMy().filter(x => !x.startsWith('C:'));
const touchesMine = e => myCcys().includes(e.country) || e.moves.some(id => myMks().includes(id));
const CNAME = { USD: 'US dollar', EUR: 'Euro', GBP: 'British pound', JPY: 'Japanese yen', AUD: 'Australian dollar', CAD: 'Canadian dollar', CHF: 'Swiss franc', NZD: 'New Zealand dollar' };
const myLabel = x => x.startsWith('C:') ? x.slice(2) : ((W?.markets.find(m => m.id === x) || {}).name || x);
let SENT = null;
async function loadSent() { if (SENT) return SENT; const get = u => fetch(u, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null); const [live, saved] = await Promise.all([get('/api/sentiment'), get('/data/sentiment.json')]); return (SENT = { updated: (live && live.updated) || (saved && saved.updated), items: { ...((saved && saved.items) || {}), ...((live && live.items) || {}) } }); }
const sentBar = (name, x) => `<div class="sb"><div class="sb-t"><b>${esc(name)}</b><span><span class="up">${x.long}% buying</span> · <span class="dn">${x.short}% selling</span></span></div><div class="sb-bar"><i style="width:${x.long}%"></i></div></div>`;
let cat = sessionStorage.getItem('cat') || (getMy().length ? 'Mine' : 'Indices');
let onlyMine = localStorage.getItem('onlyMine') !== '0';

/* traffic source, once per visit */
(() => {
  const q = new URLSearchParams(location.search);
  const src = q.get('src') || q.get('utm_source') || '';
  if (src) sessionStorage.setItem('src', src);
  if (sessionStorage.getItem('seen')) return;
  sessionStorage.setItem('seen', 1);
  const body = JSON.stringify({ src: sessionStorage.getItem('src') || '', ref: document.referrer || '', path: location.hash || '/' });
  try { navigator.sendBeacon ? navigator.sendBeacon('/api/visit', body) : fetch('/api/visit', { method: 'POST', body }); } catch (e) {}
})();

async function load() { return W || (W = await fetch('/data/week.json', { cache: 'no-cache' }).then(r => r.json())); }
async function loadRecap() { if (R) return R; try { R = await fetch('/data/recap.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) {} return R; }

const terms = GLOSSARY.map(g => g.k).sort((a, b) => b.length - a.length);
function linkTerms(text) {
  let t = esc(text), n = 0;
  for (const k of terms) {
    if (n >= 3) break;
    const re = new RegExp('\\b(' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\b', 'i');
    if (re.test(t)) { t = t.replace(re, `<span class="term" role="button" tabindex="0" data-term="${esc(k)}">$1</span>`); n++; }
  }
  return t;
}

/* ================= WEEK ================= */
let selDay = null;
function weekStrip(w) {
  const now = new Date();
  const todayISO = new Date(now.getTime() + 3600e3).toISOString().slice(0, 10); // WAT
  if (!selDay || !w.days.includes(selDay)) selDay = w.days.includes(todayISO) ? todayISO : w.days[0];
  const my = getMy(), filt = my.length && onlyMine;
  const by = d => w.calendar.filter(e => e.date === d && (!filt || touchesMine(e)));
  const days = w.days.map(d => {
    const evs = by(d), hi = evs.filter(e => e.impact === 'High').length, md = evs.length - hi;
    const dt = new Date(d + 'T12:00:00Z');
    const dots = '<em></em>'.repeat(Math.min(hi, 4)) + '<em class="m"></em>'.repeat(Math.min(md, Math.max(0, 4 - hi)));
    return `<button class="day ${d === selDay ? 'on' : ''} ${d === todayISO ? 'today' : ''}" data-day="${d}" aria-pressed="${d === selDay}">
      <b>${dt.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })}</b><span>${dt.getUTCDate()}</span><i>${dots}</i></button>`;
  }).join('');
  const raw = by(selDay), evs = [];
  for (const e of raw) {
    const g = evs.find(x => x.country === e.country && Math.abs(Date.parse(x.time) - Date.parse(e.time)) <= 75 * 60e3);
    if (g) { (g.also ||= []).push(e.title); if (e.impact === 'High' && g.impact !== 'High') g.impact = 'High'; g.moves = [...new Set([...g.moves, ...e.moves])]; if (!g.forecast && e.forecast) { g.forecast = e.forecast; g.previous = e.previous; g.actual = e.actual; } }
    else evs.push({ ...e });
  }
  let list = '', nowPlaced = selDay !== todayISO;
  for (const e of evs) {
    const past = Date.parse(e.time) < now.getTime();
    if (!nowPlaced && !past) { list += `<div class="nowline">Now ${now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' })}</div>`; nowPlaced = true; }
    const nums = e.actual ? `Actual <span class="act">${esc(e.actual)}</span>${e.forecast ? `, forecast ${esc(e.forecast)}` : ''}`
      : [e.forecast && `Forecast ${esc(e.forecast)}`, e.previous && `previous ${esc(e.previous)}`].filter(Boolean).join(', ');
    list += `<button class="ev ${past ? 'past' : ''}" data-ev>
      <span class="tm num">${esc(lc(e.clock))}<small>${esc(CC[e.country] || e.country)}</small></span>
      <span class="ti">${esc(e.title)}${e.also ? `<span class="also">Also ${esc(e.also.map(t => t.replace(/^(RBNZ|BOC|BOE|ECB|FOMC|SNB|RBA|BOJ) /, '')).join(', '))}</span>` : ''}</span><span class="imp ${e.impact === 'High' ? '' : 'm'}" title="${e.impact} impact"></span>
      ${nums ? `<span class="fc num">${nums}</span>` : ''}
      ${e.moves.length ? `<span class="ev-x">${e.moves.slice(0, 8).map(id => { const m = w.markets.find(x => x.id === id); return m ? `<a href="#/m/${id}">${esc(m.name)}</a>` : ''; }).join('')}</span>` : ''}
    </button>`;
  }
  if (!nowPlaced) list += `<div class="nowline">Now</div>`;
  return `<section class="week" aria-label="This week's calendar"><div class="days">${days}</div>
    <div class="evs">${evs.length ? list : `<div class="quiet">${filt ? 'Nothing for your markets this day.' : 'No major releases this day.'}</div>`}</div>
    ${my.length ? `<button class="wk-toggle" data-only>${filt ? 'Showing your markets. Show everything' : 'Showing everything. Show only your markets'}</button>` : ''}</section>`;
}
async function home() {
  view.innerHTML = '<div class="head"><h1>This week</h1></div><div class="skel"></div>';
  const w = await load();
  const draw = () => {
    const my = getMy();
    const cats = my.length ? ['Mine', ...w.categories] : w.categories;
    if (!cats.includes(cat)) cat = cats[0];
    const ccyRow = c => `<a class="row" href="#/c/${c.code}"><span class="ccy">${c.code}</span><div class="main"><div class="t">${esc(c.name)}</div><div class="s">${esc(c.headline)}</div></div>
        <span class="chg num ${dir(c.move)}" title="${esc(c.vs)}">${pct(c.move)}</span>${I.chev}</a>`;
    const mkRow = m => `<a class="row" href="#/m/${m.id}"><div class="main"><div class="t">${esc(m.name)}</div><div class="s">${esc(m.headline.replace(' · ', ', '))}</div></div>
        ${chgCell(m)}${I.chev}</a>`;
    const rowsHTML = cat === 'Mine' ? [...w.currencies.filter(c => myCcys().includes(c.code)).map(ccyRow), ...w.markets.filter(m => myMks().includes(m.id)).map(mkRow)].join('')
      : cat === 'Currencies' ? w.currencies.map(ccyRow).join('') + `<div class="subhead">Pairs</div>` + w.markets.filter(m => m.cat === 'Currencies').map(mkRow).join('')
      : w.markets.filter(m => m.cat === cat).map(mkRow).join('');
    view.innerHTML = `
      <div class="head"><h1>This week</h1><p class="meta">${esc(w.week)}. Times in WAT. Updated ${esc(w.updated.replace(' WAT', ''))}.</p></div>
      ${weekStrip(w)}
      <p class="lede">${esc(w.big_picture.text)}</p>
      <h2 class="sec">Markets <button class="linkbtn" data-pick>${my.length ? 'Edit my markets' : 'Choose my markets'}</button></h2>
      <div class="seg" role="tablist">${cats.map(c => `<button role="tab" data-cat="${c}" class="${c === cat ? 'on' : ''}">${c === 'Mine' ? 'My markets' : c}</button>`).join('')}</div>
      <div class="group">${rowsHTML}</div>
      <div class="group links2"><a class="row" href="#/sentiment"><span class="tool-ic">${I.crowd}</span><div class="main"><div class="t">What traders are buying</div><div class="s">Share of traders long vs short right now</div></div>${I.chev}</a>
      <a class="row" href="#/banks"><span class="tool-ic">${I.bank}</span><div class="main"><div class="t">Central bank rates</div><div class="s">Every major bank’s rate, last move and next decision</div></div>${I.chev}</a></div>
`;
    view.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { selDay = b.dataset.day; draw(); });
    view.querySelectorAll('[data-ev]').forEach(b => b.onclick = e => { if (!e.target.closest('a')) b.classList.toggle('open'); });
    view.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { cat = b.dataset.cat; sessionStorage.setItem('cat', cat); draw(); });
    const ot = view.querySelector('[data-only]'); if (ot) ot.onclick = () => { onlyMine = !onlyMine; localStorage.setItem('onlyMine', onlyMine ? '1' : '0'); draw(); };
    view.querySelector('[data-pick]').onclick = () => pickMarkets(w, () => { cat = getMy().length ? 'Mine' : 'Indices'; draw(); });
    bindSignup();
  };
  draw();
}

/* My markets picker (bottom sheet) */
function pickMarkets(w, done) {
  let sel = new Set(getMy());
  const body = $('#sheetBody');
  const draw = () => {
    body.innerHTML = `<h3>My markets</h3><p class="sheet-sub">Pick what you trade. The week, the calendar and your alerts will focus on these.</p>
      <div class="pk-g"><b>Currencies</b><span class="pk-note">Everything about that currency: its news, its central bank and every pair</span><div class="pk">${w.currencies.map(c => { const id = 'C:' + c.code; return `<button data-id="${id}" class="${sel.has(id) ? 'on' : ''}" aria-pressed="${sel.has(id)}">${c.code}</button>`; }).join('')}</div></div>
      ${w.categories.map(c => `<div class="pk-g"><b>${c === 'Currencies' ? 'Pairs' : c}</b><div class="pk">${w.markets.filter(m => m.cat === c).map(m => `<button data-id="${m.id}" class="${sel.has(m.id) ? 'on' : ''}" aria-pressed="${sel.has(m.id)}">${esc(m.name)}</button>`).join('')}</div></div>`).join('')}
      <div class="actions"><button class="btn plain" data-clear>Clear</button><button class="btn primary" data-save>Save ${sel.size ? `(${sel.size})` : ''}</button></div>`;
    body.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { sel.has(b.dataset.id) ? sel.delete(b.dataset.id) : sel.add(b.dataset.id); draw(); });
    body.querySelector('[data-clear]').onclick = () => { sel = new Set(); draw(); };
    body.querySelector('[data-save]').onclick = () => { setMy([...sel]); sheet.classList.remove('open'); done && done(); toast(sel.size ? 'Saved your markets' : 'Showing all markets'); };
  };
  draw(); sheet.classList.add('open');
}


/* ================= CURRENCY PAGE ================= */
async function currency(code) {
  const w = await load();
  const c = w.currencies.find(x => x.code === code); if (!c) return home();
  view.innerHTML = '<div class="skel"></div>';
  const [banks, sent, nw] = await Promise.all([fetch('/data/banks.json').then(r => r.json()).catch(() => null), loadSent(), NEWS ? Promise.resolve(NEWS) : fetchNews()]);
  const bank = banks && banks.banks.find(b => b.ccy === code);
  const pairs = w.markets.filter(m => m.ccys.includes(code) && (m.cat === 'Currencies' || code !== 'USD'));
  const evs = w.calendar.filter(e => e.country === code);
  const news = (nw.items || []).filter(i => i.markets.includes(code)).slice(0, 6);
  const following = getMy().includes('C:' + code);
  const fmtD = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  view.innerHTML = `<a class="back" href="#/">${I.back}This week</a>
    <div class="mtop"><div><h1>${esc(c.code)}</h1><div class="full">${esc(c.name)}, ${esc(c.country)}</div></div>
      <div class="mnum num"><b class="${dir(c.move)}">${pct(c.move)}</b><span>${esc(c.vs)} this week</span></div></div>
    <div class="actions" style="margin-top:14px"><button class="btn ${following ? 'plain' : 'primary'}" id="follow">${following ? 'Following ' + code : 'Follow ' + code}</button></div>
    ${bank ? `<h2 class="sec">${esc(bank.short)}</h2><a class="group row" href="#/banks"><div class="main"><div class="t num">${esc(bank.shown)}</div><div class="s">${bank.next ? `Next decision ${fmtD(bank.next.date)}, ${esc(lc(bank.next.clock))}${bank.next.forecast ? `. Expected ${esc(bank.next.forecast)}` : ''}` : 'Next decision not set'}</div></div>${I.chev}</a>` : ''}
    <h2 class="sec">${esc(c.country)} releases this week</h2>
    <div class="group">${evs.length ? evs.map(e => `<div class="row cev"><div class="main"><div class="t">${esc(e.title)}${e.impact === 'High' ? ' <span class="hi">High impact</span>' : ''}</div>
      <div class="s num">${esc(e.day)} ${esc(lc(e.clock))}${e.actual ? `. Actual ${esc(e.actual)}` : ''}${e.forecast ? `. Forecast ${esc(e.forecast)}` : ''}${e.previous ? `, previous ${esc(e.previous)}` : ''}</div></div></div>`).join('') : '<div class="empty"><span>No major releases for this currency this week.</span></div>'}</div>
    <h2 class="sec">Pairs and markets</h2>
    <div class="group">${pairs.map(m => `<a class="row" href="#/m/${m.id}"><div class="main"><div class="t">${esc(m.name)}</div><div class="s">${esc(m.headline.replace(' · ', ', '))}</div></div>${chgCell(m)}${I.chev}</a>`).join('')}</div>
    ${pairs.some(m => sent.items[m.id]) ? `<h2 class="sec">What traders hold</h2><div class="group sbg">${pairs.filter(m => sent.items[m.id]).map(m => sentBar(m.name, sent.items[m.id])).join('')}</div>` : ''}
    ${news.length ? `<h2 class="sec">Latest ${esc(code)} news <a class="linkbtn" href="#/news">All news</a></h2><div class="group">${news.map(i => `<a class="story-row" href="${esc(i.link)}" target="_blank" rel="noopener"><div class="by"><b>${esc(i.src)}</b><span>${ago(i.t)}</span></div><h3>${esc(i.title)}</h3></a>`).join('')}</div>` : ''}`;
  $('#follow').onclick = () => { const my = getMy(), id = 'C:' + code; setMy(following ? my.filter(x => x !== id) : [...my, id]); toast(following ? `Stopped following ${code}` : `Following ${code}. It’s in My markets and your alerts.`); currency(code); };
}

/* ================= SENTIMENT ================= */
async function sentiment() {
  view.innerHTML = '<div class="head"><h1>What traders are buying</h1></div><div class="skel"></div>';
  const [w, s] = await Promise.all([load(), loadSent()]);
  const rows = w.markets.filter(m => s.items[m.id]);
  const srcs = [...new Set(Object.values(s.items).map(x => x.src))];
  view.innerHTML = `<div class="head"><h1>What traders are buying</h1><p>The share of traders holding buy vs sell positions right now. It shows how the crowd is positioned. It’s information, not a signal.</p></div>
    ${rows.length ? w.categories.map(c => { const r = rows.filter(m => m.cat === c); return r.length ? `<h2 class="sec">${c === 'Currencies' ? 'Pairs' : c}</h2><div class="group sbg">${r.map(m => `<a href="#/m/${m.id}">${sentBar(m.name, s.items[m.id])}</a>`).join('')}</div>` : ''; }).join('')
    : '<div class="group empty"><b>No positioning data right now</b><span>Check back in a few minutes.</span></div>'}
    <p class="fine">Sources: ${srcs.map(x => x === 'Myfxbook' ? 'Myfxbook community (retail forex traders)' : x === 'OKX' ? 'OKX (crypto futures accounts)' : x).join(', ') || '–'}. Refreshed every 30 minutes. No free source covers individual stocks.</p>`;
}

/* ================= CENTRAL BANKS ================= */
async function banksView() {
  view.innerHTML = '<div class="head"><h1>Central bank rates</h1></div><div class="skel"></div>';
  let d = null; try { d = await fetch('/data/banks.json', { cache: 'no-cache' }).then(r => r.json()); } catch (e) {}
  if (!d) { view.innerHTML = '<div class="head"><h1>Central bank rates</h1></div><div class="group empty"><b>Rates didn’t load</b><span>Check your connection and refresh.</span></div>'; return; }
  const fmtD = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const soon = n => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 7 ? `In ${n} days` : '';
  const rows = [...d.banks].sort((a, b) => (a.next ? a.next.time : 'z').localeCompare(b.next ? b.next.time : 'z'));
  view.innerHTML = `<div class="head"><h1>Central bank rates</h1><p>Interest rates drive every currency. Here’s where each major bank stands and when it decides next. Higher rates usually mean a stronger currency.</p></div>
    <div class="group">${rows.map(b => { const lc2 = b.last_change, n = b.next;
      return `<details class="bk"><summary>
        <div class="bk-l"><b>${esc(b.short)}</b><span>${esc(b.country)}, ${esc(b.ccy)}</span></div>
        <div class="bk-r num">${esc(b.shown)}</div>
        <div class="bk-n">${n ? `<b class="${n.days <= 7 ? 'soon' : ''}">${soon(n.days) || fmtD(n.date)}</b><span>${n.approx ? 'Around ' : ''}${esc(lc(n.clock))}</span>` : '<span>Date not set</span>'}</div>
      </summary><div class="bk-b">
        <div><span>Bank</span><b>${esc(b.name)}</b></div>
        <div><span>Last move</span><b class="${lc2 ? (lc2.bps > 0 ? 'up' : 'dn') : ''}">${lc2 ? `${lc2.bps > 0 ? 'Raised' : 'Cut'} ${Math.abs(lc2.bps / 100).toFixed(2)}% on ${fmtD(lc2.date)}${lc2.date < '2026-01-01' ? ' ' + lc2.date.slice(0, 4) : ''}` : 'Shows after its next move'}</b></div>
        <div><span>Last decision</span><b>${fmtD(b.last_decision)}</b></div>
        ${n ? `<div><span>Next decision</span><b>${fmtD(n.date)}, ${n.approx ? 'around ' : ''}${esc(lc(n.clock))} WAT</b></div>${n.forecast ? `<div><span>Expected</span><b>${esc(n.forecast)}</b></div>` : ''}` : ''}
        <p>A hike usually lifts the ${esc(b.ccy)}. A cut usually weakens it.</p>
      </div></details>`; }).join('')}</div>
    <p class="fine">Sorted by next decision. Updates by itself after each decision. Updated ${esc(d.updated.replace(' WAT', ''))}.</p>`;
}

/* ================= MARKET ================= */
function scenario(e) {
  const when = `${e.day} ${e.clock && /\d/.test(e.clock) ? lc(e.clock) : (e.clock || '').replace('after the close', 'after close').replace('before the open', 'before open')}`;
  const o = e.outcome;
  return `<div class="sc">
    <div class="sc-h"><span class="when num">${esc(when)}${e.related ? '' : ''}</span><span class="what">${esc(e.event)}
      ${e.forecast ? `<span class="fc num">Forecast ${esc(e.forecast)}${e.previous ? `, previous ${esc(e.previous)}` : ''}</span>` : ''}</span></div>
    ${o ? `<div class="res">Out: <b>${esc(o.actual)}</b>, ${esc(o.result)}. For this market that reads <b class="${effDir(o.effect)}">${esc(o.effect.toLowerCase())}</b>.</div>` : `
    <div class="ift">
      <button data-if><span class="c">If ${esc(e.hot.label)}</span><span class="e ${effDir(e.hot.effect)}">${esc(e.hot.effect)}</span><span class="w">${linkTerms(e.hot.why)}</span></button>
      <button data-if><span class="c">If ${esc(e.soft.label)}</span><span class="e ${effDir(e.soft.effect)}">${esc(e.soft.effect)}</span><span class="w">${linkTerms(e.soft.why)}</span></button>
    </div>`}
  </div>`;
}
async function market(id) {
  const w = await load();
  const m = w.markets.find(x => x.id === id);
  if (!m) return home();
  view.innerHTML = `
    <a class="back" href="#/">${I.back}This week</a>
    <div class="mtop"><div><h1>${esc(m.name)}</h1><div class="full">${esc(m.full)}</div></div>
      <div class="mnum num">${m.week_so_far == null ? `<b class="${dir(m.last_week)}">${pct(m.last_week)}</b><span>last week</span>` : `<b class="${dir(m.week_so_far)}">${pct(m.week_so_far)}</b><span>this week</span><br><span>${pct(m.last_week)} last week</span>`}</div></div>
    <p class="story">${linkTerms(m.story)}</p>
    <h2 class="sec">Coming up <small>Tap a line for the reason</small></h2>
    <div class="group">${m.events.length ? m.events.map(scenario).join('') : '<div class="empty"><span>No scheduled releases for this market this week.</span></div>'}</div>
    ${m.drivers.length ? `<h2 class="sec">Pressure from last week</h2><div class="group">${m.drivers.map(d => `
      <div class="drv"><span class="ar ${d.sign > 0 ? 'up' : 'dn'}">${d.sign > 0 ? '↑' : '↓'}</span><div><div class="tt">${esc(d.title)}</div><div class="w">${linkTerms(d.why)}</div></div></div>`).join('')}</div>` : ''}
    ${m.notes.length ? `<h2 class="sec">Day by day</h2><details class="group fold"><summary>How ${esc(m.name)} moved each day ${I.dot}</summary>
      ${m.notes.map(n => `<div class="dd num"><b>${esc(n.day)}</b><span>${linkTerms(n.text.replace(' · ', '. '))}</span></div>`).join('')}</details>` : ''}
    <div id="msent"></div>
    <div class="actions"><a class="btn primary" href="#/share/${m.id}">${I.share}Share</a></div>
    <p class="fine">Education, not financial advice. These are typical reactions, not predictions.</p>`;
  view.querySelectorAll('[data-if]').forEach(b => b.onclick = () => b.classList.toggle('open'));
  loadSent().then(sd => { const x = sd.items[m.id], el = $('#msent'); if (x && el) el.innerHTML = `<h2 class="sec">What traders hold <a class="linkbtn" href="#/sentiment">All markets</a></h2><div class="group sbg">${sentBar(m.name, x)}</div><p class="fine">Source: ${esc(x.src)}. Information, not a signal.</p>`; });
}

/* ================= NEWS ================= */
let newsTimer = null, newsSeen = new Set(), newsFilter = sessionStorage.getItem('nf') || 'All', NEWS = null, newsOpen = null;
const NF = { 'All': null, 'Central banks': ['Central banks'], 'Data': ['Inflation', 'Jobs', 'Growth'], 'Forex': ['Forex', 'Bonds'], 'Gold & oil': ['Gold & Oil'], 'Stocks': ['Stocks'], 'Crypto': ['Crypto'], 'World': ['Geopolitics', 'Markets'] };
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
async function fetchNews() {
  for (const u of ['/api/news', '/data/news.json']) {
    try { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) { const d = await r.json(); if (d.items) return d; } } catch (e) {}
  }
  return { items: [] };
}
function newsRows() {
  const f = NF[newsFilter];
  const items = NEWS.items.filter(i => !f || f.includes(i.topic));
  if (!items.length) return '<div class="empty"><b>Nothing here yet</b><span>Try another section.</span></div>';
  return items.map(i => `<article class="story-row ${newsOpen === i.id ? 'open' : ''}" data-id="${i.id}" tabindex="0">
    <div class="by">${Date.now() - i.t < 45 * 60000 ? '<span class="fresh" title="Last 45 minutes"></span>' : ''}<b>${esc(i.src)}</b>${i.kind === 'official' ? '<span class="off">Official</span>' : ''}<span>${ago(i.t)}</span></div>
    <h3>${esc(i.title)}</h3>${i.sum ? `<p>${esc(i.sum)}</p>` : ''}
    <div class="more">
      <div class="why">${linkTerms(i.why)}</div>
      ${i.markets.length ? `<div class="mk">${i.markets.map(m => `<span>${esc(m)}</span>`).join('')}</div>` : ''}
      <a class="go" href="${esc(i.link)}" target="_blank" rel="noopener">Read on ${esc(i.src)} ${I.out}</a>
      ${i.also ? `<div class="also">Also in ${i.also.slice(0, 3).map(a => `<a href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.src)}</a>`).join(', ')}</div>` : ''}
    </div></article>`).join('');
}
async function news() {
  view.innerHTML = '<div class="head"><h1>News</h1></div><div class="skel"></div>';
  NEWS = await fetchNews();
  NEWS.items.forEach(i => newsSeen.add(i.id));
  const draw = () => {
    view.innerHTML = `<div class="head"><h1>News</h1><p>Headlines that move markets, as they land. Tap one for why it matters.</p></div>
      <div class="chips">${Object.keys(NF).map(c => `<button data-nf="${c}" class="${c === newsFilter ? 'on' : ''}">${c}</button>`).join('')}</div>
      <button class="newbar" id="newBar" hidden></button>
      <div class="group" id="nlist">${newsRows()}</div>
      <p class="fine">Headlines and summaries belong to each publisher. Full stories open on their sites.</p>`;
    view.querySelectorAll('[data-nf]').forEach(b => b.onclick = () => { newsFilter = b.dataset.nf; sessionStorage.setItem('nf', newsFilter); draw(); });
    $('#nlist').onclick = e => {
      if (e.target.closest('a') || e.target.closest('.term')) return;
      const a = e.target.closest('.story-row'); if (!a) return;
      newsOpen = newsOpen === a.dataset.id ? null : a.dataset.id;
      view.querySelectorAll('.story-row').forEach(x => x.classList.toggle('open', x.dataset.id === newsOpen));
    };
  };
  draw();
  newsTimer = setInterval(async () => {
    const d = await fetchNews();
    const fresh = d.items.filter(i => !newsSeen.has(i.id));
    const bar = $('#newBar'); if (!fresh.length || !bar) return;
    bar.hidden = false; bar.textContent = `Show ${fresh.length} new headline${fresh.length > 1 ? 's' : ''}`;
    bar.onclick = () => { NEWS = d; d.items.forEach(i => newsSeen.add(i.id)); draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  }, 60000);
}

/* ================= LEARN ================= */
const prog = () => { try { return JSON.parse(localStorage.getItem('learn') || '{}'); } catch (e) { return {}; } };
const saveProg = p => { try { localStorage.setItem('learn', JSON.stringify(p)); } catch (e) {} };
function learn() {
  const p = prog(), done = COURSE.filter(l => p[l.id]).length, total = COURSE.length;
  const next = COURSE.find(l => !p[l.id]);
  const mins = COURSE.reduce((a, l) => a + l.mins, 0);
  view.innerHTML = `
    <div class="head"><h1>Learn to read the news</h1><p>Ten short lessons, about ${mins} minutes. By the end, a calendar full of releases won’t worry you.</p></div>
    <div class="prog" role="progressbar" aria-valuenow="${done}" aria-valuemax="${total}"><i style="width:${done / total * 100}%"></i></div>
    <p class="fine" style="margin-top:0">${done} of ${total} lessons done</p>
    <a class="resume" href="#/lesson/${next ? next.id : 'final'}"><div class="main">
      <div class="s">${done === 0 ? 'Start here' : next ? 'Up next' : 'Last step'}</div><div class="t">${next ? esc(next.title) : 'Final check'}</div></div>
      <span class="go">${done === 0 ? 'Start' : next ? 'Continue' : 'Take it'}</span></a>
    <h2 class="sec">Lessons</h2>
    <div class="group">${COURSE.map((l, i) => `
      <a class="row" href="#/lesson/${l.id}"><span class="ln ${p[l.id] ? 'done' : ''}">${p[l.id] ? I.tick : i + 1}</span>
        <div class="main"><div class="t">${esc(l.title)}</div><div class="s">${l.mins} min</div></div>${I.chev}</a>`).join('')}
      <a class="row" href="#/lesson/final"><span class="ln ${p.final ? 'done' : ''}">${p.final ? I.tick : ''}</span>
        <div class="main"><div class="t">Final check</div><div class="s">10 questions across the course</div></div>${I.chev}</a></div>
    <h2 class="sec">Practice</h2>
    <div class="group">
      <a class="row" href="#/lesson/sim"><span class="tool-ic">${I.sim}</span><div class="main"><div class="t">What happens if…</div><div class="s">Pick a release and a result, see each market react</div></div>${I.chev}</a>
      <a class="row" href="#/lesson/decoder"><span class="tool-ic">${I.dec}</span><div class="main"><div class="t">Decode a release</div><div class="s">Learn each part of a calendar line</div></div>${I.chev}</a></div>
    <h2 class="sec">Look things up</h2>
    <div class="group">
      <a class="row" href="#/chains"><span class="tool-ic">${I.chain}</span><div class="main"><div class="t">Cause and effect</div><div class="s">${LESSONS.length} chain reactions, from headline to price</div></div>${I.chev}</a>
      <a class="row" href="#/glossary"><span class="tool-ic">${I.book}</span><div class="main"><div class="t">Glossary</div><div class="s">${GLOSSARY.length} words in plain English</div></div>${I.chev}</a></div>`;
}

function chains() {
  view.innerHTML = `<a class="back" href="#/learn">${I.back}Learn</a>
    <div class="head"><h1>Cause and effect</h1><p>News doesn’t move a market directly. It sets off a chain. Learn a chain once and you can work out any headline like it on your own.</p></div>
    <div class="group">${LESSONS.map((l, n) => `<details class="ch-i" ${n === 0 ? 'open' : ''}>
      <summary><span class="main"><span class="ch-if">${esc(l.if)}</span></span><span class="res-pill ${l.dir > 0 ? 'up' : 'dn'}">${esc(l.then)} ${l.dir > 0 ? '▲' : '▼'}</span>${I.dot}</summary>
      <ol class="ch-steps">
        <li class="start">${esc(l.if)}</li>
        ${l.steps.map(st => `<li>${linkTerms(st)}</li>`).join('')}
        <li class="end ${l.dir > 0 ? 'up' : 'dn'}">${esc(l.then)} usually ${l.dir > 0 ? 'rises' : 'falls'}</li>
      </ol></details>`).join('')}</div>
    <p class="fine">These are the usual reactions. When price does the opposite, something bigger is in charge. The Recap shows you when that happens.</p>`;
}

let glGroup = 'All';
function glossary() {
  const groups = ['All', ...new Set(GLOSSARY.map(g => g.g))];
  view.innerHTML = `<a class="back" href="#/learn">${I.back}Learn</a>
    <div class="head"><h1>Glossary</h1><p>Every word you’ll see on Bias Desk, in plain English. Tap a word for an example and what it moves.</p></div>
    <input class="search" id="q" placeholder="Search, for example CPI or hawkish" autocomplete="off" aria-label="Search the glossary">
    <div class="chips" id="gg">${groups.map(g => `<button data-g="${esc(g)}" class="${g === glGroup ? 'on' : ''}">${esc(g)}</button>`).join('')}</div>
    <div id="gl"></div>`;
  const render = () => {
    const q = $('#q').value.trim().toLowerCase();
    const list = GLOSSARY.filter(g => (q ? (g.k + ' ' + g.t).toLowerCase().includes(q) : glGroup === 'All' || g.g === glGroup));
    const by = {}; list.forEach(g => (by[g.g] ||= []).push(g));
    $('#gl').innerHTML = list.length ? Object.entries(by).map(([grp, items]) => `
      ${glGroup === 'All' || q ? `<h2 class="sec">${esc(grp)}</h2>` : '<div style="height:4px"></div>'}
      <div class="group">${items.map(g => `<details class="gw"><summary><span class="main"><b>${esc(g.k)}</b><span>${esc(g.t)}</span></span>${I.dot}</summary>
        <div class="gw-b">${g.ex ? `<p>${esc(g.ex)}</p>` : ''}${g.mv ? `<div class="gw-mv"><span>Moves</span>${g.mv.map(m => `<em>${esc(m)}</em>`).join('')}</div>` : ''}</div></details>`).join('')}</div>`).join('')
      : `<div class="group empty"><b>No word matches “${esc(q)}”</b><span>Try a shorter search.</span></div>`;
  };
  $('#q').oninput = render;
  $('#gg').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; glGroup = b.dataset.g; $('#q').value = ''; view.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); render(); };
  render();
}
function vizHTML(v) {
  if (!v) return '';
  if (v.chain) return `<div class="vchain">${v.chain.map(c => `<div>${esc(c)}</div>`).join('<i>↓</i>')}</div>`;
  if (v.vs) return `<div class="vvs">${v.vs.map(([l, x]) => `<div><span>${esc(l)}</span><b class="num">${esc(x)}</b></div>`).join('')}</div>${v.note ? `<div class="vnote">${esc(v.note)}</div>` : ''}`;
  if (v.scale) return `<div class="vscale"><div class="bar"></div><div class="ends"><span>${esc(v.scale[0])}</span><span>${esc(v.scale[1])}</span></div></div>`;
  if (v.chips) return `<div class="vtags">${v.chips.map(c => `<span>${esc(c)}</span>`).join('')}</div>`;
  if (v.rows) return `<div class="vrows">${v.rows.map(([a, b]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>`;
  return '';
}
function bindSim(root) {
  const sel = root.querySelector('#simEv'); if (!sel) return;
  let o = 'hot';
  const draw = () => {
    const e = SIM.events[sel.value];
    const [b1, b2] = root.querySelectorAll('#simOut button');
    b1.textContent = e.hot; b2.textContent = e.soft;
    b1.classList.toggle('on', o === 'hot'); b2.classList.toggle('on', o === 'soft');
    const s = o === 'hot' ? 1 : -1;
    root.querySelector('#simRes').innerHTML = `<div class="simg">${SIM.markets.map((m, i) => { const v = e.fx[i] * s;
      return `<div class="${v > .2 ? 'up' : v < -.2 ? 'dn' : ''}"><span>${esc(m)}</span><b class="${v > .2 ? 'up' : v < -.2 ? 'dn' : 'flat'}">${v >= 1 ? 'Up' : v > .2 ? 'Up a bit' : v <= -1 ? 'Down' : v < -.2 ? 'Down a bit' : 'Flat'}</b></div>`; }).join('')}</div>
      <p class="fine">${esc(e.why)} This is the usual reaction, not a promise.</p>`;
  };
  sel.onchange = draw;
  root.querySelectorAll('#simOut button').forEach(b => b.onclick = () => { o = b.dataset.o; draw(); });
  draw();
}
const DECODE = [
  ['Thu 2:30 pm', 'The time in WAT. Most US data lands here, an hour earlier in US summer.'],
  ['USD', 'The currency it belongs to. US news moves the dollar first, then gold, US indices and crypto.'],
  ['High', 'High impact. Expect a fast move when it comes out.'],
  ['Core CPI m/m', 'Prices without food and energy, this month against last. The one the Fed watches most.'],
  ['Actual 0.4%', 'The real number. Compare it with the forecast, not with the previous.'],
  ['Forecast 0.2%', 'What economists expected. The market has already priced this in.'],
  ['Previous 0.3%', 'Last month’s number. Context only.'],
];
function bindDecoder(root) {
  const seen = new Set();
  root.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
    root.querySelectorAll('[data-d]').forEach(x => x.classList.remove('on')); b.classList.add('on', 'seen');
    seen.add(b.dataset.d); root.querySelector('#dexp').textContent = DECODE[b.dataset.d][1];
    if (seen.size >= 5) root.querySelector('#dverd').hidden = false;
  });
}
function lesson(id) {
  let cards, title, isFinal = false;
  if (id === 'sim') { cards = [{ t: 'sim' }]; title = 'Practice'; }
  else if (id === 'decoder') { cards = [{ t: 'decoder' }]; title = 'Practice'; }
  else if (id === 'final') {
    isFinal = true; title = 'Final check';
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    cards = COURSE.flatMap(l => l.cards.filter(c => c.t === 'check')).map(c => [rnd(), c]).sort((a, b) => a[0] - b[0]).slice(0, 10).map(x => x[1]);
  } else {
    const L = COURSE.find(l => l.id === id); if (!L) return learn();
    cards = L.cards; title = `Lesson ${COURSE.indexOf(L) + 1}: ${L.title}`;
  }
  let i = 0, right = 0;
  const draw = () => {
    const c = cards[i], last = i === cards.length - 1;
    let answered = c.t !== 'check', body = '';
    if (c.t === 'idea') body = `<h2>${esc(c.h)}</h2>${c.p ? `<p class="cp">${linkTerms(c.p)}</p>` : ''}${vizHTML(c.viz)}`;
    if (c.t === 'check') body = `<div class="kick">Check yourself</div><h2>${esc(c.q)}</h2><div class="opts">${c.o.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div><div class="fb" id="fb" aria-live="polite"></div>`;
    if (c.t === 'sim') body = `<h2>What happens if…</h2><p class="cp">Pick a release and how it comes out.</p>
      <select class="pick" id="simEv" aria-label="Release">${Object.keys(SIM.events).map(e => `<option>${esc(e)}</option>`).join('')}</select>
      <div class="seg" id="simOut"><button data-o="hot" class="on"></button><button data-o="soft"></button></div><div id="simRes"></div>`;
    if (c.t === 'decoder') body = `<h2>Decode a release</h2><p class="cp">One line from an economic calendar. Tap each part.</p>
      <div class="calrow">${DECODE.map(([k], n) => `<button data-d="${n}">${esc(k)}</button>`).join('')}</div>
      <div class="dexp" id="dexp" aria-live="polite">Start with the time on the left.</div>
      <div class="dverd" id="dverd" hidden>0.4% against a 0.2% forecast is <b>hotter than expected</b>. Usually the dollar rises, and gold and US100 fall.</div>`;
    view.innerHTML = `<div class="player">
      <div class="ptop"><a class="x" href="#/learn" aria-label="Close lesson">${I.x}</a><div class="pbar">${cards.length > 1 ? cards.map((_, k) => `<span class="${k < i ? 'd' : k === i ? 'c' : ''}"></span>`).join('') : ''}</div></div>
      <div class="pname">${esc(title)}</div>
      <div class="pcard">${body}</div>
      <div class="pnav">${i > 0 ? '<button class="btn plain" id="prev" style="flex:.45">Back</button>' : ''}
        <button class="btn primary" id="next" ${answered ? '' : 'disabled'}>${last ? (isFinal ? 'See my score' : c.t === 'sim' || c.t === 'decoder' ? 'Done' : 'Finish lesson') : 'Continue'}</button></div></div>`;
    const card = view.querySelector('.pcard'); bindSim(card); bindDecoder(card);
    view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
      if (answered) return; answered = true;
      const k = +b.dataset.k, ok = k === c.a; if (ok) right++;
      view.querySelectorAll('.opt').forEach(x => { const kk = +x.dataset.k; x.classList.add(kk === c.a ? 'good' : kk === k ? 'bad' : 'dim'); });
      $('#fb').innerHTML = `<b class="${ok ? 'up' : 'dn'}">${ok ? 'Right.' : 'Not quite.'}</b> ${esc(c.why)}`;
      $('#next').disabled = false;
    });
    $('#next').onclick = () => { if (!last) { i++; draw(); window.scrollTo(0, 0); } else finish(); };
    const pv = $('#prev'); if (pv) pv.onclick = () => { i--; draw(); };
  };
  const finish = () => {
    if (id === 'sim' || id === 'decoder') { location.hash = '#/learn'; return; }
    const p = prog(); p[id] = 1; saveProg(p);
    const checks = cards.filter(c => c.t === 'check').length;
    const nextL = COURSE.find(l => !p[l.id]);
    const pass = right >= 8;
    view.innerHTML = `<div class="player"><div class="ptop"><a class="x" href="#/learn" aria-label="Close">${I.x}</a></div>
      <div class="pcard finish">
        ${isFinal ? `<div class="score num">${right}/${checks}</div>` : `<div class="ok">${I.tick}</div>`}
        <h2 style="margin-top:12px">${isFinal ? (pass ? 'You can read the news on your own' : 'Nearly there') : 'Lesson done'}</h2>
        <p class="cp" style="margin:0">${isFinal ? (pass ? 'Any release on the calendar, you know what it means and what it can move.' : 'Go back over the lessons you missed, then try again.') : checks ? `${right} of ${checks} right.` : ''}</p>
      </div>
      <div class="pnav">${isFinal && pass ? `<button class="btn plain" id="shareBadge">${I.share}Share</button>` : ''}
        ${nextL && !isFinal ? `<a class="btn primary" href="#/lesson/${nextL.id}">Next lesson</a>` : !nextL && !isFinal ? '<a class="btn primary" href="#/lesson/final">Take the final check</a>' : '<a class="btn primary" href="#/learn">Back to Learn</a>'}</div></div>`;
    const sb = $('#shareBadge'); if (sb) sb.onclick = () => {
      const t = `I scored ${right}/${checks} on the free Bias Desk course on reading market news.`, url = `${location.origin}${location.pathname}?src=course#/learn`;
      if (navigator.share) navigator.share({ text: t, url }).catch(() => {}); else { navigator.clipboard?.writeText(t + ' ' + url); toast('Copied'); }
    };
  };
  draw();
}

/* ================= RECAP ================= */
const ptd = v => v > 0 ? '<span class="pt up">▲ Up</span>' : '<span class="pt dn">▼ Down</span>';
const verdict = m => m === true ? `<span class="mark-ok" title="Followed the news">${I.tick}</span>` : m === false ? `<span class="mark-no" title="Went the other way">${I.x}</span>` : '<span class="mark-na">–</span>';
function rcTable(rows) {
  return `<div class="rt"><div class="rt-h"><span>Market</span><span>News pointed</span><span>Price that day</span><span></span></div>
    ${rows.map(r => `<a class="rt-r" href="#/m/${r.id}"><span class="n">${esc(r.name)}</span>${ptd(r.pointed)}<span class="${r.did == null ? 'flat' : dir(r.did)}">${r.did == null ? 'Not yet' : pct(r.did)}</span>${verdict(r.match)}</a>`).join('')}</div>`;
}
const EXAMPLE = { event: 'US CPI', line: 'Came in at 0.4%, forecast 0.2%. Hotter than expected.', rows: [
  { id: 'XAUUSD', name: 'Gold', pointed: -1, did: -1.2, match: true },
  { id: 'US100', name: 'US100', pointed: -1, did: -0.8, match: true },
  { id: 'EURUSD', name: 'EUR/USD', pointed: -1, did: 0.3, match: false }] };
async function recap(monday) {
  let r = null;
  if (monday) { try { r = await fetch(`/data/archive/recap-${monday}.json`).then(x => x.json()); } catch (e) {} }
  else r = await loadRecap();
  let past = []; try { past = (await fetch('/data/archive/index.json', { cache: 'no-cache' }).then(x => x.json())).filter(d => d !== (r && r.monday)); } catch (e) {}
  const events = (r && r.events) || [];
  const total = (r?.followed || 0) + (r?.against || 0);
  const how = `<div class="group how">
      <div class="how-h">How to read it</div>
      <div class="ex-ev"><b>${EXAMPLE.event}</b><span>${EXAMPLE.line}</span></div>
      ${rcTable(EXAMPLE.rows).replace(/href="[^"]*"/g, 'tabindex="-1"').replace(/<a /g, '<div ').replace(/<\/a>/g, '</div>')}
      <p class="how-p"><b>News pointed</b> is how that market usually reacts to the result. <b>Price that day</b> is what it actually did. A tick means they agreed. A cross means something bigger was moving price, which is worth knowing too.</p>
    </div>`;
  view.innerHTML = `
    ${monday ? `<a class="back" href="#/recap">${I.back}This week</a>` : ''}
    <div class="head"><h1>Did the news call it?</h1><p>After every big release we check one thing: did price move the way the news pointed? Over time it shows you which news really moves your market.</p>
      <p class="meta">${esc(r ? r.week : '')}</p></div>
    ${events.length ? `
      <div class="tally"><div class="tally-t"><b>${r.followed}</b> of ${total} moves followed the news</div>
        <div class="tally-bar"><i style="width:${total ? r.followed / total * 100 : 0}%"></i></div>
        <div class="tally-k"><span class="up">Followed ${r.followed}</span><span class="dn">Went the other way ${r.against}</span></div></div>
      ${events.map(e => `<section class="group rc-ev">
        <div class="rc-top"><span class="when">${esc(e.day)} ${esc(lc(e.clock))}</span><h3>${esc((e.country && e.country !== 'USD' ? (CC[e.country] || e.country) + ': ' : '') + e.event)}</h3>
          <p>Came in at <b>${esc(e.actual)}</b>${e.forecast ? `, forecast ${esc(e.forecast)}` : ''}. ${esc(e.result.replace(/^came in /, '').replace(/^./, c => c.toUpperCase()))}.</p></div>
        ${rcTable(e.markets)}</section>`).join('')}
      <details class="group fold" style="margin-top:12px"><summary>How to read this ${I.dot}</summary><div style="padding:0 0 4px">${how.replace('<div class="group how">', '<div class="how">').replace('<div class="how-h">How to read it</div>', '')}</div></details>`
    : `${how}
      <h2 class="sec">First results this week</h2>
      <div class="group">${(r?.upcoming || []).map(u => `<div class="row"><div class="main"><div class="t">${esc((CC[u.country] || u.country) + ': ' + u.title)}</div><div class="s">${esc(u.day)} ${esc(lc(u.clock))}</div></div></div>`).join('') || '<div class="empty"><span>Results appear here as the week’s releases come out.</span></div>'}</div>
      <p class="fine">This page fills in by itself a few minutes after each result. The full week is final on Friday night.</p>`}
    ${past.length ? `<h2 class="sec">Earlier weeks</h2><div class="group">${past.slice(0, 8).map(d => `<a class="row" href="#/recap/${d}"><div class="main"><div class="t">Week of ${new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}</div></div>${I.chev}</a>`).join('')}</div>` : ''}`;
}

/* ================= SUBSCRIBE ================= */
function bindSignup() {
  view.querySelectorAll('.opts2 button').forEach(b => b.onclick = () => b.classList.toggle('on'));
  view.querySelectorAll('form.su').forEach(f => f.onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    d.consent = !!(f.consent && f.consent.checked);
    d.markets = [...f.querySelectorAll('.opts2 .on')].map(b => b.textContent);
    d.src = sessionStorage.getItem('src') || ''; d.ref = document.referrer || '';
    const btn = f.querySelector('[type=submit]'); const label = btn.textContent; btn.disabled = true; btn.textContent = 'Subscribing…';
    let ok = false;
    try { ok = (await fetch('/api/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })).ok; } catch (err) {}
    if (ok) { localStorage.setItem('joined', 1); $('#joinTop').hidden = true; f.outerHTML = `<div class="group empty"><b>You’re subscribed</b><span>The first email arrives on Sunday evening.</span></div>`; }
    else { btn.disabled = false; btn.textContent = label; toast('Subscribing didn’t go through. Check your connection and try again.'); }
  });
}
function join() {
  const joined = localStorage.getItem('joined');
  view.innerHTML = `
    <div class="head"><h1>The week ahead, every Sunday</h1></div>
    <p class="join-lede">One short email on Sunday evening: what’s on the calendar, what could move your markets, and why. Free.</p>
    ${joined ? '<div class="group empty"><b>You’re subscribed</b><span>See you on Sunday.</span></div>' : `
    <form class="group su">
      <input class="field" name="name" placeholder="First name" autocomplete="given-name" aria-label="First name">
      <input class="field" name="email" type="email" placeholder="Email" required autocomplete="email" aria-label="Email">
      <div class="opts2" aria-label="What you trade">${['Forex', 'Gold', 'Indices', 'Crypto', 'Stocks', 'Synthetics'].map(c => `<button type="button">${c}</button>`).join('')}</div>
      <label class="consent"><input type="checkbox" name="consent"><span>Also send me occasional news about Trade Mom and other tools from Algones Global.</span></label>
      <div style="padding:6px 12px 12px"><button class="btn primary" type="submit" style="width:100%">Subscribe</button></div>
    </form>`}
    <h2 class="sec">In every email</h2>
    <ul class="group list-plain">
      <li>${I.tick}The week’s big releases, with times in WAT</li>
      <li>${I.tick}What could move each market, if the news is hot or soft</li>
      <li>${I.tick}Last week’s recap: what the news said and what price did</li></ul>
    <p class="fine">Unsubscribe from any email in one tap. We never share your address.</p>`;
  bindSignup();
}

/* ================= SHARE CARD ================= */
async function share(id) {
  const w = await load();
  const m = w.markets.find(x => x.id === id); if (!m) return home();
  await document.fonts.ready;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  const F = (s, wt = 700, fam = 'Plus Jakarta Sans') => `${wt} ${s}px "${fam}", system-ui, sans-serif`;
  const wrap = (t, X, Y, maxW, lh) => { let line = ''; for (const wd of t.split(' ')) { const test = line + wd + ' '; if (x.measureText(test).width > maxW && line) { x.fillText(line, X, Y); line = wd + ' '; Y += lh; } else line = test; } x.fillText(line, X, Y); return Y + lh; };
  x.fillStyle = '#0B0B0A'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#a45cff'; x.fillRect(0, 0, 1080, 10);
  x.fillStyle = 'rgba(255,255,255,.6)'; x.font = F(34, 600); x.fillText(w.week, 80, 130);
  x.fillStyle = '#fff'; x.font = F(132, 800); x.fillText(m.name, 74, 280);
  x.font = F(42, 600); { const v = m.week_so_far ?? m.last_week; x.fillStyle = v >= 0 ? '#6FD3A5' : '#F0897F'; x.fillText(pct(v) + (m.week_so_far == null ? ' last week' : ' this week'), 80, 350); }
  const e = [...m.events].sort((a, b) => b.strength - a.strength)[0];
  let y = 470;
  if (e) {
    x.fillStyle = '#fff'; x.font = F(48, 700); y = wrap(`${e.event}, ${e.day}`, 80, y, 920, 60) + 20;
    for (const [lab, br] of [['If ' + e.hot.label, e.hot], ['If ' + e.soft.label, e.soft]]) {
      x.fillStyle = 'rgba(255,255,255,.08)'; x.beginPath(); x.roundRect(80, y, 920, 210, 28); x.fill();
      x.fillStyle = 'rgba(255,255,255,.7)'; x.font = F(34, 500); x.fillText(lab.slice(0, 48), 116, y + 62);
      x.fillStyle = /bull/i.test(br.effect) ? '#6FD3A5' : /bear/i.test(br.effect) ? '#F0897F' : '#fff'; x.font = F(62, 800); x.fillText(br.effect, 116, y + 140);
      y += 236;
    }
  } else { x.fillStyle = '#fff'; x.font = F(46, 500, 'Inter'); wrap(m.oneliner, 80, y, 920, 62); }
  x.fillStyle = '#a45cff'; x.font = F(40, 800); x.fillText('Bias Desk · tradewithdera.com', 80, 1270);
  x.textAlign = 'right'; x.fillStyle = 'rgba(255,255,255,.6)'; x.font = F(32, 500); x.fillText(location.host || 'biasdesk', 1000, 1270);
  const url = c.toDataURL('image/png');
  const link = `${location.origin}${location.pathname}?src=share#/m/${m.id}`;
  view.innerHTML = `<a class="back" href="#/m/${m.id}">${I.back}${esc(m.name)}</a><div class="head" style="padding-top:10px"><h1>Share ${esc(m.name)}</h1></div>
    <img class="shareimg" src="${url}" alt="Share image for ${esc(m.name)}">
    <div class="actions" style="margin-top:0"><button class="btn primary" id="doShare">${I.share}Share image</button><a class="btn plain" download="${m.id}-bias-desk.png" href="${url}">Save</a></div>
    <button class="btn plain" id="copyLink" style="width:100%;margin-top:10px">Copy link</button>`;
  $('#copyLink').onclick = () => { navigator.clipboard?.writeText(link); toast('Link copied'); };
  $('#doShare').onclick = async () => {
    try {
      const file = new File([await (await fetch(url)).blob()], `${m.id}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file], text: `${m.name} this week`, url: link });
      else if (navigator.share) await navigator.share({ title: `${m.name} this week`, url: link });
      else { navigator.clipboard?.writeText(link); toast('Link copied'); }
    } catch (err) {}
  };
}

/* ================= PRIVATE STATS (#/admin) ================= */
async function admin() {
  const key = localStorage.getItem('adminKey') || '';
  view.innerHTML = `<div class="head"><h1>Traffic</h1></div>
    <form class="group" id="af"><input class="field" id="ak" type="password" placeholder="Admin key" value="${esc(key)}" aria-label="Admin key"><div style="padding:12px"><button class="btn primary" style="width:100%">Show stats</button></div></form><div id="st"></div>`;
  const go = async () => {
    const k = $('#ak').value.trim(); localStorage.setItem('adminKey', k);
    const res = await fetch('/api/admin/stats', { headers: { Authorization: 'Bearer ' + k } }).catch(() => null);
    if (!res || !res.ok) { $('#st').innerHTML = '<p class="fine">That key didn’t work, or the site’s backend isn’t set up yet.</p>'; return; }
    const s = await res.json();
    const tbl = (t, rows, h) => `<h2 class="sec">${t}</h2><div class="group"><table class="t num"><tr><th>${h}</th><th>Count</th></tr>${rows.map(r => `<tr><td>${esc(r.k || 'Direct')}</td><td>${r.n}</td></tr>`).join('')}</table></div>`;
    $('#st').innerHTML = `<div class="score2" style="margin-top:14px"><div><b class="num">${s.visits7}</b><span>Visits, last 7 days</span></div><div><b class="num">${s.signups}</b><span>Subscribers, ${s.consent} opted in to offers</span></div><div><b class="num">${s.alerts ?? 0}</b><span>Alert devices</span></div></div>
      ${tbl('Visits by source, last 30 days', s.bySource, 'Source')}${tbl('Subscribers by source', s.signupsBySource, 'Source')}${tbl('Sites sending visitors', s.byRef, 'Site')}
      <a class="btn plain" style="margin-top:16px" href="/api/admin/export?key=${encodeURIComponent(k)}">Download subscribers (CSV)</a>`;
  };
  $('#af').onsubmit = e => { e.preventDefault(); go(); }; if (key) go();
}


/* ================= ALERTS (web push) ================= */
const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const pushOK = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function currentSub() { try { const r = await navigator.serviceWorker.getRegistration('/'); return r ? await r.pushManager.getSubscription() : null; } catch (e) { return null; } }
async function saveSub(sub) {
  const r = await fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sub, markets: getMy() }) });
  if (!r.ok) throw new Error('save');
}
async function syncAlerts() { if (localStorage.getItem('alerts') !== '1') return; const sub = await currentSub(); if (sub) saveSub(sub).catch(() => {}); }
async function turnOn() {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error(perm === 'denied' ? 'blocked' : 'dismissed');
  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const { key } = await fetch('/api/push/key').then(r => { if (!r.ok) throw new Error('setup'); return r.json(); });
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key) });
  await saveSub(sub);
  localStorage.setItem('alerts', '1');
}
async function turnOff() {
  const sub = await currentSub();
  if (sub) { fetch('/api/push/subscribe', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {}); await sub.unsubscribe(); }
  localStorage.removeItem('alerts');
}
function alertsSheet() {
  const body = $('#sheetBody'), on = localStorage.getItem('alerts') === '1', my = getMy();
  let inner;
  if (!pushOK && isIOS && !standalone) inner = `<p>On iPhone, alerts work once Bias Desk is on your home screen.</p>
    <ol class="steps"><li>Tap the Share button in Safari</li><li>Choose <b>Add to Home Screen</b></li><li>Open Bias Desk from your home screen and tap the bell again</li></ol>`;
  else if (!pushOK) inner = `<p>This browser can’t show alerts. Try Chrome, Edge, Firefox or Safari.</p>`;
  else inner = `<p>${on ? 'Alerts are on.' : 'Get a heads-up before each big release, and the result with what it means as soon as it’s out.'}</p>
    <div class="al-for"><span>Alerts for</span><b>${my.length ? my.map(myLabel).join(', ') : 'All markets'}</b><button class="linkbtn" data-edit>${my.length ? 'Change' : 'Pick markets'}</button></div>
    <div class="actions"><button class="btn ${on ? 'plain' : 'primary'}" data-toggle>${on ? 'Turn off alerts' : 'Turn on alerts'}</button></div>`;
  body.innerHTML = `<h3>Alerts</h3>${inner}`;
  const t = body.querySelector('[data-toggle]');
  if (t) t.onclick = async () => {
    t.disabled = true; t.textContent = on ? 'Turning off…' : 'Turning on…';
    try { on ? await turnOff() : await turnOn(); toast(on ? 'Alerts off' : 'Alerts on'); bellState(); alertsSheet(); }
    catch (e) {
      t.disabled = false; t.textContent = on ? 'Turn off alerts' : 'Turn on alerts';
      toast(e.message === 'blocked' ? 'Alerts are blocked. Allow notifications for this site in your browser settings.' : e.message === 'setup' ? 'Alerts aren’t switched on for this site yet.' : 'Alerts didn’t turn on. Try again.');
    }
  };
  const ed = body.querySelector('[data-edit]'); if (ed) ed.onclick = async () => { const w = await load(); pickMarkets(w, () => { alertsSheet(); sheet.classList.add('open'); if (location.hash.replace(/^#\/?/, '') === '') route(); }); };
  sheet.classList.add('open');
}
function bellState() { const b = $('#bell'); if (b) b.classList.toggle('on', localStorage.getItem('alerts') === '1'); }
$('#bell').onclick = alertsSheet; bellState();

/* ================= chrome ================= */
const sheet = $('#sheet');
sheet.addEventListener('click', e => { if (e.target.closest('[data-close-sheet]')) sheet.classList.remove('open'); });
const openTerm = el => {
  const g = GLOSSARY.find(x => x.k.toLowerCase() === el.dataset.term.toLowerCase()); if (!g) return;
  $('#sheetBody').innerHTML = `<h3>${esc(g.k)}</h3><p>${esc(g.t)}</p>${g.ex ? `<div class="ex">${esc(g.ex)}</div>` : ''}`;
  sheet.classList.add('open');
};
document.addEventListener('click', e => { const t = e.target.closest('[data-term]'); if (t) { e.stopPropagation(); openTerm(t); } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') sheet.classList.remove('open'); if (e.key === 'Enter' && e.target.dataset?.term) openTerm(e.target); });
let tt; function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

function route() {
  const [p, a] = location.hash.replace(/^#\/?/, '').split('/');
  const tab = { '': 'week', m: 'week', share: 'week', news: 'news', learn: 'learn', lesson: 'learn', chains: 'learn', glossary: 'learn', recap: 'recap', banks: 'week', c: 'week', sentiment: 'week' }[p] || '';
  document.querySelectorAll('.tabs a').forEach(x => { x.classList.toggle('on', x.dataset.tab === tab); x.toggleAttribute('aria-current', x.dataset.tab === tab); });
  clearInterval(newsTimer); document.body.classList.toggle('playing', p === 'lesson');
  sheet.classList.remove('open'); window.scrollTo(0, 0);
  ({ m: () => market(a), news, learn, chains, glossary, banks: banksView, c: () => currency(a), sentiment, lesson: () => lesson(a), recap: () => recap(a), join: home, share: () => share(a), admin }[p] || home)();
}
addEventListener('hashchange', route);
route();
})();
