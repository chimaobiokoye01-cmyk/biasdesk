"""Turns calendar events into plain-English 'if this, then that' scenarios for each market.
No forecasting: every line is conditional on what the data turns out to be."""
import re
from config import BANKS, COUNTRY

def classify(title):
    t = title.lower()
    if any(k in t for k in ('speaks', 'press conference', 'statement', 'minutes', 'testifies', 'projections', 'assessment')):
        return 'tone'
    if re.search(r'(funds rate|cash rate|policy rate|overnight rate|bank rate|refinancing rate|deposit facility|interest rate decision|official cash rate)', t):
        return 'rate'
    if any(k in t for k in ('cpi', 'pce', 'ppi', 'inflation', 'hicp')):
        return 'inflation'
    if 'unemployment' in t or 'jobless' in t or 'claimant' in t:
        return 'jobs_inv'
    if any(k in t for k in ('non-farm', 'employment change', 'payrolls', 'jolts', 'average hourly', 'wage')):
        return 'jobs'
    if any(k in t for k in ('gdp', 'retail sales', 'pmi', 'ism', 'industrial production', 'durable')):
        return 'growth'
    if 'crude oil inventories' in t:
        return 'oil_inv'
    return 'other'

PLAIN = {
    'inflation': ('hotter than expected', 'softer than expected'),
    'rate': ('higher than forecast', 'lower than forecast'),
    'jobs': ('stronger than expected', 'weaker than expected'),
    'jobs_inv': ('better than expected (fewer jobless)', 'worse than expected (more jobless)'),
    'growth': ('stronger than expected', 'weaker than expected'),
    'tone': ('hawkish (tough on inflation)', 'dovish (open to easier policy)'),
    'oil_inv': ('a bigger stock draw', 'a bigger stock build'),
}

def ccy_effect(kind):
    """'hot' outcome -> effect on that country's currency (+1 stronger)."""
    return {'inflation': 1, 'rate': 1, 'jobs': 1, 'jobs_inv': 1, 'growth': 1, 'tone': 1}.get(kind, 0)

def market_effect(m, ev_ccy, kind):
    """Effect of a 'hot' outcome on market m. +1 bullish, -1 bearish, 0 none, fractions = weaker."""
    if kind == 'oil_inv':
        return 1.0 if m.get('oil') else 0
    ce = ccy_effect(kind)
    if not ce:
        return 0
    if m['cat'] == 'Currencies':
        if ev_ccy == m['base']:
            return ce
        if ev_ccy == m['quote']:
            return -ce
        return 0
    if ev_ccy != m.get('ccy') and not (ev_ccy == 'USD' and m['cat'] in ('Indices', 'Crypto', 'Commodities', 'Stocks')):
        return 0
    weight = 1.0 if ev_ccy == m.get('ccy') else 0.5          # US data still matters for the DAX, at half strength
    rs = m.get('rate_sens', 1.0)
    if m.get('gold'):
        # tighter policy / strong US data -> higher yields and dollar -> weighs on gold
        e = {'inflation': -1, 'rate': -1, 'tone': -1, 'jobs': -1, 'jobs_inv': -1, 'growth': -0.5}[kind]
        return e * weight
    if m.get('oil'):
        e = {'inflation': -0.3, 'rate': -0.5, 'tone': -0.3, 'jobs': 0.3, 'jobs_inv': 0.3, 'growth': 0.7}[kind]
        return e * weight
    # stocks, indices, crypto: tighter policy is bad, stronger growth is mildly good
    e = {'inflation': -1, 'rate': -1, 'tone': -1, 'jobs': -0.5, 'jobs_inv': -0.3, 'growth': 0.4}[kind]
    return e * rs * weight / max(rs, 1)  # normalise to [-1, 1]

def word(v):
    if v >= 0.45: return 'Bullish'
    if v <= -0.45: return 'Bearish'
    if v > 0.1: return 'Mildly bullish'
    if v < -0.1: return 'Mildly bearish'
    return 'Little effect'

def why_line(m, ev_ccy, kind, hot):
    """One short reason, in plain English, for the hot (hot=True) or soft case."""
    bank = BANKS.get(ev_ccy, 'the central bank')
    tighter = (kind in ('inflation', 'rate', 'tone', 'jobs', 'jobs_inv')) == hot
    if m['cat'] == 'Currencies':
        side = ev_ccy
        return f"{'Strengthens' if hot else 'Weakens'} the {side}: {bank} looks {'tougher' if hot else 'softer'} on rates."
    if kind == 'growth':
        return 'A stronger economy supports profits.' if hot else 'A weaker economy hurts profits.'
    if m.get('gold'):
        return ('Higher yields and a stronger dollar make gold less attractive.' if tighter
                else 'Lower yields and a softer dollar help gold.')
    if m.get('oil'):
        if kind == 'oil_inv':
            return 'Falling US stockpiles mean tighter supply.' if hot else 'Rising stockpiles mean more supply than needed.'
        return 'Tighter policy slows demand for fuel.' if tighter else 'Easier policy supports demand.'
    if m['cat'] == 'Crypto':
        return 'Tighter money drains appetite for risky assets.' if tighter else 'Easier money brings buyers back to risk.'
    return (f"Raises the odds {bank} keeps rates high, which hits {'tech' if m.get('rate_sens', 1) > 1.1 else 'stocks'} hardest."
            if tighter else f"Eases pressure on {bank} to keep rates high, which helps stocks.")

def scenario(m, ev):
    kind = classify(ev['title'])
    if kind == 'other':
        return None
    eff = market_effect(m, ev['country'], kind)
    if abs(eff) < 0.1:
        return None
    hot_w, soft_w = PLAIN.get(kind, ('stronger than expected', 'weaker than expected'))
    return dict(kind=kind, strength=abs(eff) * (0.45 if kind == 'tone' else 1),
                hot=dict(label=hot_w, effect=word(eff), why=why_line(m, ev['country'], kind, True)),
                soft=dict(label=soft_w, effect=word(-eff), why=why_line(m, ev['country'], kind, False)))

def surprise(ev):
    """After release: +1 hot, -1 soft, 0 in line, None unknown."""
    a, f = ev.get('actual'), ev.get('forecast')
    def num(x):
        if x in (None, ''):
            return None
        s = str(x).replace('%', '').replace('K', 'e3').replace('M', 'e6').replace('B', 'e9').replace('T', 'e12').replace('<', '')
        try:
            return float(s)
        except ValueError:
            return None
    a, f = num(a), num(f)
    if a is None or f is None:
        return None
    if abs(a - f) < 1e-9:
        return 0
    hot = 1 if a > f else -1
    if classify(ev['title']) == 'oil_inv':
        return -hot
    return -hot if classify(ev['title']) == 'jobs_inv' and ('unemployment' in ev['title'].lower() or 'claims' in ev['title'].lower()) else hot
