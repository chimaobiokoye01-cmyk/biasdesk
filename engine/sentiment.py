"""Backup copy of trader positioning (site/data/sentiment.json), used if the live /api/sentiment can't reach a source.
Same sources as the live API: Myfxbook Community Outlook (MYFXBOOK_EMAIL / MYFXBOOK_PASSWORD) and OKX for crypto."""
import json, os, re, urllib.request, urllib.parse, datetime as dt

MAP = {'EURUSD': 'EURUSD', 'GBPUSD': 'GBPUSD', 'USDJPY': 'USDJPY', 'AUDUSD': 'AUDUSD', 'USDCAD': 'USDCAD', 'USDCHF': 'USDCHF', 'NZDUSD': 'NZDUSD',
       'XAUUSD': 'XAUUSD', 'GOLD': 'XAUUSD', 'XAGUSD': 'XAGUSD', 'SILVER': 'XAGUSD', 'WTI': 'USOIL', 'USOIL': 'USOIL', 'XTIUSD': 'USOIL',
       'NAS100': 'US100', 'USTEC': 'US100', 'US100': 'US100', 'NDX': 'US100', 'SPX500': 'US500', 'US500': 'US500', 'SP500': 'US500', 'US30': 'US30',
       'DJI': 'US30', 'GER30': 'GER40', 'GER40': 'GER40', 'DE40': 'GER40', 'DAX': 'GER40', 'BTCUSD': 'BTC', 'ETHUSD': 'ETH'}
UA = {'User-Agent': 'BiasDesk/1.0'}

def get(url):
    return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read())

def myfxbook():
    e, p = os.environ.get('MYFXBOOK_EMAIL'), os.environ.get('MYFXBOOK_PASSWORD')
    if not (e and p):
        return {}
    login = get('https://www.myfxbook.com/api/login.json?' + urllib.parse.urlencode({'email': e, 'password': p}))
    if login.get('error') or not login.get('session'):
        print('  ! myfxbook login failed:', login.get('message')); return {}
    s = urllib.parse.quote(urllib.parse.unquote(login['session']))
    try:
        out = {}
        for x in get(f'https://www.myfxbook.com/api/get-community-outlook.json?session={s}').get('symbols', []):
            i = MAP.get(re.sub(r'[^A-Z0-9]', '', str(x.get('name', '')).upper()))
            if i and i not in out:
                out[i] = dict(long=round(float(x['longPercentage'])), short=round(float(x['shortPercentage'])), traders=x.get('totalPositions'), src='Myfxbook')
        return out
    finally:
        try: get(f'https://www.myfxbook.com/api/logout.json?session={s}')
        except Exception: pass

def okx():
    out = {}
    for c in ('BTC', 'ETH'):
        try:
            r = float(get(f'https://www.okx.com/api/v5/rubik/stat/contracts/long-short-account-ratio?ccy={c}&period=1H')['data'][0][1])
            l = round(r / (1 + r) * 100); out[c] = dict(long=l, short=100 - l, src='OKX')
        except Exception as err:
            print('  ! okx', c, err)
    return out

def write(path):
    items = {}
    try: items.update(myfxbook())
    except Exception as err: print('  ! myfxbook', err)
    items.update(okx())
    if items:
        json.dump(dict(updated=dt.datetime.now(dt.timezone.utc).isoformat(), items=items), open(path, 'w'))
    print('sentiment:', len(items), 'markets')
