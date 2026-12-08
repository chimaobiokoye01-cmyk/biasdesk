#!/usr/bin/env python3
"""Bias Desk engine.
  python3 build.py           -> builds site/data/week.json (run Sunday evening and after each US close)
  python3 build.py --recap   -> also writes the Friday recap (run Friday after the US close)
Free sources only: Forex Factory weekly calendar feed, FRED, Nasdaq earnings calendar, Yahoo chart data.
Optional env: SITE_URL (to pull actual results entered on the admin page), GEMINI_API_KEY (to polish wording)."""
import json, os, sys, csv, io, datetime as dt, urllib.request, urllib.error, urllib.parse
from zoneinfo import ZoneInfo
sys.path.insert(0, os.path.dirname(__file__))
from config import MARKETS, CATEGORIES, INDEX_MOVERS, BANKS, COUNTRY, CURRENCIES
import rules, actuals, banks, seo, sentiment

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'site', 'data')
WAT = ZoneInfo('Africa/Lagos')
UA = {'User-Agent': 'Mozilla/5.0 (BiasDesk engine)'}
NOW = dt.datetime.now(WAT)

def get(url, timeout=40):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode('utf-8', 'replace')

def safe(fn, default):
    try:
        return fn()
    except Exception as e:  # never let one source kill the build
        print('  ! source failed:', fn.__name__ if hasattr(fn, '__name__') else fn, '-', e)
        return default

# ---------------------------------------------------------------- sources
def calendar():
    d = json.loads(get('https://nfs.faireconomy.media/ff_calendar_thisweek.json'))
    out = []
    for e in d:
        if e.get('impact') not in ('High', 'Medium'):
            continue
        t = dt.datetime.fromisoformat(e['date']).astimezone(WAT)
        out.append(dict(key=f"{e['country']}|{e['title']}|{t:%Y-%m-%d}", title=e['title'], country=e['country'],
                        impact=e['impact'], forecast=e.get('forecast', ''), previous=e.get('previous', ''),
                        actual=e.get('actual', ''), time=t.isoformat(), day=t.strftime('%a'), clock=t.strftime('%-I:%M %p')))
    return out

def fred(series, start):
    txt = get(f'https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}&cosd={start}')
    rows = []
    for r in csv.DictReader(io.StringIO(txt)):
        k = [x for x in r if x != 'observation_date' and x != 'DATE'][0]
        try:
            rows.append((r.get('observation_date') or r.get('DATE'), float(r[k])))
        except ValueError:
            pass
    return rows

def yahoo(sym, rng='1mo'):
    import time
    j = None
    for attempt in range(4):   # Yahoo refuses bursts: pace requests and back off when told to slow down
        time.sleep(0.6 + attempt * 3)
        host = 'query1' if attempt % 2 == 0 else 'query2'
        try:
            j = json.loads(get(f'https://{host}.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?range={rng}&interval=1d'))
            break
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or attempt == 3:
                raise
    res = j['chart']['result'][0]
    ts, cl = res['timestamp'], res['indicators']['quote'][0]['close']
    return [(dt.datetime.fromtimestamp(t, WAT).strftime('%Y-%m-%d'), c) for t, c in zip(ts, cl) if c is not None]

