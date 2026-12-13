"""Fills in actual results automatically, so no one has to type them in.
1) US data straight from FRED (official numbers, posted minutes after release).
2) Central-bank rate decisions read from the news headlines (site/data/news.json).
A number typed in on the admin endpoint always wins over both."""
import csv, io, re, json, os, datetime as dt, urllib.request

UA = {'User-Agent': 'Mozilla/5.0 (BiasDesk engine)'}
_cache = {}

def _fred(series):
    if series not in _cache:
        req = urllib.request.Request(f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}&cosd=2023-01-01', headers=UA)
        rows = []
        for r in csv.DictReader(io.StringIO(urllib.request.urlopen(req, timeout=40).read().decode())):
            k = [x for x in r if x not in ('observation_date', 'DATE')][0]
            try:
                rows.append((dt.date.fromisoformat(r.get('observation_date') or r.get('DATE')), float(r[k])))
            except ValueError:
                pass
        _cache[series] = rows
    return _cache[series]

def _prev_month(d):
    first = d.replace(day=1)
    return (first - dt.timedelta(days=1)).replace(day=1)

def _monthly(series, ev_date, how, dec=1):
    rows = _fred(series)
    if len(rows) < 13:
        return None
    last_d, last = rows[-1]
    if last_d != _prev_month(ev_date):          # FRED hasn't posted this release yet
        return None
    if how == 'mm':
        return f"{(last / rows[-2][1] - 1) * 100:.{dec}f}%"
    if how == 'yy':
        return f"{(last / rows[-13][1] - 1) * 100:.{dec}f}%"
    if how == 'diff_k':
        return f"{round(last - rows[-2][1])}K"
    if how == 'level':
        return f"{last:.{dec}f}%"

def _weekly_claims(ev_date):
    d, v = _fred('ICSA')[-1]
    return f"{round(v / 1000)}K" if 0 <= (ev_date - d).days <= 12 else None

def _fed_target(ev_date):
    rows = [r for r in _fred('DFEDTARU') if r[0] >= ev_date]
    return f"{rows[0][1]:.2f}%" if rows else None

def _gdp(ev_date):
    d, v = _fred('A191RL1Q225SBEA')[-1]
    q_end = dt.date(d.year, d.month, 1) + dt.timedelta(days=95)
    return f"{v:.1f}%" if q_end <= ev_date <= q_end + dt.timedelta(days=60) else None

US = [  # (title regex, function)
    (r'^core cpi m/m', lambda d: _monthly('CPILFESL', d, 'mm')),
    (r'^core cpi y/y', lambda d: _monthly('CPILFESL', d, 'yy')),
    (r'^cpi m/m', lambda d: _monthly('CPIAUCSL', d, 'mm')),
    (r'^cpi y/y', lambda d: _monthly('CPIAUCSL', d, 'yy')),
    (r'^core pce price index m/m', lambda d: _monthly('PCEPILFE', d, 'mm')),
    (r'^core ppi m/m', lambda d: _monthly('PPIFES', d, 'mm')),
    (r'^ppi m/m', lambda d: _monthly('PPIFIS', d, 'mm')),
    (r'^non-farm employment change', lambda d: _monthly('PAYEMS', d, 'diff_k')),
    (r'^unemployment rate', lambda d: _monthly('UNRATE', d, 'level')),
    (r'^average hourly earnings m/m', lambda d: _monthly('CES0500000003', d, 'mm')),
    (r'^core retail sales m/m', lambda d: _monthly('RSFSXMV', d, 'mm')),
    (r'^retail sales m/m', lambda d: _monthly('RSAFS', d, 'mm')),
    (r'^unemployment claims', _weekly_claims),
    (r'^federal funds rate', _fed_target),
    (r'^(advance|prelim|final) gdp q/q', _gdp),
]

BANK_WORDS = {
    'USD': r'\b(fed|fomc|federal reserve)\b', 'EUR': r'\b(ecb|european central bank)\b', 'GBP': r'\b(boe|bank of england)\b',
    'JPY': r'\b(boj|bank of japan)\b', 'AUD': r'\b(rba|reserve bank of australia)\b', 'CAD': r'\b(boc|bank of canada)\b',
    'CHF': r'\b(snb|swiss national bank)\b', 'NZD': r'\b(rbnz|reserve bank of new zealand)\b',
}
RATE_RE = re.compile(r'\b(holds?|keeps?|leaves?|maintains?|cuts?|lowers?|raises?|hikes?|increases?|reduces?|unchanged)\b[^.;:]{0,60}?(-?\d+(?:\.\d+)?)\s?%', re.I)

def _from_headlines(ev, news, ev_time):
    words = BANK_WORDS.get(ev['country'])
    if not words or not news:
        return None
    t0 = ev_time.timestamp() * 1000
    for it in sorted(news, key=lambda i: i['t']):
        if not (t0 - 10 * 60e3 <= it['t'] <= t0 + 8 * 3600e3):
            continue
        text = it['title'] + ' ' + it.get('sum', '')
        if not re.search(words, text, re.I):
            continue
        for part in (it['title'], it.get('sum', '')):
            if not RATE_RE.search(part):
                continue
            rng = re.search(r'(\d+(?:\.\d+)?)\s?%?\s?(?:-|–)\s?(\d+(?:\.\d+)?)\s?%', part)   # Fed style range: take the upper bound
            to = re.search(r'\bto\s(\d+(?:\.\d+)?)\s?%', part)
            v = float(rng.group(2)) if rng else float(to.group(1)) if to else float(RATE_RE.search(part).group(2))
            if 0 <= v <= 20:
                return f"{v:.2f}%"
    return None

def fill(events, overrides, news_path, now):
    news = []
    try:
        news = json.load(open(news_path)).get('items', [])
    except Exception:
        pass
    found = 0
    for e in events:
        if overrides.get(e['key']):
            e['actual'], e['actual_src'] = overrides[e['key']], 'manual'; continue
        if e.get('actual'):
            continue
        t = dt.datetime.fromisoformat(e['time'])
        if t > now:
            continue
        title = e['title'].lower()
        val, src = None, None
        if e['country'] == 'USD':
            for rx, fn in US:
                if re.search(rx, title):
                    try:
                        val, src = fn(t.date()), 'FRED'
                    except Exception as err:
                        print('  ! FRED actual failed:', e['title'], err)
                    break
        if not val and re.search(r'(funds rate|cash rate|policy rate|overnight rate|bank rate|refinancing rate|main refi|deposit|official cash rate|interest rate decision)', title):
            val, src = _from_headlines(e, news, t), 'headlines'
        if val:
            e['actual'], e['actual_src'] = val, src
            found += 1
    return found
