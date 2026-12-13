#!/usr/bin/env python3
"""Writes plain HTML pages Google can read (the app itself runs in JavaScript, which search engines index poorly).
Regenerated on every build from the same data, so they stay current with no extra work.
Pages: /calendar/, /markets/<id>/, /central-banks/, /glossary/ + one per word, /learn/<lesson>/, /cause-and-effect/, sitemap.xml, robots.txt"""
import json, os, re, subprocess, html, datetime as dt
from zoneinfo import ZoneInfo

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SITE_DIR = os.path.join(ROOT, 'site')
URL = (os.environ.get('SITE_URL') or 'https://tradewithdera.com').rstrip('/')
NOW = dt.datetime.now(ZoneInfo('Africa/Lagos'))
E = lambda s: html.escape(str(s or ''), quote=True)
CC = {'USD': 'US', 'EUR': 'Euro area', 'GBP': 'UK', 'JPY': 'Japan', 'AUD': 'Australia', 'CAD': 'Canada', 'CHF': 'Switzerland', 'NZD': 'New Zealand', 'CNY': 'China'}
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
written = []

def content():
    js = ("global.window={};require(process.argv[1]+'/glossary.js');require(process.argv[1]+'/learn.js');"
          "console.log(JSON.stringify({g:window.GLOSSARY,l:window.LESSONS,c:window.COURSE}))")
    return json.loads(subprocess.check_output(['node', '-e', js, SITE_DIR]))

def page(path, title, desc, body, ld=None):
    canon = URL + path
    doc = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title><meta name="description" content="{E(desc)}"><link rel="canonical" href="{canon}">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{canon}"><meta property="og:type" content="article">
