#!/usr/bin/env python3
"""Sends alerts to everyone who turned them on: a heads-up before each big release, and the result when it lands.
Runs on the schedule (GitHub Actions). Each alert goes out once, only to people whose markets it moves.
Env: SITE_URL, ADMIN_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (optional).  --dry prints instead of sending."""
import json, os, sys, datetime as dt, urllib.request
from zoneinfo import ZoneInfo

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
WAT = ZoneInfo('Africa/Lagos')
NOW = dt.datetime.now(WAT)
DRY = '--dry' in sys.argv
SITE = (os.environ.get('SITE_URL') or 'https://tradewithdera.com').rstrip('/')
CC = {'USD': 'US', 'EUR': 'Euro', 'GBP': 'UK', 'JPY': 'Japan', 'AUD': 'Australia', 'CAD': 'Canada', 'CHF': 'Swiss', 'NZD': 'NZ', 'CNY': 'China'}
PRE_WINDOW = dt.timedelta(minutes=50)
RESULT_WINDOW = dt.timedelta(hours=8)

def admin(payload):
    req = urllib.request.Request(SITE + '/api/push/admin', data=json.dumps(payload).encode(), method='POST',
                                 headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + os.environ['ADMIN_KEY'],
                                          'User-Agent': 'BiasDesk-alerts'})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read())

def groups(calendar):
    """Releases from the same country within 75 minutes are one alert (e.g. rate + statement + press conference)."""
    out = []
    for e in sorted(calendar, key=lambda e: e['time']):
        t = dt.datetime.fromisoformat(e['time'])
        g = next((g for g in out if g['country'] == e['country'] and abs(g['t'] - t) <= dt.timedelta(minutes=75)), None)
        if g:
            g['moves'] = list(dict.fromkeys(g['moves'] + e['moves']))
            if e['impact'] == 'High':
                g['high'] = True
            if not g['main'].get('forecast') and e.get('forecast'):
                g['main'] = e
            continue
        out.append(dict(country=e['country'], t=t, main=e, moves=list(e['moves']), high=e['impact'] == 'High'))
    return out

def arrow(effect):
    return '▲' if 'ullish' in effect else '▼' if 'earish' in effect else '–'

def main():
    if not DRY and not (os.environ.get('VAPID_PRIVATE_KEY') and os.environ.get('ADMIN_KEY')):
        print('alerts not set up yet (VAPID_PRIVATE_KEY / ADMIN_KEY missing): skipping'); return
    week = json.load(open(os.path.join(ROOT, 'site', 'data', 'week.json')))
    mk = {m['id']: m for m in week['markets']}
    def diverse(ids):
        seen, a, b = set(), [], []
        for i in ids:
            c = mk[i]['cat'] if i in mk else ''
            (b if c in seen else a).append(i); seen.add(c)
        return a + b
    def scen(mid, key):
        return next((e for e in mk[mid]['events'] if e.get('key') == key), None) if mid in mk else None

    def pick(g, user):
        """Markets to mention for this person: the ones they follow, or the ones in a currency they follow."""
        if not user:
            return diverse(g['moves'])
        ccys = {u[2:] for u in user if u.startswith('C:')}
        mks = {u for u in user if not u.startswith('C:')}
        ids = [m for m in g['moves'] if m in mks or (m in mk and set(mk[m].get('ccys', [])) & ccys)]
        if not ids and g['country'] in ccys:
            ids = [m for m in g['moves'] if m in mk and g['country'] in mk[m].get('ccys', [])] or g['moves'][:3]
        ids = diverse(ids)
        return sorted(ids, key=lambda m: mk[m]['cat'] != 'Currencies') if ccys else ids

    alerts = []   # (key, builder(markets_of_user) -> payload or None)
    for g in groups(week['calendar']):
        e, name = g['main'], f"{CC.get(g['country'], g['country'])} {g['main']['title']}"
        if not g['high'] or not g['moves'] or 'speak' in e['title'].lower():
            continue
        if NOW < g['t'] <= NOW + PRE_WINDOW and not e.get('actual'):
            mins = max(1, round((g['t'] - NOW).total_seconds() / 60 / 5) * 5)
            def pre(user, g=g, e=e, name=name, mins=mins):
                ids = pick(g, user)[:3]
                if not ids:
                    return None
                parts = []
                for lab, br in (('Higher', 'hot'), ('Lower', 'soft')):
                    bits = [f"{mk[i]['name']} {arrow(s[br]['effect'])}" for i in ids if (s := scen(i, e['key']))]
                    if bits:
                        parts.append(f"{lab}: {', '.join(bits)}")
                fc = f"Forecast {e['forecast']}. " if e.get('forecast') else ''
                return dict(title=f"{name} in {mins} min", body=fc + ' · '.join(parts), url=f"/news/?src=alert#/m/{ids[0]}", tag='pre-' + e['key'])
            alerts.append(('pre|' + e['key'], pre))
        if e.get('actual') and NOW - RESULT_WINDOW <= g['t'] <= NOW:
            def res(user, g=g, e=e, name=name):
                ids = pick(g, user)
                outs = [(i, s['outcome']) for i in ids if (s := scen(i, e['key'])) and s.get('outcome')][:4]
                if not ids or not outs:
                    return None
                result = outs[0][1]['result'].replace('came in ', '')
                usually = ', '.join(f"{mk[i]['name']} {arrow(o['effect'])}" for i, o in outs)
                tail = f"Usually: {usually}" if any(arrow(o['effect']) != '–' for _, o in outs) else 'Little reaction is usual. The statement and press conference decide the move.'
                return dict(title=f"{name}: {e['actual']}" + (f" (forecast {e['forecast']})" if e.get('forecast') else ''),
                            body=f"{result[:1].upper() + result[1:]}. {tail}", url=f"/news/?src=alert#/m/{outs[0][0]}", tag='res-' + e['key'])
            alerts.append(('res|' + e['key'], res))

    if not alerts:
        print('no alerts due'); return
    if DRY:
        for k, b in alerts:
            for u in ([], ['C:EUR'], ['XAUUSD'], ['C:JPY']):
                print(k, u or 'everyone', '->', b(u))
        return
    fresh = set(admin(dict(action='claim', keys=[k for k, _ in alerts]))['fresh'])
    todo = [(k, b) for k, b in alerts if k in fresh]
    if not todo:
        print('already sent'); return
    from pywebpush import webpush, WebPushException
    subs = admin(dict(action='subs'))['subs']
    claims = {'sub': os.environ.get('VAPID_SUBJECT') or 'mailto:alerts@' + SITE.split('//')[-1]}
    dead, sent = set(), 0
    for s in subs:
        for k, build in todo:
            p = build(s['markets'])
            if not p or s['endpoint'] in dead:
                continue
            try:
                webpush(s['sub'], json.dumps(p), vapid_private_key=os.environ['VAPID_PRIVATE_KEY'], vapid_claims=dict(claims), ttl=3600)
                sent += 1
            except WebPushException as err:
                code = getattr(err.response, 'status_code', None)
                if code in (404, 410):
                    dead.add(s['endpoint'])
                else:
                    print('  ! push failed', code, str(err)[:120])
    if dead:
        admin(dict(action='remove', endpoints=list(dead)))
    print(f'sent {sent} alerts for {len(todo)} releases to {len(subs)} devices; removed {len(dead)} dead')

if __name__ == '__main__':
    main()
