// Auto-updater: visits official exam websites listed in data/sources.json, finds links
// that look like admit cards, results or answer keys, and adds new ones to the data files.
// Links that look like new recruitment notices go to data/leads.json for an editor to write up.
// Runs on GitHub Actions on a schedule. No dependencies (Node 20+).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (f) => path.join(ROOT, 'data', f);
const load = (f) => (fs.existsSync(P(f)) ? JSON.parse(fs.readFileSync(P(f), 'utf8')) : []);
const save = (f, d) => fs.writeFileSync(P(f), JSON.stringify(d, null, 2) + '\n');

const sources = load('sources.json');
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const MAX_ITEMS = 400;

const RULES = [
  { file: 'answer-keys.json', re: /answer\s*key|response\s*sheet|उत्तर\s*कुंजी/i },
  { file: 'admit-cards.json', re: /admit\s*card|hall\s*ticket|call\s*letter|e-?admit|प्रवेश\s*पत्र|एडमिट/i },
  { file: 'results.json', re: /\bresult|merit\s*list|select(ed|ion)\s*list|final\s*list|marks|cut[\s-]*off|परिणाम|रिजल्ट/i },
  { file: 'leads.json', re: /recruitment|vacanc|notification|advertisement|advt|apply\s*online|भर्ती|विज्ञापन/i },
];
const SKIP = /archive|tender|rti|login|faq|contact|sitemap|screen\s*reader|feedback|^home$|^click\s*here$|^more$|^view$|^download$/i;

const decode = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

async function fetchText(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; SarkariSetuBot/1.0)', accept: 'text/html,*/*' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { html: await res.text(), finalUrl: res.url };
  } finally { clearTimeout(timer); }
}

function extractLinks(html, baseUrl) {
  const out = [];
  const re = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const text = decode(m[2]);
    if (text.length < 12 || text.length > 220 || SKIP.test(text)) continue;
    let href;
    try { href = new URL(m[1].trim(), baseUrl).href; } catch { continue; }
    if (!/^https?:/.test(href)) continue;
    out.push({ text, href });
  }
  return out;
}

const store = Object.fromEntries(RULES.map((r) => [r.file, load(r.file)]));
// crawl-state.json remembers every URL already seen, and which sites have had their first visit.
// On a site's first visit we only record its existing links, so old items don't appear as "new".
const state = fs.existsSync(P('crawl-state.json')) ? JSON.parse(fs.readFileSync(P('crawl-state.json'), 'utf8')) : { baselined: {}, known: [] };
const known = new Set([...state.known, ...RULES.flatMap((r) => store[r.file].map((i) => i.url))]);
let added = 0;
const report = [];

for (const src of sources) {
  try {
    const { html, finalUrl } = await fetchText(src.url);
    const links = extractLinks(html, finalUrl);
    const firstVisit = !state.baselined[src.url];
    let n = 0;
    for (const { text, href } of links) {
      const rule = RULES.find((r) => r.re.test(text));
      if (!rule || known.has(href)) continue;
      known.add(href);
      if (firstVisit) continue;
      store[rule.file].unshift({ id: Buffer.from(href).toString('base64url').slice(-24), title: text, org: src.org, url: href, date: today, auto: true });
      n++;
    }
    added += n;
    state.baselined[src.url] = today;
    report.push(`OK   ${src.org}: ${links.length} links, ${firstVisit ? 'first visit – existing links recorded' : n + ' new'}`);
  } catch (e) {
    report.push(`FAIL ${src.org}: ${e.name === 'AbortError' ? 'timeout' : e.message}`);
  }
}

// Keep lists short and newest-first.
for (const r of RULES) save(r.file, store[r.file].slice(0, MAX_ITEMS));
state.known = [...known].slice(-20000);
save('crawl-state.json', state);
console.log(report.join('\n'));
console.log(`\nAdded ${added} new links on ${today}.`);