def nasdaq_prices(ticker):
    """Backup daily closes for US stocks (Nasdaq's public quote history)."""
    start = (NOW - dt.timedelta(days=45)).date().isoformat()
    req = urllib.request.Request(f'https://api.nasdaq.com/api/quote/{urllib.parse.quote(ticker)}/historical?assetclass=stocks&fromdate={start}&limit=40',
                                 headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'})
    rows = json.loads(urllib.request.urlopen(req, timeout=40).read())['data']['tradesTable']['rows']
    out = sorted((dt.datetime.strptime(r['date'], '%m/%d/%Y').date().isoformat(), float(r['close'].replace('$', '').replace(',', ''))) for r in rows)
    try:   # the history lags a day; add the latest close from the quote page
        req = urllib.request.Request(f'https://api.nasdaq.com/api/quote/{urllib.parse.quote(ticker)}/info?assetclass=stocks',
                                     headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'})
        p = json.loads(urllib.request.urlopen(req, timeout=40).read())['data']['primaryData']
        d = dt.datetime.strptime(p['lastTradeTimestamp'].replace('.', '').split(' ET')[0].strip()[:12].strip(), '%b %d, %Y').date().isoformat()
        if out and d > out[-1][0]:
            out.append((d, float(p['lastSalePrice'].replace('$', '').replace(',', ''))))
    except Exception:
        pass
    return out

def earnings(days):
    found = []
    for d in days:
        j = json.loads(get(f'https://api.nasdaq.com/api/calendar/earnings?date={d}'))
        for r in (j.get('data') or {}).get('rows') or []:
            sym = r.get('symbol', '')
            when = {'time-pre-market': 'before the open', 'time-after-hours': 'after the close'}.get(r.get('time'), '')
            found.append(dict(symbol=sym, name=r.get('name', sym), date=d, when=when, eps_forecast=r.get('epsForecast', '')))
    return found

def actual_overrides():
    site = os.environ.get('SITE_URL')
    if not site:
        return {}
    return json.loads(get(site.rstrip('/') + '/api/actuals'))

def polish(text, facts):
    key = os.environ.get('GEMINI_API_KEY')
    if not key:
        return text
    model = os.environ.get('GEMINI_MODEL', 'gemini-2.5-flash')
    prompt = ("Rewrite this market note in clear, simple English for retail traders. Keep every fact and number exactly; "
              "add nothing new; no predictions; max 90 words.\n\nFACTS:\n" + facts + "\n\nNOTE:\n" + text)
    body = json.dumps({'contents': [{'parts': [{'text': prompt}]}]}).encode()
    req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}',
                                 data=body, headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            out = json.loads(r.read())['candidates'][0]['content']['parts'][0]['text'].strip()
            return out or text
    except Exception as e:
        print('  ! polish skipped:', e)
        return text

# ---------------------------------------------------------------- helpers
def week_bounds():
    mon = (NOW - dt.timedelta(days=NOW.weekday())).date()
    if NOW.weekday() >= 5:            # weekend: show the coming week
        mon = mon + dt.timedelta(days=7)
    return mon, mon + dt.timedelta(days=4)

def change(rows, days_back=7):
    """latest value and change vs ~a week earlier"""
    if len(rows) < 2:
        return None
    last_d, last = rows[-1]
    ld = dt.date.fromisoformat(last_d)
    prev = [v for d, v in rows if dt.date.fromisoformat(d) <= ld - dt.timedelta(days=days_back)]
    if not prev:
        return None
    return dict(date=last_d, value=last, prev=prev[-1], delta=last - prev[-1], pct=(last / prev[-1] - 1) * 100 if prev[-1] else 0)

def pct(x, d=1):
    return f"{'+' if x >= 0 else '−'}{abs(x):.{d}f}%"

# ---------------------------------------------------------------- drivers
DRIVERS = {
    'DGS10': dict(name='US 10-year yield', unit='pts'),
    'DTWEXBGS': dict(name='US dollar', unit='%'),
    'VIXCLS': dict(name='Fear index (VIX)', unit='pts'),
    'DCOILWTICO': dict(name='Oil price', unit='%'),
}

def driver_lines(m, D):
    out = []
    y, usd, vix, oil = D.get('DGS10'), D.get('DTWEXBGS'), D.get('VIXCLS'), D.get('DCOILWTICO')
    def add(tag, eff, title, why, src):
        if abs(eff) >= 0.25:
            out.append(dict(tag=tag, effect=rules.word(eff) + ' pressure', sign=1 if eff > 0 else -1, title=title, why=why, src=src, w=abs(eff)))
    if y and abs(y['delta']) >= 0.04:
        up = y['delta'] > 0
        title = f"US 10-year yields {'rose' if up else 'fell'} {abs(y['delta']):.2f} pts last week, to {y['value']:.2f}%"
        if m['cat'] == 'Currencies':
            e = (1 if 'USD' == m['base'] else -1 if 'USD' == m['quote'] else 0) * (1 if up else -1) * 0.6
            add('Yields', e, title, 'Higher US yields pull money into the dollar.' if up else 'Lower US yields make the dollar less attractive.', 'FRED')
        elif m.get('gold'):
            add('Yields', -0.8 if up else 0.8, title, 'Gold pays no interest, so higher yields make it less attractive.' if up else 'Lower yields make holding gold cheaper.', 'FRED')
        elif not m.get('oil'):
            e = (-1 if up else 1) * min(m.get('rate_sens', 1), 1.3) * 0.7
            add('Yields', e, title, 'Rising yields make future profits worth less, which weighs on growth stocks.' if up else 'Falling yields make stocks more attractive, especially tech.', 'FRED')
    if usd and abs(usd['pct']) >= 0.4:
        up = usd['pct'] > 0
        title = f"The US dollar {'strengthened' if up else 'weakened'} {abs(usd['pct']):.1f}% last week"
        if m['cat'] == 'Currencies':
            e = (1 if 'USD' == m['base'] else -1) * (1 if up else -1)
            add('Dollar', e, title, 'A stronger dollar pushes this pair ' + ('up.' if e > 0 else 'down.') if up else 'A weaker dollar pushes this pair ' + ('up.' if e > 0 else 'down.'), 'FRED')
        elif m['cat'] in ('Commodities', 'Crypto'):
            add('Dollar', -0.7 if up else 0.7, title, 'Things priced in dollars get dearer for the rest of the world.' if up else 'A softer dollar makes dollar-priced assets cheaper for everyone else.', 'FRED')
    if vix and abs(vix['delta']) >= 1.5:
        up = vix['delta'] > 0
        title = f"Market fear {'rose' if up else 'eased'}: VIX {'up' if up else 'down'} {abs(vix['delta']):.1f} to {vix['value']:.1f}"
        if m.get('risk', 0) > 0.3:
            add('Fear', (-1 if up else 1) * min(m['risk'], 1), title, 'When fear rises, traders sell risky assets first.' if up else 'Calmer markets bring buyers back to risk.', 'FRED')
        elif m.get('gold'):
            add('Fear', 0.5 if up else -0.4, title, 'Gold is a safe haven when fear rises.' if up else 'Less fear means less need for safe havens.', 'FRED')
        elif m['cat'] == 'Currencies' and ('JPY' in (m['base'], m['quote']) or 'CHF' in (m['base'], m['quote'])):
            e = 0.5 if up else -0.4
            add('Fear', -e if m['base'] == 'USD' else e, title, 'The yen and franc are safe havens when fear rises.' if up else 'Calmer markets weaken safe-haven currencies.', 'FRED')
    if oil and abs(oil['pct']) >= 2:
        up = oil['pct'] > 0
        title = f"Oil {'rose' if up else 'fell'} {abs(oil['pct']):.1f}% last week, to ${oil['value']:.2f}"
        if m.get('oil'):
            add('Oil', 0.8 if up else -0.8, title, 'Momentum from last week’s move, watch Wednesday’s stockpile report.', 'FRED')
        elif m['cat'] == 'Currencies' and 'CAD' in (m['base'], m['quote']):
            add('Oil', (-1 if m['base'] == 'USD' else 1) * (0.6 if up else -0.6), title, 'Canada exports oil, so the loonie tends to follow it.', 'FRED')
    out.sort(key=lambda x: -x['w'])
    return out

# ---------------------------------------------------------------- build
def main(recap=False, pending_only=False):
    os.makedirs(OUT, exist_ok=True)
    mon, fri = week_bounds()
    days = [(mon + dt.timedelta(days=i)).isoformat() for i in range(5)]
    print('Week', mon, '->', fri)
    cal = safe(calendar, [])
    cache = os.path.join(ROOT, 'engine', 'state', 'calendar.json')
    if cal:
        os.makedirs(os.path.dirname(cache), exist_ok=True)
        json.dump(cal, open(cache, 'w'))
    else:   # the free feed sometimes refuses frequent requests: fall back to the last good copy for this week
        old = safe(lambda: json.load(open(cache)), [])
        cal = [e for e in old if mon.isoformat() <= e['time'][:10] <= fri.isoformat()]
        print('  ! calendar feed empty: using saved copy,', len(cal), 'events')
    over = safe(actual_overrides, {})
    got = safe(lambda: actuals.fill(cal, over, os.path.join(OUT, 'news.json'), NOW), 0)
    print('actual results found:', got)
    if pending_only:
        old = safe(lambda: json.load(open(os.path.join(OUT, 'week.json'))), {})
        had = {e['key'] for m in old.get('markets', []) for e in m.get('events', []) if e.get('outcome')}
        new = {e['key'] for e in cal if e.get('actual')}
        if not (new - had):
            print('no new results since last build: nothing to publish'); return
    start = (mon - dt.timedelta(days=40)).isoformat()
    D = {}
    for s in DRIVERS:
        D[s] = safe(lambda s=s: change(fred(s, start)), None)
    earn = safe(lambda: earnings(days), [])
    tickers = {m.get('ticker') for m in MARKETS if m.get('ticker')}
    earn = [e for e in earn if e['symbol'] in INDEX_MOVERS or e['symbol'] in tickers]

    markets = []
    for m in MARKETS:
        rows = safe(lambda m=m: yahoo(m['yahoo']), [])
        if m.get('ticker'):   # use whichever source has the newer close
            nz = safe(lambda m=m: nasdaq_prices(m['ticker']), [])
            if nz and (not rows or nz[-1][0] > rows[-1][0]):
                rows = nz
        if not rows and m.get('fred'):
            rows = safe(lambda m=m: fred(m['fred'], start), [])
        if not rows or rows[-1][0] < days[0]:
            print('  ! stale prices for', m['id'], '- last', rows[-1][0] if rows else 'none')
        lw = change(rows) if rows else None
        daily = []
        for i in range(1, len(rows)):
            d = rows[i][0]
            if d in days:
                daily.append(dict(date=d, day=dt.date.fromisoformat(d).strftime('%a'), pct=(rows[i][1] / rows[i - 1][1] - 1) * 100))
        # scenarios from the calendar
        scen = []
        for e in cal:
            if e['impact'] != 'High' and not (e['country'] == 'USD' and rules.classify(e['title']) in ('inflation', 'jobs')):
                continue
            s = rules.scenario(m, e)
            if not s:
                continue
            sp = rules.surprise(e)
            outcome = None
            if sp is not None:
                branch = s['hot'] if sp > 0 else s['soft'] if sp < 0 else None
                outcome = dict(result='in line with forecast' if sp == 0 else ('came in ' + (s['hot']['label'] if sp > 0 else s['soft']['label'])),
                               actual=e['actual'], src=e.get('actual_src', ''), effect=branch['effect'] if branch else 'Little effect')
            scen.append(dict(event=e['title'], country=e['country'], day=e['day'], clock=e['clock'], time=e['time'],
                             forecast=e['forecast'], previous=e['previous'], impact=e['impact'], strength=s['strength'],
                             hot=s['hot'], soft=s['soft'], outcome=outcome, key=e['key']))
        # merge noisy duplicates (statement + press conference + rate at same hour): keep strongest per day/country/kind
        seen, merged = {}, []
        for s in sorted(scen, key=lambda x: (x['time'], -x['strength'])):
            k = (s['day'], s['country'], rules.classify(s['event']) if rules.classify(s['event']) != 'tone' else 'rate')
            if k in seen:
                seen[k].setdefault('related', []).append(s['event'])
                continue
            seen[k] = s; merged.append(s)
        scen = merged
        # earnings that matter for this market
        ern = []
        for e in earn:
            if m.get('ticker') == e['symbol'] or (m['cat'] == 'Indices' and m['ccy'] == 'USD' and m['id'] != 'US30') or (m['id'] == 'US30' and e['symbol'] in ('AAPL', 'MSFT', 'NVDA')):
                ern.append(dict(event=f"{e['name']} earnings", day=dt.date.fromisoformat(e['date']).strftime('%a'), clock=e['when'],
                                hot=dict(label='beats expectations', effect='Bullish' if m.get('ticker') == e['symbol'] else 'Mildly bullish', why='Strong results lift the stock and the index around it.'),
                                soft=dict(label='misses or guides lower', effect='Bearish' if m.get('ticker') == e['symbol'] else 'Mildly bearish', why='A miss from a big name drags its sector down.'),
                                strength=0.9 if m.get('ticker') == e['symbol'] else 0.4, time=e['date'], forecast=f"EPS {e['eps_forecast']}" if e['eps_forecast'] else '', outcome=None))
        allev = sorted(scen + ern, key=lambda x: (-round(x['strength'], 1), x['time']))
        drivers = driver_lines(m, D)
        key = max(allev, key=lambda x: x['strength']) if allev else None
        # plain-English story (facts only)
        parts = []
        if lw:
            parts.append(f"{m['name']} moved {pct(lw['pct'])} last week.")
        if drivers:
            parts.append(drivers[0]['title'] + '. ' + drivers[0]['why'])
        if key:
            parts.append(f"The big one this week is {key['event']} on {key['day']}{' at ' + key['clock'] + ' WAT' if key['clock'] and ':' in key['clock'] else ''}"
                         f"{' (forecast ' + key['forecast'] + ')' if key.get('forecast') else ''}. {key['hot']['label'].capitalize()}: {key['hot']['effect'].lower()} for {m['name']}. "
                         f"{key['soft']['label'].capitalize()}: {key['soft']['effect'].lower()}.")
        else:
            parts.append('No major scheduled events for this market this week, so last week’s drivers stay in charge.')
        story = ' '.join(parts)
        story = polish(story, json.dumps(dict(market=m['name'], last_week=lw, drivers=drivers[:2], key_event=key), default=str))
        notes = []
        for d in daily:
            evs = [s['event'] for s in allev if s['time'][:10] == d['date']]
            notes.append(dict(day=d['day'], text=f"{pct(d['pct'], 2)}" + (f" · {', '.join(evs[:2])}" if evs else '')))
        markets.append(dict(id=m['id'], name=m['name'], full=m['full'], cat=m['cat'], ccys=[m['base'], m['quote']] if m.get('base') else [m.get('ccy', 'USD')],
                            last_week=round(lw['pct'], 2) if lw else None, week_so_far=round(sum(x['pct'] for x in daily), 2) if daily else None,
                            headline=(f"{key['event']} · {key['day']}" if key else 'Quiet week'),
                            oneliner=(drivers[0]['title'] if drivers else (f"All eyes on {key['event']}." if key else 'No big scheduled events.')),
                            story=story, drivers=drivers, events=allev, notes=notes,
                            daily=[dict(date=d['date'], pct=round(d['pct'], 2)) for d in daily]))
    # big picture
    high = [e for e in cal if e['impact'] == 'High' and rules.classify(e['title']) in ('rate', 'inflation', 'jobs', 'jobs_inv', 'growth')]
    seen_k, uniq = set(), []
    for e in sorted(high, key=lambda e: (e['country'] != 'USD', e['time'])):
        k = (e['country'], rules.classify(e['title']))
        if k not in seen_k:
            seen_k.add(k); uniq.append(e)
    usd_first = uniq[:3]
    chips = [dict(label=f"{COUNTRY.get(e['country'], e['country'])} {e['title']}", when=f"{e['day']} {e['clock']}") for e in sorted(usd_first, key=lambda e: e['time'])]
    rate_ev = [e for e in uniq if rules.classify(e['title']) == 'rate']
    short = {'USD': 'Fed', 'EUR': 'ECB', 'GBP': 'BoE', 'JPY': 'BoJ', 'AUD': 'RBA', 'CAD': 'BoC', 'CHF': 'SNB', 'NZD': 'RBNZ'}
    byday = {}
    for e in sorted(rate_ev, key=lambda e: e['time']):
        byday.setdefault(e['day'], []).append(short.get(e['country'], e['country']))
    bits = []
    if byday:
        bits.append('Rate decisions: ' + ', '.join(' & '.join(v) + ' ' + d for d, v in byday.items()) + '.')
    infl = [e for e in uniq if e['country'] == 'USD' and rules.classify(e['title']) == 'inflation']
    if infl:
        bits.append(f"US inflation {infl[0]['day']}.")
    jobs = [e for e in uniq if e['country'] == 'USD' and rules.classify(e['title']) in ('jobs', 'jobs_inv')]
    if jobs:
        bits.append(f"US jobs {jobs[0]['day']}.")
    bp = ' '.join(bits) or 'A quiet week for scheduled news.'
    moves = {}
    for mk in markets:
        for e in mk['events']:
            if e.get('key'):
                moves.setdefault(e['key'], []).append(mk['id'])
            for r in e.get('related', []):
                pass
    cal_out = [dict(key=e['key'], title=e['title'], country=e['country'], impact=e['impact'], date=e['time'][:10], day=e['day'],
                     clock=e['clock'], time=e['time'], forecast=e['forecast'], previous=e['previous'], actual=e.get('actual', ''),
                     moves=moves.get(e['key'], [])) for e in sorted(cal, key=lambda e: e['time'])]
    # currency moves this week, measured against the US dollar (USD itself against the other majors)
    vs_usd = {}
    for mm in markets:
        if mm['cat'] == 'Currencies' and mm['week_so_far'] is not None:
            b_, q_ = mm['ccys']
            if q_ == 'USD': vs_usd[b_] = mm['week_so_far']
            elif b_ == 'USD': vs_usd[q_] = -mm['week_so_far']
    ccy_out = []
    for c in CURRENCIES:
        code = c['code']
        mv = round(-sum(vs_usd.values()) / len(vs_usd), 2) if code == 'USD' and vs_usd else vs_usd.get(code)
        evs = [e for e in cal_out if e['country'] == code]
        pri = {'rate': 0, 'inflation': 1, 'jobs': 2, 'jobs_inv': 2, 'growth': 3}
        live = [e for e in evs if 'speak' not in e['title'].lower() and not e.get('actual') and dt.datetime.fromisoformat(e['time']) > NOW]
        live.sort(key=lambda e: (e['impact'] != 'High', pri.get(rules.classify(e['title']), 9), e['time']))
        key = live[0] if live else None
        ccy_out.append(dict(code=code, name=c['name'], country=c['country'], move=mv, vs='vs major currencies' if code == 'USD' else 'vs US dollar',
                            headline=f"{key['title']}, {key['day']}" if key else ('No big releases left this week' if evs else 'No big releases this week'), events=len(evs)))
    week = dict(currencies=ccy_out, calendar=cal_out, days=days, week=f"{mon:%b %-d} – {fri:%b %-d, %Y}", monday=mon.isoformat(), updated=NOW.strftime('%a %b %-d, %-I:%M %p WAT'),
                big_picture=dict(text=bp.strip(), chips=chips), categories=CATEGORIES, markets=markets)
    json.dump(week, open(os.path.join(OUT, 'week.json'), 'w'), indent=1, default=str)
    safe(lambda: banks.update(cal_out, NOW, os.path.join(ROOT, 'engine', 'state', 'banks.json'), os.path.join(OUT, 'banks.json')), None)
    print('wrote week.json:', len(markets), 'markets,', len(cal), 'calendar events,', len(earn), 'earnings')
    if recap:
        write_recap(week)
    safe(lambda: sentiment.write(os.path.join(OUT, 'sentiment.json')), None)
    safe(seo.build, None)

def write_recap(week):
    """Event by event: what the release said, which way it pointed each market, what price did that day, and whether they agreed."""
    names = {m['id']: m['name'] for m in week['markets']}
    found = {}
    for m in week['markets']:
        days = {d['date']: d['pct'] for d in m.get('daily', [])}
        for e in m['events']:
            o = e.get('outcome')
            if not o or not e.get('key'):
                continue
            t = dt.datetime.fromisoformat(e['time']) if 'T' in e['time'] else None
            day = e['time'][:10]
            if t and t.hour >= 21:                       # late releases show up in the next session
                nxt = [d for d in sorted(days) if d > day]
                day = nxt[0] if nxt else day
            pointed = 1 if 'ullish' in o['effect'] else -1 if 'earish' in o['effect'] else 0
            if not pointed or e.get('strength', 0) < 0.45:
                continue
            did = days.get(day)
            ev = found.setdefault(e['key'], dict(event=e['event'], country=e.get('country', ''), day=e['day'], clock=e.get('clock', ''), time=e['time'], actual=o['actual'],
                                                 forecast=e.get('forecast', ''), result=o['result'], src=o.get('src', ''), markets=[]))
            ev['markets'].append(dict(id=m['id'], name=m['name'], pointed=pointed, did=did,
                                      match=None if did is None or abs(did) < 0.05 else (did > 0) == (pointed > 0)))
    events = sorted(found.values(), key=lambda x: x['time'])
    for ev in events:
        ev['markets'] = sorted(ev['markets'], key=lambda x: (x['did'] is None, list(names).index(x['id'])))[:8]
    judged = [mk for ev in events for mk in ev['markets'] if mk['match'] is not None]
    rec = dict(week=week['week'], monday=week['monday'], written=week['updated'], events=events,
               followed=sum(1 for mk in judged if mk['match']), against=sum(1 for mk in judged if not mk['match']),
               upcoming=[dict(title=c['title'], country=c['country'], day=c['day'], clock=c['clock'], time=c['time'])
                         for c in week['calendar'] if c['impact'] == 'High' and not c.get('actual') and c['moves'] and 'speak' not in c['title'].lower()
                         and dt.datetime.fromisoformat(c['time']) > NOW][:3])
    json.dump(rec, open(os.path.join(OUT, 'recap.json'), 'w'), indent=1)
    arch = os.path.join(OUT, 'archive'); os.makedirs(arch, exist_ok=True)
    json.dump(rec, open(os.path.join(arch, f"recap-{week['monday']}.json"), 'w'), indent=1)
    idx = sorted({f[6:16] for f in os.listdir(arch) if f.startswith('recap-')}, reverse=True)
    json.dump(idx, open(os.path.join(arch, 'index.json'), 'w'))
    print('wrote recap for', week['week'], '-', len(events), 'released events')

if __name__ == '__main__':
    main(recap='--recap' in sys.argv, pending_only='--if-new-results' in sys.argv)
