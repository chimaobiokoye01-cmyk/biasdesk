#!/usr/bin/env python3
"""Sunday email: builds the week-ahead email from site/data/week.json and sends it to the Brevo list as a campaign.
Env: BREVO_API_KEY, BREVO_LIST_ID, SENDER_EMAIL (verified in Brevo), SITE_URL."""
import json, os, urllib.request, html
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
w = json.load(open(os.path.join(ROOT, 'site', 'data', 'week.json')))
SITE = (os.environ.get('SITE_URL') or 'https://tradewithdera.com').rstrip('/')
E = html.escape
def color(e): return '#0E8A4F' if 'ull' in e else '#D12F2A' if 'ear' in e else '#545B68'
picks = ['US100', 'XAUUSD', 'EURUSD', 'BTC', 'USOIL']
blocks = []
for m in w['markets']:
    if m['id'] not in picks: continue
    ev = max(m['events'], key=lambda e: e['strength']) if m['events'] else None
    body = (f"<b>{E(ev['event'])}</b> · {E(ev['day'])} {E(ev.get('clock') or '')}<br>"
            f"If {E(ev['hot']['label'])}: <b style='color:{color(ev['hot']['effect'])}'>{E(ev['hot']['effect'])}</b><br>"
            f"If {E(ev['soft']['label'])}: <b style='color:{color(ev['soft']['effect'])}'>{E(ev['soft']['effect'])}</b>") if ev else E(m['oneliner'])
    blocks.append(f"<tr><td style='padding:16px 20px;border-bottom:1px solid #eee'><div style='font:800 18px Arial'>{E(m['name'])}</div>"
                  f"<div style='font:15px/1.5 Arial;color:#333;margin-top:4px'>{body}</div>"
                  f"<a href='{SITE}/news/?src=email#/m/{m['id']}' style='font:600 14px Arial;color:#0A64F0'>Read the full story →</a></td></tr>")
chips = ''.join(f"<div style='font:14px Arial;color:#fff;margin-top:4px'>• <b>{E(c['when'])} WAT</b> · {E(c['label'])}</div>" for c in w['big_picture']['chips'])
doc = f"""<div style='background:#F2F4F8;padding:24px 0'><table width='100%' style='max-width:560px;margin:0 auto;background:#fff;border-radius:18px;overflow:hidden;border-collapse:collapse'>
<tr><td style='padding:22px 20px;background:linear-gradient(135deg,#2A6BFF,#8A4BF0);background-color:#5B4BFF'>
<div style='font:700 12px Arial;color:rgba(255,255,255,.8);letter-spacing:1px'>THE WEEK AHEAD · {E(w['week']).upper()}</div>
<div style='font:16px/1.5 Arial;color:#fff;margin-top:8px'>{E(w['big_picture']['text'])}</div>{chips}</td></tr>
{''.join(blocks)}
<tr><td style='padding:20px;text-align:center'><a href='{SITE}/news/?src=email' style='display:inline-block;background:#0B0D12;color:#fff;font:700 15px Arial;padding:13px 22px;border-radius:12px;text-decoration:none'>See all markets</a>
<div style='font:12px Arial;color:#888;margin-top:16px'>Education, not financial advice. <a href='{{{{ unsubscribe }}}}' style='color:#888'>Unsubscribe</a></div></td></tr></table></div>"""
key, lst = os.environ.get('BREVO_API_KEY'), os.environ.get('BREVO_LIST_ID')
if not key or not lst:
    open(os.path.join(ROOT, 'email_preview.html'), 'w').write(doc); print('No Brevo key: wrote email_preview.html'); raise SystemExit
def call(path, data=None, method='POST'):
    req = urllib.request.Request('https://api.brevo.com/v3' + path, data=json.dumps(data).encode() if data else None, method=method,
                                 headers={'api-key': key, 'Content-Type': 'application/json', 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=40) as r:
        t = r.read(); return json.loads(t) if t else {}
camp = call('/emailCampaigns', {'name': f"Week ahead {w['monday']}", 'subject': f"The week ahead: {w['big_picture']['chips'][0]['label'] if w['big_picture']['chips'] else 'markets'} and more",
            'sender': {'name': 'Bias Desk', 'email': os.environ['SENDER_EMAIL']}, 'htmlContent': doc, 'recipients': {'listIds': [int(lst)]}})
call(f"/emailCampaigns/{camp['id']}/sendNow")
print('sent campaign', camp['id'])