<meta name="theme-color" content="#050505"><link rel="icon" href="/icons/icon-192.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/seo.css?v=20261213">
{f'<script type="application/ld+json">{json.dumps(ld)}</script>' if ld else ''}
</head><body class="static">
<header class="top"><a href="/news/" class="brand"><svg class="mark" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="8"/><path d="M7 19.5h14M9 15.5l10-7"/></svg><span>Bias <em>Desk</em></span></a><a class="home-link" href="/">TradeWithDera</a>
<a class="subscribe" href="/news/?src=seo#/">Open the app</a></header>
<main class="art">{body}
<nav class="more-links" aria-label="More on Bias Desk"><a href="/calendar/">This week’s calendar</a><a href="/central-banks/">Central bank rates</a><a href="/cause-and-effect/">Cause and effect</a><a href="/glossary/">Glossary</a><a href="/learn/surprise/">Free course</a></nav>
<p class="fine">Bias Desk explains market news in plain English. Education, not financial advice. Updated {NOW:%-d %B %Y, %-I:%M %p} WAT.</p></main></body></html>"""
    out = os.path.join(SITE_DIR, path.strip('/'), 'index.html') if path.endswith('/') else os.path.join(SITE_DIR, path.strip('/'))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w').write(doc)
    written.append(path)

def build():
    week = json.load(open(os.path.join(SITE_DIR, 'data', 'week.json')))
    try:
        banks = json.load(open(os.path.join(SITE_DIR, 'data', 'banks.json')))['banks']
    except Exception:
        banks = []
    C = content()
    mk = {m['id']: m for m in week['markets']}

    # calendar
    rows = ''
    for d in week['days']:
        evs = [e for e in week['calendar'] if e['date'] == d]
        if not evs:
            continue
        day = dt.date.fromisoformat(d).strftime('%A %-d %B')
        rows += f'<h2>{day}</h2><table class="tbl"><tr><th>Time (WAT)</th><th>Release</th><th>Forecast</th><th>Previous</th><th>Actual</th></tr>'
        for e in evs:
            moves = ', '.join(f'<a href="/markets/{slug(i)}/">{E(mk[i]["name"])}</a>' for i in e['moves'] if i in mk)
            rows += (f'<tr><td>{E(e["clock"])}</td><td><b>{E(CC.get(e["country"], e["country"]))} {E(e["title"])}</b>{" <em>High impact</em>" if e["impact"] == "High" else ""}'
                     f'{f"<small>Moves {moves}</small>" if moves else ""}</td><td>{E(e["forecast"]) or "–"}</td><td>{E(e["previous"]) or "–"}</td><td>{E(e.get("actual")) or "–"}</td></tr>')
        rows += '</table>'
    page('/calendar/', f'Economic calendar this week in WAT (Nigeria time), {week["week"]}',
         f'Every market-moving release for {week["week"]} with times in WAT, forecasts and what each one moves. Free.',
         f'<h1>Economic calendar this week</h1><p class="lede2">{E(week["week"])}. All times in WAT (Nigeria, GMT+1). {E(week["big_picture"]["text"])}</p>{rows}')

    # markets
    for m in week['markets']:
        evs = ''.join(f'<tr><td>{E(e["day"])} {E(e.get("clock"))}</td><td><b>{E(e["event"])}</b>{f"<small>Forecast {E(e.get("forecast"))}</small>" if e.get("forecast") else ""}</td>'
                       f'<td>If {E(e["hot"]["label"])}: <b>{E(e["hot"]["effect"])}</b></td><td>If {E(e["soft"]["label"])}: <b>{E(e["soft"]["effect"])}</b></td></tr>' for e in m['events'])
        drv = ''.join(f'<li><b>{E(d["title"])}.</b> {E(d["why"])}</li>' for d in m['drivers'])
        title = f'{m["name"]} this week: what could move {m["full"] if m["full"] != m["name"] else m["name"]} ({week["week"]})'
        page(f'/markets/{slug(m["id"])}/', title,
             f'{m["name"]} news for {week["week"]} in plain English: the releases that could move it, what happens if they come in hot or soft, and why.',
             f'<p class="crumb"><a href="/calendar/">This week</a> › {E(m["cat"])}</p><h1>{E(m["name"])} this week</h1><p class="lede2">{E(m["story"])}</p>'
             + (f'<h2>What could move {E(m["name"])}</h2><table class="tbl"><tr><th>When (WAT)</th><th>Release</th><th>If higher</th><th>If lower</th></tr>{evs}</table>' if evs else '')
             + (f'<h2>Pressure from last week</h2><ul>{drv}</ul>' if drv else '')
             + f'<p><a class="cta" href="/news/?src=seo#/m/{m["id"]}">See {E(m["name"])} live in Bias Desk</a></p>',
             dict({'@context': 'https://schema.org', '@type': 'Article', 'headline': title, 'dateModified': NOW.isoformat(), 'author': {'@type': 'Organization', 'name': 'Bias Desk'}}))

    # central banks
    if banks:
        tr = ''.join(f'<tr><td><b>{E(b["name"])}</b><small>{E(b["country"])}, {E(b["ccy"])}</small></td><td><b>{E(b["shown"])}</b></td>'
                     f'<td>{(("Raised " if b["last_change"]["bps"] > 0 else "Cut ") + f"{abs(b["last_change"]["bps"]) / 100:.2f}% on " + dt.date.fromisoformat(b["last_change"]["date"]).strftime("%-d %b %Y")) if b.get("last_change") else "–"}</td>'
                     f'<td>{dt.date.fromisoformat(b["next"]["date"]).strftime("%-d %b %Y") + ", " + E(b["next"]["clock"]) + " WAT" if b.get("next") else "Not set"}</td></tr>' for b in banks)
        page('/central-banks/', 'Central bank interest rates today: Fed, ECB, BoE, BoJ, RBA, BoC, SNB, RBNZ',
             'Current interest rates for the eight major central banks, their last move and the next decision date in WAT. Updated automatically.',
             f'<h1>Central bank interest rates</h1><p class="lede2">Interest rates drive every currency. Higher rates usually mean a stronger currency; cuts usually weaken it. Here is where each major bank stands and when it decides next, in WAT.</p>'
             f'<table class="tbl"><tr><th>Bank</th><th>Rate</th><th>Last move</th><th>Next decision</th></tr>{tr}</table>')

    # glossary
    groups = {}
    for g in C['g']:
        groups.setdefault(g['g'], []).append(g)
        rel = ''.join(f'<a href="/glossary/{slug(x["k"])}/">{E(x["k"])}</a>' for x in groups[g['g']] if x is not g)
        others = [x for x in C['g'] if x['g'] == g['g'] and x is not g][:6]
        page(f'/glossary/{slug(g["k"])}/', f'What is {g["k"]} in trading? Meaning in plain English',
             f'{g["k"]}: {g["t"]} {g.get("ex", "")}'[:155],
             f'<p class="crumb"><a href="/glossary/">Glossary</a> › {E(g["g"])}</p><h1>What is {E(g["k"])}?</h1><p class="lede2">{E(g["t"])}</p>'
             + (f'<h2>Example</h2><p>{E(g["ex"])}</p>' if g.get('ex') else '')
             + (f'<h2>What it moves</h2><p>{E(", ".join(g["mv"]))}</p>' if g.get('mv') else '')
             + (f'<h2>Related words</h2><p class="chips2">{"".join(f"<a href=\"/glossary/{slug(x["k"])}/\">{E(x["k"])}</a>" for x in others)}</p>' if others else ''),
             {'@context': 'https://schema.org', '@type': 'DefinedTerm', 'name': g['k'], 'description': g['t'], 'inDefinedTermSet': URL + '/glossary/'})
    page('/glossary/', 'Trading glossary: market and economic terms in plain English',
         'Every trading and macro word explained simply: CPI, NFP, hawkish, dovish, bond yields, risk-off and more.',
         '<h1>Trading glossary</h1><p class="lede2">Every word you’ll see in market news, explained in plain English.</p>'
         + ''.join(f'<h2>{E(k)}</h2><ul class="gl2">' + ''.join(f'<li><a href="/glossary/{slug(x["k"])}/"><b>{E(x["k"])}</b></a> {E(x["t"])}</li>' for x in v) + '</ul>' for k, v in groups.items()))

    # cause and effect
    ch = ''.join(f'<section class="ce2"><h2>If {E(l["if"].lower())}</h2><ol>' + ''.join(f'<li>{E(s)}</li>' for s in l['steps'])
                 + f'<li><b>{E(l["then"])} usually {"rises" if l["dir"] > 0 else "falls"}</b></li></ol></section>' for l in C['l'])
    page('/cause-and-effect/', 'How news moves markets: cause and effect chains for forex, gold and indices',
         'Why hot inflation hits the Nasdaq, why a strong dollar weighs on gold, why fear lifts the yen: step-by-step chains in plain English.',
         f'<h1>How news moves markets</h1><p class="lede2">News doesn’t move a market directly. It sets off a chain. Learn a chain once and you can work out any headline like it on your own.</p>{ch}')

    # course lessons
    for n, L in enumerate(C['c']):
        ideas = ''.join(f'<h2>{E(c["h"])}</h2>' + (f'<p>{E(c["p"])}</p>' if c.get('p') else '')
                        + (f'<ol>{"".join(f"<li>{E(x)}</li>" for x in c["viz"]["chain"])}</ol>' if c.get('viz', {}).get('chain') else '')
                        + (f'<ul>{"".join(f"<li><b>{E(a)}</b> {E(b)}</li>" for a, b in c["viz"]["rows"])}</ul>' if c.get('viz', {}).get('rows') else '')
                        for c in L['cards'] if c['t'] == 'idea')
        qs = [c for c in L['cards'] if c['t'] == 'check']
        faq = ''.join(f'<details class="faq"><summary>{E(q["q"])}</summary><p><b>{E(q["o"][q["a"]])}.</b> {E(q["why"])}</p></details>' for q in qs)
        nxt = C['c'][n + 1] if n + 1 < len(C['c']) else None
        page(f'/learn/{L["id"]}/', f'{L["title"]}: explained simply for traders (lesson {n + 1} of {len(C["c"])})',
             f'Free lesson: {L["title"].lower()}, explained in plain English with examples. Part of a {len(C["c"])}-lesson course on reading market news.',
             f'<p class="crumb">Free course › Lesson {n + 1} of {len(C["c"])}</p><h1>{E(L["title"])}</h1>{ideas}'
             + (f'<h2>Check yourself</h2>{faq}' if faq else '')
             + f'<p><a class="cta" href="/news/?src=seo#/lesson/{L["id"]}">Take this lesson interactively</a></p>'
             + (f'<p>Next: <a href="/learn/{nxt["id"]}/">{E(nxt["title"])}</a></p>' if nxt else ''),
             {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q['q'], 'acceptedAnswer': {'@type': 'Answer', 'text': f'{q["o"][q["a"]]}. {q["why"]}'}} for q in qs]} if qs else None)

    # sitemap + robots
    urls = ['/', '/news/'] + written
    sm = ''.join(f'<url><loc>{URL}{u}</loc><lastmod>{NOW.date().isoformat()}</lastmod><changefreq>{"daily" if u in ("/", "/news/", "/calendar/", "/central-banks/") or u.startswith("/markets/") else "monthly"}</changefreq></url>' for u in urls)
    open(os.path.join(SITE_DIR, 'sitemap.xml'), 'w').write(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{sm}</urlset>')
    open(os.path.join(SITE_DIR, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: {URL}/sitemap.xml\n')
    print('seo pages:', len(written))

if __name__ == '__main__':
    build()
