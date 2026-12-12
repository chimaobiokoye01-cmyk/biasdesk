"""Dera's private direction calls: scans 10 markets on the 2H chart with the tested rules,
alerts his phone (ntfy) on a new call and when a target is hit, and keeps a full history.

Rules (exactly as tested, Dec 2026 — do not add or drop anything):
  1. 2H MACD(12,34,3): MACD line crosses the signal line; the call fires when the first
     new-colour histogram candle closes (cross down = sell, cross up = buy).
  2. RSI(14) on that candle: below 50 for sells, above 50 for buys.
  3. Pullback = the run of opposite-colour histogram candles before the cross, plus up to 6
     candles before it. Extreme = its highest high (sell) / lowest low (buy); pullback start =
     the swing before the extreme inside that window.
  4. Leg = from the furthest high (sell) / low (buy) within 60 candles before the pullback
     start, to the pullback start. It must be a clean imbalance: a liquidity void (two FVG
     candles in a row) or a displacement candle (body >= 60% of range, >= 2x average body,
     with an FVG); FVG gaps >= 35% of the leg and the biggest gap >= 1 ATR(50).
  5. The pullback itself must be an imbalance (void or displacement).
  6. Target = pullback start. Invalidation = pullback extreme.
  7. Skip if price is already past the target at the call candle's close.
Scoring as tested: right if the target is hit before price goes 5% of the leg past the
invalidation level.
"""
import base64, datetime as dt, hashlib, json, os, sys, time, urllib.parse, urllib.request
import numpy as np, pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATE = os.path.join(ROOT, 'engine', 'state', 'calls.json')
CONF = os.path.join(ROOT, 'engine', 'state', 'calls_config.json')
OUT = os.path.join(ROOT, 'site', 'desk', 'data.json')
NEWS = os.path.join(ROOT, 'site', 'data', 'news.json')

# market: (yahoo symbol, news tags, decimals)
MARKETS = {
    'US500':  ('ES=F',     ['US500', 'USD'], 1),
    'US100':  ('NQ=F',     ['US100', 'USD'], 1),
    'US30':   ('YM=F',     ['US500', 'USD'], 0),
    'AUDUSD': ('AUDUSD=X', ['AUD', 'USD'], 5),
    'NZDUSD': ('NZDUSD=X', ['NZD', 'USD'], 5),
    'USDCAD': ('USDCAD=X', ['CAD', 'USD'], 5),
    'EURUSD': ('EURUSD=X', ['EUR', 'USD'], 5),
    'BTCUSD': ('BTC-USD',  ['BTC'], 0),
    'XAUUSD': ('GC=F',     ['Gold', 'USD'], 2),
    'USOIL':  ('CL=F',     ['Oil'], 2),
}

def ema(x, n): return pd.Series(x).ewm(span=n, adjust=False).mean().values

def classify(o, h, l, c, a, b, bull):
    if b - a + 1 < 3: return 0
    f = [False] * (b - a + 1); avgb = np.abs(c[a:b + 1] - o[a:b + 1]).mean()
    for k in range(a + 1, b):
        g = (l[k + 1] > h[k - 1]) if bull else (h[k + 1] < l[k - 1]); d = c[k] - o[k]
        f[k - a] = g and (d > 0 if bull else d < 0)
    for k in range(1, b - a + 1):
        if f[k] and f[k - 1]: return 2
    for k in range(a, b + 1):
        body = abs(c[k] - o[k]); rng = h[k] - l[k]; d = c[k] - o[k]
        if (d > 0 if bull else d < 0) and rng > 0 and body >= .6 * rng and body >= 2 * avgb and f[k - a]: return 2
    return 1 if any(f) else 0

def to_2h(d1):
    return d1.resample('2h', origin=pd.Timestamp('2019-01-01 00:00')).agg(
        {'o': 'first', 'h': 'max', 'l': 'min', 'c': 'last'}).dropna()

