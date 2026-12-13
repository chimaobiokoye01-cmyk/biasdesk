"""Central bank table: current rate, last move, next decision. Updates itself when a rate decision's result comes in.
Meeting dates come from each bank's published schedule (add the next year's dates here once a year; they are published months ahead)."""
import json, os, re, datetime as dt
from zoneinfo import ZoneInfo

# local decision time, so WAT conversion handles daylight saving correctly
BANKS = [
    dict(ccy='USD', name='Federal Reserve', short='Fed', country='US', tz='America/New_York', at='14:00', range=True,
         dates=['2026-12-09', '2027-01-27', '2027-03-17', '2027-04-28', '2027-06-09', '2027-07-28', '2027-09-15', '2027-11-17']),
    dict(ccy='EUR', name='European Central Bank', short='ECB', country='Eurozone', tz='Europe/Berlin', at='14:15',
         dates=['2026-12-17', '2027-02-04', '2027-03-18', '2027-04-29', '2027-06-10', '2027-07-22']),
    dict(ccy='GBP', name='Bank of England', short='BoE', country='UK', tz='Europe/London', at='12:00',
         dates=['2026-12-17', '2027-02-04', '2027-03-18', '2027-04-29', '2027-06-17', '2027-07-29']),
    dict(ccy='JPY', name='Bank of Japan', short='BoJ', country='Japan', tz='Asia/Tokyo', at='12:00', approx=True,
         dates=['2026-12-18', '2027-01-22', '2027-03-18', '2027-04-28', '2027-06-11']),
    dict(ccy='AUD', name='Reserve Bank of Australia', short='RBA', country='Australia', tz='Australia/Sydney', at='14:30',
         dates=['2026-12-08', '2027-02-09', '2027-03-23', '2027-05-04', '2027-06-22', '2027-08-10', '2027-09-21', '2027-11-02', '2027-12-14']),
    dict(ccy='CAD', name='Bank of Canada', short='BoC', country='Canada', tz='America/Toronto', at='09:45',
         dates=['2026-12-09', '2027-01-27', '2027-03-03', '2027-04-28', '2027-06-02', '2027-07-21', '2027-09-08', '2027-10-27', '2027-12-08']),
    dict(ccy='CHF', name='Swiss National Bank', short='SNB', country='Switzerland', tz='Europe/Zurich', at='09:30',
         dates=['2026-12-10', '2027-03-18', '2027-06-24', '2027-09-23', '2027-12-16']),
    dict(ccy='NZD', name='Reserve Bank of New Zealand', short='RBNZ', country='New Zealand', tz='Pacific/Auckland', at='14:00',
         dates=['2026-12-09', '2027-02-10', '2027-03-17', '2027-05-05', '2027-06-16', '2027-08-04', '2027-09-15', '2027-10-27', '2027-12-08']),
]

# Starting point, checked against each bank's latest decision (December 2026). After this the engine keeps it current.
SEED = {
    'USD': dict(rate=4.00, last_decision='2026-10-28', last_change=None),
    'EUR': dict(rate=2.50, last_decision='2026-10-29', last_change=dict(date='2026-09-10', bps=25)),
    'GBP': dict(rate=4.00, last_decision='2026-11-05', last_change=dict(date='2026-11-05', bps=25)),
    'JPY': dict(rate=1.25, last_decision='2026-10-30', last_change=dict(date='2026-09-18', bps=25)),
    'AUD': dict(rate=4.85, last_decision='2026-11-03', last_change=None),
    'CAD': dict(rate=2.50, last_decision='2026-10-28', last_change=dict(date='2026-10-28', bps=25)),
    'CHF': dict(rate=0.00, last_decision='2026-09-24', last_change=dict(date='2025-06-19', bps=-25)),
    'NZD': dict(rate=2.75, last_decision='2026-10-28', last_change=None),
}
RATE_TITLE = re.compile(r'(funds rate|cash rate|policy rate|overnight rate|bank rate|refinancing rate|main refi|deposit|official cash rate|interest rate decision)', re.I)
WAT = ZoneInfo('Africa/Lagos')

def _num(s):
    m = re.search(r'-?\d+(\.\d+)?', str(s or ''))
    return float(m.group()) if m else None

def update(calendar, now, state_path, out_path):
    try:
        state = json.load(open(state_path))
    except Exception:
        state = json.loads(json.dumps(SEED))
    changed = False
    for e in calendar:
        if not RATE_TITLE.search(e['title']) or e['country'] not in state:
            continue
        if e['country'] == 'EUR' and 'deposit' not in e['title'].lower() and any('deposit' in c['title'].lower() for c in calendar if c['country'] == 'EUR'):
            continue
        a = _num(e.get('actual'))
        d = e['time'][:10]
        st = state[e['country']]
        if a is None or d <= st.get('last_decision', ''):
            continue
        bps = round((a - st['rate']) * 100)
        if bps:
            st['last_change'] = dict(date=d, bps=bps)
        st['rate'], st['last_decision'] = a, d
        changed = True
    if changed or not os.path.exists(state_path):
        os.makedirs(os.path.dirname(state_path), exist_ok=True)
        json.dump(state, open(state_path, 'w'), indent=1)
    rows = []
    today = now.date().isoformat()
    for b in BANKS:
        st = state[b['ccy']]
        upcoming = [d for d in b['dates'] if d > st['last_decision'] and d >= today]
        nxt = None
        if upcoming:
            h, mi = map(int, b['at'].split(':'))
            local = dt.datetime.fromisoformat(upcoming[0]).replace(hour=h, minute=mi, tzinfo=ZoneInfo(b['tz']))
            w = local.astimezone(WAT)
            cal = next((c for c in calendar if c['country'] == b['ccy'] and RATE_TITLE.search(c['title']) and c['date'] == w.date().isoformat()), None)
            nxt = dict(date=w.date().isoformat(), time=w.isoformat(), clock=w.strftime('%-I:%M %p'), approx=bool(b.get('approx')),
                       days=(w.date() - now.date()).days, forecast=(cal or {}).get('forecast', ''))
        r = st['rate']
        shown = f"{r - 0.25:.2f}–{r:.2f}%" if b.get('range') else f"{r:.2f}%"
        rows.append(dict(ccy=b['ccy'], name=b['name'], short=b['short'], country=b['country'], rate=r, shown=shown,
                         last_change=st.get('last_change'), last_decision=st['last_decision'], next=nxt))
    json.dump(dict(updated=now.strftime('%a %b %-d, %-I:%M %p WAT'), banks=rows), open(out_path, 'w'), indent=1)
    return rows
