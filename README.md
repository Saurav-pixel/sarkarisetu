# SarkariSetu – Government Jobs, Admit Card & Result (India)

A fast, free website listing Indian government jobs in English, Hindi and regional languages.
Hosted free on **GitHub Pages**. No server and no database: everything is built from the JSON files in `data/`.

## What updates automatically
Every 4 hours a GitHub Action (`.github/workflows/site.yml`):
1. Visits the official websites in `data/sources.json` and adds new **admit cards, results and answer keys** (links go to the official page).
2. Saves links that look like new **recruitment notices** to `data/leads.json` (not shown on the site) so an editor can write them up properly.
3. Rebuilds the site, so "days left", "closing soon" and "closed" stay correct, and publishes it.

Full job posts (vacancies, age limit, fee, syllabus, translations) are written by an editor: you, or Claude in a scheduled session, using `docs/job-template.json`. See `docs/ADDING_JOBS.md`.

## One-time setup (about 15 minutes, all free)
1. Create a free account at github.com.
2. Create a **public** repository named `sarkarisetu` and upload this folder (or let Claude push it once GitHub is connected).
3. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. **Actions** tab → "Update & publish site" → **Run workflow**. After 1–2 minutes the site is live at
   `https://YOUR-USERNAME.github.io/sarkarisetu/`.
5. Edit `site.config.json`: set `siteUrl` and `contactEmail`.

## Google Search (SEO)
1. Open Google Search Console → Add property → URL prefix → your site URL.
2. Choose "HTML tag", copy only the `content="..."` value into `googleSiteVerification` in `site.config.json`, and commit.
3. Click Verify, then **Sitemaps** → submit `sitemap.xml`.
Built in: page titles and descriptions, canonical and Hindi/English `hreflang` tags, **JobPosting structured data** (to appear in Google's job search), breadcrumbs, sitemap, RSS feed, robots.txt, fast pages with no web fonts.

## Earning with AdSense
- AdSense does **not** accept `github.io` addresses. Buy your own domain (a `.in` costs about ₹500–900 a year), then:
  add a file `static/CNAME` containing just the domain (e.g. `sarkarisetu.in`), set it under Settings → Pages → Custom domain, and point the domain's DNS to GitHub Pages as GitHub explains on that page. Update `siteUrl`.
- Apply for AdSense once the site has 30+ original, useful job posts and some daily visitors.
- After approval, put your publisher ID (`ca-pub-…`) in `adsenseClient`. Auto ads and `ads.txt` switch on automatically.
- About, Contact, Privacy Policy, Disclaimer and Terms pages (which AdSense requires) are already included.

## Run it on your computer (optional)
Install Node.js 20+, then:
```bash
node scripts/build.mjs
```
The site is written to `dist/`.