def detect(B, ks):
    """Return calls that fire on 2H bar indices ks (each must be a closed bar)."""
    o, h, l, c = B.o.values, B.h.values, B.l.values, B.c.values; n = len(B)
    tr = np.maximum(h - l, np.maximum(abs(h - np.roll(c, 1)), abs(l - np.roll(c, 1))))
    dd = np.diff(c, prepend=c[0])
    up = pd.Series(np.where(dd > 0, dd, 0)).ewm(alpha=1 / 14, adjust=False).mean().values
    dn = pd.Series(np.where(dd < 0, -dd, 0)).ewm(alpha=1 / 14, adjust=False).mean().values
    rsi = 100 - 100 / (1 + up / (dn + 1e-9))
    m = ema(c, 12) - ema(c, 34); hs = m - ema(m, 3); out = []
    for k in ks:
        if k < 80 or k >= n: continue
        sell = hs[k] < 0 and hs[k - 1] >= 0; buy = hs[k] > 0 and hs[k - 1] <= 0
        if not (sell or buy): continue
        bear = sell; p = k - 1
        while p > 0 and ((hs[p] > 0) if bear else (hs[p] < 0)): p -= 1
        lo = max(p - 6, 0)
        ei = lo + int(np.argmax(h[lo:k + 1]) if bear else np.argmin(l[lo:k + 1]))
        si = lo + int(np.argmin(l[lo:ei + 1]) if bear else np.argmax(h[lo:ei + 1]))
        if ei - si < 1: continue
        o0 = max(si - 60, 0); oi = o0 + int(np.argmax(h[o0:si + 1]) if bear else np.argmin(l[o0:si + 1]))
        if si - oi < 1 or classify(o, h, l, c, oi, si, not bear) < 2: continue
        leg = (h[oi] - l[si]) if bear else (h[si] - l[oi]); atr = tr[k - 49:k + 1].mean()
        gaps = [g for q in range(oi + 1, si) for g in [((l[q - 1] - h[q + 1]) if bear else (l[q + 1] - h[q - 1]))] if g > 0]
        if leg <= 0 or not gaps or sum(gaps) / leg < .35 or max(gaps) / atr < 1: continue
        if classify(o, h, l, c, si, ei, bear) < 2: continue
        if not ((rsi[k] < 50) if bear else (rsi[k] > 50)): continue
        tgt = l[si] if bear else h[si]; ext = h[ei] if bear else l[ei]
        if (bear and c[k] <= tgt) or (not bear and c[k] >= tgt): continue
        out.append(dict(k=k, bar=B.index[k], bear=bool(bear), target=float(tgt), invalid=float(ext),
                        leg=float(leg), price=float(c[k])))
    return out

# ---------------- data ----------------
def get(url, tries=4):
    for a in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            return urllib.request.urlopen(req, timeout=40).read()
        except Exception as e:
            err = e; time.sleep(2 + 3 * a)
    raise err

def yahoo_h1(sym, rng='60d'):
    host = 'query1'
    for a in range(4):
        try:
            j = json.loads(get(f'https://{host}.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?range={rng}&interval=60m'))
            r = j['chart']['result'][0]; q = r['indicators']['quote'][0]
            d = pd.DataFrame({'o': q['open'], 'h': q['high'], 'l': q['low'], 'c': q['close']},
                             index=pd.to_datetime(r['timestamp'], unit='s')).dropna()
            return d[~d.index.duplicated()]
        except Exception as e:
            err = e; host = 'query2' if host == 'query1' else 'query1'; time.sleep(3)
    raise err

# ---------------- why (from Bias Desk news) ----------------
MACRO = {'Central banks', 'Inflation', 'Jobs', 'Growth', 'Geopolitics', 'Bonds'}
def why_for(tags, at):
    try: items = json.load(open(NEWS))['items']
    except Exception: return ''
    t0 = (at - pd.Timedelta('72h')).timestamp() * 1000; t1 = at.timestamp() * 1000
    best = None
    for it in items:
        if not (t0 <= it.get('t', 0) <= t1) or not set(it.get('markets', [])) & set(tags): continue
        s = it.get('score', 0) + (1.5 if it.get('topic') in MACRO else 0) + (1 if tags[0] in it.get('markets', []) else 0)
        if not best or s > best[0]: best = (s, it)
    return best[1]['title'].strip() if best else ''

# ---------------- alerts ----------------
def fmt(v, d): return f'{v:,.{d}f}'
def copy_text(cl):
    return (f"Date: {cl['date']}\nMarket: {cl['market']}\nDirection: {cl['direction']}\n"
            f"Why: {cl['why'] or '-'}\nTarget: {cl['target_s']}\nInvalidation: {cl['invalid_s']}")

def notify(conf, title, body, tags, prio='high'):
    topic = conf.get('ntfy_topic')
    if not topic: return
    try:
        req = urllib.request.Request(f'https://ntfy.sh/{topic}', data=body.encode('utf-8'), method='POST', headers={
            'Title': title.encode('ascii', 'ignore').decode(), 'Tags': tags, 'Priority': prio,
            'Click': conf.get('page_url', '')})
        urllib.request.urlopen(req, timeout=20)
    except Exception as e:
        print('ntfy failed:', e)

