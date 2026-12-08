# Bias Desk: deploy to news.agentboo.app (all free)

## What's in here
- `site/`: the website (plain HTML/CSS/JS) plus `site/functions/api/*` (sign-ups, visit tracking, stats, CSV export)
- `site/data/`: `week.json` and `recap.json`, rebuilt automatically
- `engine/`: Python that builds the data (Forex Factory calendar, FRED, Nasdaq earnings, Yahoo prices)
- `.github/workflows/update.yml`: runs the engine every Sunday at 7pm WAT, after each US close, and Friday night for the recap, then sends the Sunday email
- `schema.sql`: database tables

## 1. GitHub (5 min)
1. Create a new **private** repo, e.g. `bias-desk`, and upload everything in this folder.
2. Repo → Settings → Secrets and variables → Actions:
   - Variables: `SITE_URL` = `https://news.agentboo.app`, `BREVO_LIST_ID`, `SENDER_EMAIL`
   - Secrets: `BREVO_API_KEY`, and optional `GEMINI_API_KEY` (free key at aistudio.google.com, it polishes wording)
3. Actions tab → "Update Bias Desk" → Run workflow once to test.

## 2. Cloudflare Pages (10 min)
1. dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git → pick the repo.
2. Build command: *(none)*. Output directory: `site`.
3. Storage & Databases → D1 → Create `bias-desk` → Console → paste `schema.sql` → Execute.
4. Pages project → Settings → Bindings → add D1, name `DB`, database `bias-desk`.
5. Settings → Variables and secrets → add `ADMIN_KEY` (any long password), plus `BREVO_API_KEY` and `BREVO_LIST_ID` so sign-ups go straight into Brevo.
6. Custom domains → add `news.agentboo.app`. Cloudflare shows a CNAME record. Add it where agentboo.app's DNS lives (automatic if it's already on Cloudflare).
7. Analytics → Web Analytics → enable for the site (free page views and countries).

## 3. Brevo (5 min)
1. Free account at brevo.com (300 emails/day).
2. Verify your sender email. Contacts → Lists → create "Bias Desk", note its ID.
3. SMTP & API → create an API key.

## Tracking where visitors come from
Add `?src=` to every link you post:
- TikTok bio: `https://news.agentboo.app/?src=tiktok`
- X: `?src=x` · Telegram: `?src=telegram` · WhatsApp: `?src=whatsapp` · YouTube: `?src=yt`
- The Sunday email and share links tag themselves (`src=email`, `src=share`).

See it at `https://news.agentboo.app/#/admin` and enter your ADMIN_KEY: visits and sign-ups by source, top referrers, and a CSV download of emails.

## Results after a release (automatic)
Every 20 minutes on weekdays the site checks for new results by itself:
- US data (CPI, core CPI, PPI, PCE, NFP, unemployment, wages, retail sales, jobless claims, GDP, Fed rate) comes straight from FRED, minutes after release.
- Rate decisions from the other central banks (ECB, BoE, BoJ, RBA, BoC, SNB, RBNZ) are read from the news headlines.
It only republishes when a new result is found. Other releases without an automatic source just show no "What happened" box. Nothing breaks and there is no gap.
Optional manual override, if you ever want it:
```
curl -X POST https://YOUR-SITE/api/actuals -H "Authorization: Bearer ADMIN_KEY" \
  -d '{"key":"USD|Core CPI m/m|2026-12-10","actual":"0.3%"}'
```


## Alerts (web notifications)
People tap the bell, pick their markets, and get a heads-up ~30–50 minutes before each big release plus the result when it lands. Hands-free once set up:
1. Cloudflare Pages → Settings → Variables: add `VAPID_PUBLIC_KEY` (from the keys file I sent you).
2. GitHub → Settings → Secrets: add `VAPID_PRIVATE_KEY` (same keys file) and `ADMIN_KEY` (the same value you set in Cloudflare).
3. Run `schema.sql` again in the D1 console (it only adds the new tables).
On iPhone, alerts work after the visitor adds Bias Desk to their home screen; the bell explains this to them.

## Keep the automation free
The schedule runs every 20 minutes. Make the GitHub repo **public** (Settings → General → Change visibility): public repos get unlimited free automation minutes, and nothing secret lives in the code (keys stay in Settings).

## Google traffic
Every build also writes plain pages Google can read: `/calendar/`, `/markets/<market>/`, `/central-banks/`, `/glossary/<word>/`, `/learn/<lesson>/`, `/cause-and-effect/`, plus `sitemap.xml`.
One-time: open Google Search Console, add your site, and submit `https://YOUR-SITE/sitemap.xml`. After that it's automatic.

## Central bank meeting dates
The bank table updates rates by itself. Meeting dates come from each bank's published schedule in `engine/banks.py`; add the next year's dates once a year (banks publish them months ahead).

## Trader positioning ("What traders are buying")
- Bitcoin and Ethereum work with no setup (OKX public data).
- Forex pairs, gold, silver, oil and indices come from Myfxbook's free Community Outlook. Make a free account at myfxbook.com, then add your login as `MYFXBOOK_EMAIL` and `MYFXBOOK_PASSWORD` in **both** Cloudflare (Settings → Variables) and GitHub (Settings → Secrets). Refreshes every 30 minutes on its own.
- No free source covers individual stocks, so stocks show no positioning.

## Change markets
Edit `engine/config.py`. Glossary and lessons are in `site/glossary.js`.