# ---------------- encrypted page data ----------------
def encrypt(obj, password):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    salt, iv = os.urandom(16), os.urandom(12)
    key = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, 200_000, 32)
    ct = AESGCM(key).encrypt(iv, json.dumps(obj).encode(), None)
    b = lambda x: base64.b64encode(x).decode()
    return {'v': 1, 'salt': b(salt), 'iv': b(iv), 'ct': b(ct)}

# ---------------- main ----------------
BACKFILL = '--backfill' in sys.argv or not os.path.exists(STATE)   # first run fills ~2 months of test history, no alerts

def main():
    conf = json.load(open(CONF)) if os.path.exists(CONF) else {}
    conf['password'] = os.environ.get('CALLS_PASSWORD') or conf.get('password')
    conf['ntfy_topic'] = os.environ.get('NTFY_TOPIC') or conf.get('ntfy_topic')
    conf.setdefault('page_url', 'https://agentboo.app/desk/')
    if not conf['password']: sys.exit('CALLS_PASSWORD secret is not set')
    st = json.load(open(STATE)) if os.path.exists(STATE) else {'calls': []}
    now = pd.Timestamp.now('UTC').tz_localize(None)
    changed = False
    for mk, (sym, tags, dec) in MARKETS.items():
        try: d1 = yahoo_h1(sym)
        except Exception as e:
            print(mk, 'data failed:', e); continue
        B = to_2h(d1); B = B[B.index + pd.Timedelta('2h') <= now]       # closed 2H candles only
        if len(B) < 90: print(mk, 'too few bars'); continue
        ks = list(range(80 if BACKFILL else max(len(B) - 6, 80), len(B)))   # last 12 hours of closed candles; ids stop repeats
        for cl in detect(B, ks):
            cid = f"{mk}-{cl['bar']:%Y%m%d%H}"
            if any(x['id'] == cid for x in st['calls']): continue
            close_t = cl['bar'] + pd.Timedelta('2h')
            rec = dict(id=cid, market=mk, direction='Sell' if cl['bear'] else 'Buy',
                       called_at=close_t.isoformat() + 'Z', date=f"{close_t:%d %b %Y}",
                       target=cl['target'], invalid=cl['invalid'], leg=cl['leg'], price=cl['price'],
                       target_s=fmt(cl['target'], dec), invalid_s=fmt(cl['invalid'], dec),
                       why=why_for(tags, close_t), status='Open', closed_at=None)
            if BACKFILL: rec['backfill'] = True
            st['calls'].append(rec); changed = True
            if not BACKFILL: notify(conf, f"New call: {mk} {rec['direction']}", copy_text(rec),
                   'chart_with_downwards_trend' if cl['bear'] else 'chart_with_upwards_trend')
            print('NEW', cid)
        # follow open calls on 1H bars after the call candle closed
        for rec in st['calls']:
            if rec['market'] != mk or rec['status'] != 'Open': continue
            after = d1[d1.index >= pd.Timestamp(rec['called_at'].rstrip('Z'))]
            bear = rec['direction'] == 'Sell'; lim = rec['invalid'] + (0.05 if bear else -0.05) * rec['leg']
            for t, r in after.iterrows():
                if (bear and r.h > lim) or (not bear and r.l < lim):
                    rec.update(status='Invalidated', closed_at=t.isoformat() + 'Z'); changed = True; break
                if (bear and r.l <= rec['target']) or (not bear and r.h >= rec['target']):
                    rec.update(status='Target hit', closed_at=t.isoformat() + 'Z'); changed = True
                    if not BACKFILL: notify(conf, f"Target hit: {mk} {rec['direction']}",
                           f"{mk} {rec['direction']} reached {rec['target_s']}.\nCalled {rec['date']}.", 'white_check_mark', 'default')
                    print('HIT', rec['id']); break
    st['calls'].sort(key=lambda x: x['called_at'])
    if changed or not os.path.exists(OUT):
        os.makedirs(os.path.dirname(STATE), exist_ok=True)
        json.dump(st, open(STATE, 'w'), indent=1)
        pub = [{k: v for k, v in c.items() if k not in ('leg',)} for c in st['calls']]
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        json.dump(encrypt({'updated': now.isoformat() + 'Z', 'markets': list(MARKETS), 'calls': pub}, conf['password']), open(OUT, 'w'))
        print('page data updated')

if __name__ == '__main__':
    main()
