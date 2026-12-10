// Static site generator for SarkariSetu. No dependencies: run `node scripts/build.mjs`.
// Reads data/*.json and writes the complete website into dist/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'dist');
const readJSON = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

const cfg = readJSON('site.config.json');
if (process.env.SITE_URL) cfg.siteUrl = process.env.SITE_URL;
cfg.siteUrl = cfg.siteUrl.replace(/\/$/, '');
const BASE = new URL(cfg.siteUrl + '/').pathname.replace(/\/$/, ''); // e.g. "/sarkarisetu" or ""
const tax = readJSON('data/taxonomy.json');
const admitCards = readJSON('data/admit-cards.json');
const results = readJSON('data/results.json');
const answerKeys = readJSON('data/answer-keys.json');

// ---------- dates (India time) ----------
const todayISO = new Date().toLocaleDateString('en-CA', { timeZone: cfg.timezone });
const TODAY = new Date(todayISO + 'T00:00:00Z');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_HI = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
function fmtDate(iso, lang = 'en') {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return lang === 'hi' ? `${d} ${MONTHS_HI[m - 1]} ${y}` : `${d} ${MONTHS[m - 1]} ${y}`;
}
const daysLeft = (iso) => Math.round((new Date(iso + 'T00:00:00Z') - TODAY) / 86400000);

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const url = (p) => `${BASE}${p}`; // site-relative link
const abs = (p) => `${cfg.siteUrl}${p}`; // absolute URL for canonical/sitemap
const num = (n) => Number(n).toLocaleString('en-IN');
function write(rel, content) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
const sitemap = [];

// ---------- UI strings ----------
const T = {
  en: {
    home: 'Home', latestJobs: 'Latest Jobs', admit: 'Admit Card', result: 'Result', answerKey: 'Answer Key',
    allJobs: 'All Jobs', byQual: 'Jobs by Qualification', byState: 'Jobs by State', byBranch: 'Jobs by Branch / Subject',
    lastDate: 'Last date', posts: 'Posts', closingSoon: 'Closing soon', open: 'Apply now', closed: 'Closed', upcoming: 'Upcoming',
    daysLeft: (n) => (n === 0 ? 'Last day today' : n === 1 ? '1 day left' : `${n} days left`),
    ad: 'Recruitment Advertisement', dates: 'Important Dates', fee: 'Application Fee', age: 'Age Limit',
    vacancy: 'Vacancy Details', eligibility: 'Eligibility', selection: 'Selection Process', syllabus: 'Syllabus & Exam Pattern',
    links: 'Important Links', salary: 'Pay Scale', howApply: 'How to Apply', related: 'Related Jobs',
    applyOnline: 'Apply Online', notification: 'Official Notification (PDF)', syllabusPdf: 'Syllabus (PDF)', officialSite: 'Official Website',
    notifOnSite: 'Notification PDF is published on the official website', category: 'Category', amount: 'Fee', relax: 'Age relaxation',
    years: 'years', minAge: 'Minimum age', maxAge: 'Maximum age', asOn: 'Age as on', total: 'Total', post: 'Post', count: 'Vacancies',
    verify: 'Please verify', verifyText: 'We take care to be accurate, but always confirm every detail in the official notification before applying.',
    org: 'Organisation', advt: 'Advt. No.', qual: 'Qualification', state: 'Location', updated: 'Updated',
    search: 'Search jobs, e.g. railway, JE, graduate…', viewAll: 'View all', noItems: 'Nothing here yet. This list updates automatically.',
    autoNote: 'This list is updated automatically from official websites several times a day. Each link opens the official page.',
    readIn: 'Read in', switchLang: 'हिंदी में पढ़ें', centralJobs: 'Central Government jobs (open to all states)',
    status: 'Status', released: 'Released', expected: 'Expected soon', found: 'Found on',
    jobType: 'Job type', govt: 'Employer type', byType: 'Jobs by Type', central: 'Central Govt Jobs', stateJobs: 'State Govt Jobs',
    noStateJobs: (s) => `No ${s} state government job is listed right now. Central government jobs below are open to candidates from every state.`,
    howSteps: ['Read the official notification carefully and check eligibility.', 'Register / log in on the official application portal.', 'Fill in the form, upload photo, signature and documents.', 'Pay the application fee (if applicable).', 'Submit and keep a printout / PDF of the confirmation page.'],
  },
  hi: {
    home: 'होम', latestJobs: 'नवीनतम नौकरियां', admit: 'एडमिट कार्ड', result: 'रिजल्ट', answerKey: 'आंसर की',
    allJobs: 'सभी नौकरियां', byQual: 'योग्यता के अनुसार नौकरियां', byState: 'राज्य के अनुसार नौकरियां', byBranch: 'शाखा / विषय के अनुसार नौकरियां',
    lastDate: 'अंतिम तिथि', posts: 'पद', closingSoon: 'जल्द बंद', open: 'अभी आवेदन करें', closed: 'बंद', upcoming: 'आगामी',
    daysLeft: (n) => (n === 0 ? 'आज अंतिम दिन' : `${n} दिन शेष`),
    ad: 'भर्ती विज्ञापन', dates: 'महत्वपूर्ण तिथियां', fee: 'आवेदन शुल्क', age: 'आयु सीमा',
    vacancy: 'रिक्ति विवरण', eligibility: 'पात्रता', selection: 'चयन प्रक्रिया', syllabus: 'पाठ्यक्रम एवं परीक्षा पैटर्न',
    links: 'महत्वपूर्ण लिंक', salary: 'वेतनमान', howApply: 'आवेदन कैसे करें', related: 'संबंधित नौकरियां',
    applyOnline: 'ऑनलाइन आवेदन', notification: 'आधिकारिक अधिसूचना (PDF)', syllabusPdf: 'पाठ्यक्रम (PDF)', officialSite: 'आधिकारिक वेबसाइट',
    notifOnSite: 'अधिसूचना PDF आधिकारिक वेबसाइट पर उपलब्ध है', category: 'वर्ग', amount: 'शुल्क', relax: 'आयु में छूट',
    years: 'वर्ष', minAge: 'न्यूनतम आयु', maxAge: 'अधिकतम आयु', asOn: 'आयु की गणना', total: 'कुल', post: 'पद का नाम', count: 'रिक्तियां',
    verify: 'कृपया पुष्टि करें', verifyText: 'हम सटीक जानकारी देने का प्रयास करते हैं, फिर भी आवेदन से पहले आधिकारिक अधिसूचना में हर विवरण की पुष्टि अवश्य करें।',
    org: 'संगठन', advt: 'विज्ञापन सं.', qual: 'योग्यता', state: 'स्थान', updated: 'अपडेट',
    search: 'नौकरी खोजें, जैसे रेलवे, JE, स्नातक…', viewAll: 'सभी देखें', noItems: 'अभी कुछ नहीं है। यह सूची अपने आप अपडेट होती है।',
    autoNote: 'यह सूची आधिकारिक वेबसाइटों से दिन में कई बार अपने आप अपडेट होती है। हर लिंक आधिकारिक पेज खोलता है।',
    readIn: 'पढ़ें', switchLang: 'Read in English', centralJobs: 'केंद्र सरकार की नौकरियां (सभी राज्यों के लिए)',
    status: 'स्थिति', released: 'जारी', expected: 'जल्द जारी होगा', found: 'तिथि',
    jobType: 'नौकरी का प्रकार', govt: 'नियोक्ता', byType: 'प्रकार के अनुसार नौकरियां', central: 'केंद्र सरकार की नौकरियां', stateJobs: 'राज्य सरकार की नौकरियां',
    noStateJobs: (s) => `अभी ${s} राज्य सरकार की कोई नौकरी सूचीबद्ध नहीं है। नीचे दी गई केंद्र सरकार की नौकरियां सभी राज्यों के उम्मीदवारों के लिए हैं।`,
    howSteps: ['आधिकारिक अधिसूचना ध्यान से पढ़ें और पात्रता जांचें।', 'आधिकारिक आवेदन पोर्टल पर पंजीकरण / लॉगिन करें।', 'फॉर्म भरें, फोटो, हस्ताक्षर और दस्तावेज़ अपलोड करें।', 'आवेदन शुल्क का भुगतान करें (यदि लागू हो)।', 'सबमिट करें और पुष्टि पेज का प्रिंट / PDF रखें।'],
  },
};

// ---------- load & enrich jobs ----------
const jobs = fs.readdirSync(path.join(ROOT, 'data/jobs'))
  .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
  .map((f) => readJSON(`data/jobs/${f}`))
  .map((j) => {
    const dl = j.lastDate ? daysLeft(j.lastDate) : null;
    const notStarted = j.startDate && daysLeft(j.startDate) > 0;
    j.status = dl !== null && dl < 0 ? 'closed' : notStarted ? 'upcoming' : 'open';
    j.jobType ||= 'permanent';
    j.govt ||= j.state === 'all-india' ? 'central' : 'state';
    j.dates ||= []; j.eligibility ||= { en: [] }; j.selection ||= { en: [] }; j.branches ||= []; j.qualifications ||= [];
    j.daysLeft = dl;
    return j;
  })
  .sort((a, b) => {
    // open first (nearest deadline first), then upcoming, then closed (latest first)
    const rank = { open: 0, upcoming: 1, closed: 2 };
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
    if (a.status === 'closed') return b.lastDate.localeCompare(a.lastDate);
    return (a.lastDate || '9999').localeCompare(b.lastDate || '9999');
  });
const latestFirst = [...jobs].sort((a, b) => (b.postedOn || '').localeCompare(a.postedOn || ''));
const jobPath = (j, lang = 'en') => (lang === 'hi' ? `/hi/job/${j.slug}/` : `/job/${j.slug}/`);
const label = (group, key, lang = 'en') => tax[group]?.[key]?.[lang] || tax[group]?.[key]?.en || key;

// ---------- layout ----------
const CSS_VERSION = Date.now().toString(36);
function layout({ lang = 'en', title, description, pathName, body, alternates = null, jsonld = [], noindex = false, ogType = 'website' }) {
  const t = T[lang];
  const home = lang === 'hi' ? '/hi/' : '/';
  const otherLang = alternates ? (lang === 'hi' ? alternates.en : alternates.hi) : null;
  const fullTitle = title.includes(cfg.name) ? title : `${title} | ${cfg.name}`;
  const hreflang = alternates
    ? `<link rel="alternate" hreflang="en-IN" href="${abs(alternates.en)}">
<link rel="alternate" hreflang="hi-IN" href="${abs(alternates.hi)}">
<link rel="alternate" hreflang="x-default" href="${abs(alternates.en)}">`
    : '';
  const ads = cfg.adsenseClient
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(cfg.adsenseClient)}" crossorigin="anonymous"></script>`
    : '';
  const verify = cfg.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(cfg.googleSiteVerification)}">` : '';
  if (!noindex) sitemap.push({ loc: pathName, lastmod: todayISO });
  return `<!DOCTYPE html>
<html lang="${lang === 'hi' ? 'hi-IN' : 'en-IN'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${abs(pathName)}">
${hreflang}
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(cfg.name)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${abs(pathName)}">
<meta property="og:locale" content="${lang === 'hi' ? 'hi_IN' : 'en_IN'}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${url('/favicon.svg')}" type="image/svg+xml">
<link rel="stylesheet" href="${url('/style.css')}?v=${CSS_VERSION}">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.name)}" href="${url('/feed.xml')}">
${verify}
${ads}
${jsonld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<header class="top">
  <div class="wrap bar">
    <a class="logo" href="${url(home)}">${esc(cfg.name)}</a>
    <nav>
      <a href="${url(lang === 'hi' ? '/hi/jobs/' : '/jobs/')}">${t.latestJobs}</a>
      <a href="${url('/central-govt-jobs/')}">${lang === 'hi' ? 'केंद्र' : 'Central'}</a>
      <a href="${url('/state-govt-jobs/')}">${lang === 'hi' ? 'राज्य' : 'State'}</a>
      <a href="${url('/admit-card/')}">${t.admit}</a>
      <a href="${url('/result/')}">${t.result}</a>
      ${otherLang ? `<a class="lang" href="${url(otherLang)}" hreflang="${lang === 'hi' ? 'en' : 'hi'}">${t.switchLang}</a>` : ''}
    </nav>
  </div>
</header>
<main class="wrap">
${body}
</main>
<footer class="foot">
  <div class="wrap">
    <p><strong>${esc(cfg.name)}</strong> — ${esc(lang === 'hi' ? cfg.taglineHi : cfg.tagline)}</p>
    <p class="small">${lang === 'hi' ? 'यह एक निजी सूचना वेबसाइट है, किसी सरकारी संस्था से संबद्ध नहीं।' : 'An independent information website. Not affiliated with any government body.'}</p>
    <p class="small links">
      <a href="${url('/about/')}">About</a> · <a href="${url('/contact/')}">Contact</a> ·
      <a href="${url('/privacy-policy/')}">Privacy Policy</a> · <a href="${url('/disclaimer/')}">Disclaimer</a> ·
      <a href="${url('/terms/')}">Terms</a> · <a href="${url('/feed.xml')}">RSS</a> · <a href="${url('/hi/')}">हिंदी</a>
    </p>
  </div>
</footer>
</body>
</html>`;
}

const adSlot = () => (cfg.adsenseClient ? '<div class="ad-slot" aria-hidden="true"></div>' : '');

function statusBadge(j, lang) {
  const t = T[lang];
  if (j.status === 'closed') return `<span class="badge closed">${t.closed}</span>`;
  if (j.status === 'upcoming') return `<span class="badge upcoming">${t.upcoming}</span>`;
  const soon = j.daysLeft !== null && j.daysLeft <= 7;
  return `<span class="badge ${soon ? 'soon' : 'open'}">${j.daysLeft !== null ? t.daysLeft(j.daysLeft) : t.open}</span>`;
}

function jobCard(j, lang = 'en') {
  const t = T[lang];
  return `<article class="card">
  <h3><a href="${url(jobPath(j, lang))}">${esc(j.title[lang] || j.title.en)}</a></h3>
  <p class="meta">${esc(j.orgShort || j.org)} · ${esc(label('states', j.state, lang))}${j.vacancies?.total ? ` · ${num(j.vacancies.total)} ${t.posts}` : ''}${j.lastDate ? ` · ${t.lastDate}: ${fmtDate(j.lastDate, lang)}` : ''}</p>
  <p class="tags">${statusBadge(j, lang)} <a class="tag type-${j.jobType}" href="${url(`/type/${j.jobType}/`)}">${esc(label('jobTypes', j.jobType, lang))}</a> ${j.qualifications.map((q) => `<a class="tag" href="${url(`/qualification/${q}/`)}">${esc(label('qualifications', q, lang))}</a>`).join(' ')}</p>
</article>`;
}

function linkList(items, lang = 'en', limit = Infinity) {
  if (!items.length) return `<p class="muted">${T[lang].noItems}</p>`;
  return `<ul class="plain">${items.slice(0, limit).map((i) => `<li><a href="${esc(i.url)}" target="_blank" rel="noopener">${esc((lang === 'hi' && i.titleHi) || i.title)}</a> <span class="muted small">— ${esc(i.org)}, ${fmtDate(i.date, lang)}${i.status === 'expected' ? ` · ${T[lang].expected}` : ''}</span></li>`).join('')}</ul>`;
}
const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '');

// ---------- job page ----------
function table(head, rows) {
  if (!head) return `<div class="tbl"><table><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `<div class="tbl"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

function jobPage(j, lang) {
  const t = T[lang];
  const L = (o) => (o ? o[lang] || o.en : '');
  const title = j.title[lang] || j.title.en;
  const s = [];

  s.push(`<nav class="crumbs"><a href="${url(lang === 'hi' ? '/hi/' : '/')}">${t.home}</a> › <a href="${url(lang === 'hi' ? '/hi/jobs/' : '/jobs/')}">${t.latestJobs}</a> › <a href="${url(`/state/${j.state}/`)}">${esc(label('states', j.state, lang))}</a></nav>`);
  s.push(`<h1>${esc(title)}</h1>`);
  s.push(`<p class="byline">${esc(j.org)} · ${t.updated}: <time datetime="${j.updatedOn}">${fmtDate(j.updatedOn, lang)}</time></p>`);
  s.push(`<p>${statusBadge(j, lang)}</p>`);

  // at a glance
  const glance = [
    [t.org, esc(j.org)],
    [t.post, esc(j.postName)],
    j.advtNo ? [t.advt, esc(j.advtNo)] : null,
    j.vacancies?.total ? [t.total + ' ' + t.posts, `<strong>${num(j.vacancies.total)}</strong>`] : null,
    j.lastDate ? [t.lastDate, `<strong>${fmtDate(j.lastDate, lang)}</strong>`] : null,
    [t.qual, j.qualifications.map((q) => `<a href="${url(`/qualification/${q}/`)}">${esc(label('qualifications', q, lang))}</a>`).join(', ')],
    [t.state, `<a href="${url(`/state/${j.state}/`)}">${esc(label('states', j.state, lang))}</a>`],
    [t.jobType, `<a href="${url(`/type/${j.jobType}/`)}">${esc(label('jobTypes', j.jobType, lang))}</a>`],
    [t.govt, esc(label('govt', j.govt, lang))],
  ].filter(Boolean);
  s.push(`<div class="tbl glance"><table><tbody>${glance.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</tbody></table></div>`);

  // advertisement in languages
  const reg = j.ad.regional;
  const regName = reg ? tax.languages[reg.lang] || reg.lang : null;
  s.push(`<h2>${t.ad}</h2>`);
  const blocks = [
    { code: 'en', name: 'English', text: j.ad.en },
    { code: 'hi', name: 'हिंदी (Hindi)', text: j.ad.hi },
    reg ? { code: reg.lang, name: regName, text: reg.text } : null,
  ].filter((b) => b && b.text);
  // show current language first & open
  blocks.sort((a, b) => (a.code === lang ? -1 : b.code === lang ? 1 : 0));
  s.push(blocks.map((b, i) => `<details class="adv"${i === 0 ? ' open' : ''}><summary>${esc(b.name)}</summary><p lang="${b.code}"${['ur'].includes(b.code) ? ' dir="rtl"' : ''}>${esc(b.text)}</p></details>`).join('\n'));

  s.push(adSlot());

  // dates
  if (j.dates.length) s.push(`<h2>${t.dates}</h2>`);
  if (j.dates.length) s.push(table(null, j.dates.map((d) => [esc(d[lang] || d.en), d.date ? `${fmtDate(d.date, lang)}${d.time ? ` (${esc(d.time)})` : ''}` : esc(d.text)])));

  // fee
  if (j.fee?.length || j.feeNote) s.push(`<h2>${t.fee}</h2>`);
  if (j.fee?.length) s.push(table([t.category, t.amount], j.fee.map((f) => [esc(f.label ? L(f.label) : label('categories', f.cat, lang)), esc(f.amount)])));
  if (j.feeNote) s.push(`<p>${esc(L(j.feeNote))}</p>`);

  // age
  const a = j.age || {};
  if (a.min || a.max || a.note) s.push(`<h2>${t.age}</h2>`);
  if (a.min || a.max) {
    s.push(`<p>${a.min ? `${t.minAge}: <strong>${a.min} ${t.years}</strong>` : ''}${a.min && a.max ? ' · ' : ''}${a.max ? `${t.maxAge}: <strong>${a.max} ${t.years}</strong>` : ''}${a.asOn ? ` · ${t.asOn} ${fmtDate(a.asOn, lang)}` : ''}</p>`);
  }
  if (a.relaxation?.length) {
    s.push(table([t.category, t.relax, t.maxAge], [
      [label('categories', 'general', lang), '—', a.max ? `${a.max} ${t.years}` : '—'],
      ...a.relaxation.map((r) => [esc(label('categories', r.cat, lang)), `+${r.years} ${t.years}`, a.max ? `${a.max + r.years} ${t.years}` : '—']),
    ]));
  }
  if (a.note) s.push(`<p class="muted">${esc(L(a.note))}</p>`);

  // vacancy
  const v = j.vacancies || {};
  if (v.byPost?.length || v.byCategory) s.push(`<h2>${t.vacancy}</h2>`);
  if (v.byPost?.length) s.push(table([t.post, t.count], [...v.byPost.map((p) => [esc(p.post), num(p.count)]), [`<strong>${t.total}</strong>`, `<strong>${num(v.total)}</strong>`]]));
  if (v.byCategory) s.push(table([t.category, t.count], [...Object.entries(v.byCategory).map(([c, n]) => [esc(label('categories', c, lang)), num(n)]), [`<strong>${t.total}</strong>`, `<strong>${num(v.total)}</strong>`]]));

  // salary
  if (j.salary?.length) s.push(`<h2>${t.salary}</h2><ul>${j.salary.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`);

  // eligibility
  const elig = j.eligibility[lang] || j.eligibility.en;
  if (elig.length) s.push(`<h2>${t.eligibility}</h2><ul>${elig.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`);
  if (j.branches?.length) s.push(`<p class="tags">${j.branches.map((b) => `<a class="tag" href="${url(`/branch/${b}/`)}">${esc(label('branches', b, lang))}</a>`).join(' ')}</p>`);

  s.push(adSlot());

  // selection & syllabus
  const sel = j.selection[lang] || j.selection.en;
  if (sel.length) s.push(`<h2>${t.selection}</h2><ol>${sel.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`);
  if (j.syllabus?.length || j.syllabusNote) s.push(`<h2>${t.syllabus}</h2>`);
  for (const st of j.syllabus || []) s.push(`<h3>${esc(st.stage)}</h3><ul>${st.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`);
  if (j.syllabusNote) s.push(`<p>${esc(L(j.syllabusNote))}</p>`);

  // how to apply
  s.push(`<h2>${t.howApply}</h2><ol>${t.howSteps.map((x) => `<li>${x}</li>`).join('')}</ol>`);

  // links
  const lk = j.links;
  const linkRow = (name, href, fallback) => [name, href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(new URL(href).hostname)}</a>` : esc(fallback)];
  s.push(`<h2>${t.links}</h2>`);
  s.push(table(null, [
    j.status !== 'closed' ? linkRow(t.applyOnline, lk.apply) : [t.applyOnline, t.closed],
    lk.notification ? linkRow(t.notification, lk.notification) : [t.notification, `${t.notifOnSite}: <a href="${esc(lk.official)}" target="_blank" rel="noopener">${esc(new URL(lk.official).hostname)}</a>`],
    lk.syllabus ? linkRow(t.syllabusPdf, lk.syllabus) : null,
    linkRow(t.officialSite, lk.official),
  ].filter(Boolean)));

  // verify box
  s.push(`<aside class="note"><strong>${t.verify}:</strong> ${j.verifyNote ? esc(L(j.verifyNote)) + ' ' : ''}${t.verifyText}</aside>`);

  // related
  const related = jobs.filter((x) => x.slug !== j.slug && x.status !== 'closed' && (x.state === j.state || x.qualifications.some((q) => j.qualifications.includes(q)))).slice(0, 5);
  if (related.length) s.push(`<h2>${t.related}</h2>${related.map((r) => jobCard(r, lang)).join('')}`);

  // structured data: JobPosting (Google for Jobs) + breadcrumbs
  const jp = {
    '@context': 'https://schema.org', '@type': 'JobPosting',
    title: j.postName, description: `<p>${esc(j.ad.en)}</p>`,
    datePosted: j.startDate || j.postedOn, validThrough: j.lastDate ? `${j.lastDate}T23:59:00+05:30` : undefined,
    employmentType: { permanent: 'FULL_TIME', contract: 'CONTRACTOR', apprentice: 'INTERN' }[j.jobType] || 'FULL_TIME',
    hiringOrganization: { '@type': 'Organization', name: j.org, sameAs: lk.official },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: 'IN', addressRegion: j.state === 'all-india' ? undefined : label('states', j.state) } },
    totalJobOpenings: j.vacancies?.total, directApply: false,
    educationRequirements: j.qualifications.map((q) => label('qualifications', q)).join(', '),
    url: abs(jobPath(j, 'en')),
  };
  if (j.state === 'all-india') jp.applicantLocationRequirements = { '@type': 'Country', name: 'India' };
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: t.home, item: abs(lang === 'hi' ? '/hi/' : '/') },
    { '@type': 'ListItem', position: 2, name: t.latestJobs, item: abs(lang === 'hi' ? '/hi/jobs/' : '/jobs/') },
    { '@type': 'ListItem', position: 3, name: title, item: abs(jobPath(j, lang)) },
  ] };

  const desc = lang === 'hi'
    ? `${title}: ${j.vacancies?.total ? num(j.vacancies.total) + ' पद, ' : ''}अंतिम तिथि ${fmtDate(j.lastDate, 'hi')}। आयु सीमा, आवेदन शुल्क, पात्रता, पाठ्यक्रम और आधिकारिक अधिसूचना लिंक।`
    : `${title}: ${j.vacancies?.total ? num(j.vacancies.total) + ' vacancies, ' : ''}last date ${fmtDate(j.lastDate)}. Age limit, application fee, eligibility, syllabus and official notification link.`;

  return layout({
    lang, title, description: desc, pathName: jobPath(j, lang), ogType: 'article',
    alternates: { en: jobPath(j, 'en'), hi: jobPath(j, 'hi') },
    jsonld: j.status === 'closed' ? [crumbs] : [jp, crumbs],
    body: `<article class="post">${s.join('\n')}</article>`,
  });
}

// ---------- listing pages ----------
function listingPage({ lang = 'en', pathName, h1, intro, list, extra = '', alternates = null }) {
  const open = list.filter((j) => j.status !== 'closed');
  const closed = list.filter((j) => j.status === 'closed');
  const body = `<h1>${esc(h1)}</h1>
<p class="lead">${esc(intro)}</p>
${open.map((j) => jobCard(j, lang)).join('\n') || `<p class="muted">${T[lang].noItems}</p>`}
${extra}
${closed.length ? `<h2>${lang === 'hi' ? 'हाल ही में बंद' : 'Recently closed'}</h2>${closed.slice(0, 20).map((j) => jobCard(j, lang)).join('\n')}` : ''}`;
  return layout({ lang, title: h1, description: intro, pathName, body, alternates });
}

// ---------- build ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, 'static'))) fs.copyFileSync(path.join(ROOT, 'static', f), path.join(OUT, f));

// job pages (en + hi)
for (const j of jobs) {
  write(`job/${j.slug}/index.html`, jobPage(j, 'en'));
  write(`hi/job/${j.slug}/index.html`, jobPage(j, 'hi'));
}

// browse helpers
const groups = (key) => {
  const m = {};
  for (const j of jobs) for (const k of [].concat(j[key])) (m[k] ||= []).push(j);
  return m;
};
const byQual = groups('qualifications');
const byBranch = groups('branches');
const byState = groups('state');
const byType = groups('jobType');
const chips = (group, map, base, lang = 'en', all = false) => `<p class="chips">${Object.keys(tax[group]).filter((k) => all || map[k]?.length).map((k) => `<a class="chip" href="${url(`/${base}/${k}/`)}">${esc(label(group, k, lang))} <span>${(map[k] || []).filter((j) => j.status !== 'closed').length}</span></a>`).join(' ')}</p>`;

// home pages
for (const lang of ['en', 'hi']) {
  const t = T[lang];
  const open = jobs.filter((j) => j.status !== 'closed');
  const soon = open.filter((j) => j.daysLeft !== null && j.daysLeft <= 7);
  const latest = latestFirst.filter((j) => j.status !== 'closed' && !soon.includes(j)).slice(0, 10);
  const body = `<section class="hero">
<h1>${lang === 'hi' ? 'सरकारी नौकरी, एडमिट कार्ड और रिजल्ट' : 'Sarkari Naukri, Admit Card & Result'}</h1>
<p class="lead">${lang === 'hi'
    ? 'केंद्र और राज्य सरकार की नवीनतम भर्तियां — पद, आयु सीमा, शुल्क, पाठ्यक्रम और आधिकारिक अधिसूचना लिंक के साथ, अंग्रेज़ी, हिंदी और क्षेत्रीय भाषा में।'
    : 'Latest central and state government recruitments with vacancies, age limit, fee, syllabus and official notification links — in English, Hindi and regional languages.'}</p>
<form class="search" action="${url(lang === 'hi' ? '/hi/jobs/' : '/jobs/')}" role="search"><input name="q" type="search" placeholder="${t.search}" aria-label="${t.search}"></form>
</section>
${soon.length ? `<h2>${t.closingSoon}</h2>${soon.map((j) => jobCard(j, lang)).join('\n')}` : ''}
<h2>${t.latestJobs}</h2>
${latest.map((j) => jobCard(j, lang)).join('\n') || ''}
<p><a href="${url(lang === 'hi' ? '/hi/jobs/' : '/jobs/')}">${t.viewAll} →</a></p>
${adSlot()}
<div class="cols">
<section><h2>${t.admit}</h2>${linkList([...admitCards].sort(byDateDesc), lang, 8)}<p><a href="${url('/admit-card/')}">${t.viewAll} →</a></p></section>
<section><h2>${t.result}</h2>${linkList([...results].sort(byDateDesc), lang, 8)}<p><a href="${url('/result/')}">${t.viewAll} →</a></p></section>
</div>
<h2>${t.byType}</h2>${chips('jobTypes', byType, 'type', lang)}
<p><a href="${url('/central-govt-jobs/')}">${t.central} →</a> · <a href="${url('/state-govt-jobs/')}">${t.stateJobs} →</a></p>
<h2>${t.byQual}</h2>${chips('qualifications', byQual, 'qualification', lang)}
<h2>${t.byState}</h2>${chips('states', byState, 'state', lang, true)}
<h2>${t.byBranch}</h2>${chips('branches', byBranch, 'branch', lang)}`;
  const website = { '@context': 'https://schema.org', '@type': 'WebSite', name: cfg.name, url: abs('/'), inLanguage: ['en-IN', 'hi-IN'],
    potentialAction: { '@type': 'SearchAction', target: `${abs('/jobs/')}?q={search_term_string}`, 'query-input': 'required name=search_term_string' } };
  const org = { '@context': 'https://schema.org', '@type': 'Organization', name: cfg.name, url: abs('/'), logo: abs('/favicon.svg') };
  write(lang === 'hi' ? 'hi/index.html' : 'index.html', layout({
    lang, title: lang === 'hi' ? `${cfg.name} – सरकारी नौकरी 2026, एडमिट कार्ड, रिजल्ट` : `${cfg.name} – Sarkari Naukri 2026, Govt Jobs, Admit Card, Result`,
    description: lang === 'hi' ? 'सरकारी नौकरी 2026: नवीनतम सरकारी भर्ती, एडमिट कार्ड, रिजल्ट, आयु सीमा, आवेदन शुल्क और पाठ्यक्रम। योग्यता और राज्य के अनुसार नौकरियां खोजें।' : 'Sarkari Naukri 2026: latest government jobs in India with vacancies, age limit, fee, syllabus, admit cards and results. Find jobs by qualification, branch and state.',
    pathName: lang === 'hi' ? '/hi/' : '/', body, alternates: { en: '/', hi: '/hi/' }, jsonld: lang === 'en' ? [website, org] : [],
  }));
}

// all jobs (with client-side search)
const searchScript = `<script>(function(){var q=new URLSearchParams(location.search).get('q')||'';var i=document.getElementById('f');if(!i)return;i.value=q;function run(){var v=i.value.toLowerCase().trim();document.querySelectorAll('.card').forEach(function(c){c.style.display=!v||c.textContent.toLowerCase().indexOf(v)>-1?'':'none'})}i.addEventListener('input',run);run()})();</script>`;
for (const lang of ['en', 'hi']) {
  const t = T[lang];
  const p = lang === 'hi' ? '/hi/jobs/' : '/jobs/';
  const html = listingPage({
    lang, pathName: p, list: jobs, alternates: { en: '/jobs/', hi: '/hi/jobs/' },
    h1: lang === 'hi' ? 'नवीनतम सरकारी नौकरियां 2026' : 'Latest Government Jobs 2026',
    intro: lang === 'hi' ? 'सभी खुली सरकारी भर्तियां, अंतिम तिथि के क्रम में।' : 'All open government recruitments in India, sorted by last date.',
  }).replace('<p class="lead">', `<input id="f" class="filter" type="search" placeholder="${t.search}" aria-label="${t.search}">\n<p class="lead">`).replace('</main>', `${searchScript}</main>`);
  write(p.slice(1) + 'index.html', html);
}

// qualification / branch / state pages
for (const [q, list] of Object.entries(byQual)) {
  const name = label('qualifications', q);
  write(`qualification/${q}/index.html`, listingPage({ pathName: `/qualification/${q}/`, list,
    h1: `Government Jobs for ${name} 2026`, intro: `Latest sarkari naukri for ${name} candidates — central and state government vacancies with last dates, age limit and fee.` }));
}
for (const [b, list] of Object.entries(byBranch)) {
  const name = label('branches', b);
  write(`branch/${b}/index.html`, listingPage({ pathName: `/branch/${b}/`, list,
    h1: `${name} Government Jobs 2026`, intro: `Government vacancies for ${name} candidates, with eligibility, last date and official links.` }));
}
const central = jobs.filter((j) => j.state === 'all-india' && j.status !== 'closed');
for (const st of Object.keys(tax.states)) {
  const list = byState[st] || [];
  const name = label('states', st);
  if (!list.some((j) => j.status !== 'closed') && st !== 'all-india') {
    write(`state/${st}/index.html`, layout({ title: `${name} Government Jobs 2026`, description: `${name} govt jobs and central government jobs open to candidates from ${name}.`, pathName: `/state/${st}/`, noindex: true,
      body: `<h1>${esc(name)} Government Jobs 2026</h1><p class="lead">${esc(T.en.noStateJobs(name))}</p>${list.map((j) => jobCard(j)).join('\n')}<h2>${T.en.centralJobs}</h2>${central.map((j) => jobCard(j)).join('\n')}` }));
    continue;
  }
  const extra = st !== 'all-india' && central.length ? `<h2>${T.en.centralJobs}</h2>${central.slice(0, 10).map((j) => jobCard(j)).join('\n')}` : '';
  write(`state/${st}/index.html`, listingPage({ pathName: `/state/${st}/`, list, extra,
    h1: st === 'all-india' ? 'Central Government Jobs 2026 (All India)' : `${name} Government Jobs 2026`,
    intro: st === 'all-india' ? 'Central government, railway, PSU and all-India recruitments open to candidates from every state.' : `Latest ${name} govt jobs (${label('states', st, 'hi')} सरकारी नौकरी) with vacancies, age limit, fee and official notification links.` }));
}

const typeText = {
  permanent: ['Permanent Government Jobs 2026', 'Regular (permanent) central and state government posts with pay scale, pension benefits and job security.'],
  contract: ['Contractual Government Jobs 2026', 'Contract-basis and temporary government jobs such as NHM health posts, Anganwadi, project and guest posts, with monthly pay and tenure.'],
  apprentice: ['Government Apprenticeship 2026', 'Apprentice and training posts in railways, PSUs and state boards for 10th, ITI, diploma and graduate candidates, with monthly stipend.'],
};
for (const ty of Object.keys(tax.jobTypes)) {
  write(`type/${ty}/index.html`, listingPage({ pathName: `/type/${ty}/`, list: byType[ty] || [], h1: typeText[ty][0], intro: typeText[ty][1] }));
}
write('central-govt-jobs/index.html', listingPage({ pathName: '/central-govt-jobs/', list: jobs.filter((j) => j.govt !== 'state'),
  h1: 'Central Government Jobs 2026', intro: 'Jobs in central ministries, UPSC, SSC, railways, defence, central PSUs and banks, open to candidates from all over India.' }));
write('state-govt-jobs/index.html', listingPage({ pathName: '/state-govt-jobs/', list: jobs.filter((j) => j.govt === 'state'),
  h1: 'State Government Jobs 2026', intro: 'State PSC, police, SSB, health mission, electricity board and district-level jobs. Choose your state above or browse all.' }).replace('<p class="lead">', `${chips('states', byState, 'state', 'en', true)}<p class="lead">`));

// admit card / result / answer key lists
const lists = [
  ['admit-card', T.en.admit, 'Admit Card 2026 – Download Hall Ticket', admitCards, 'Latest admit cards and hall tickets for government exams. Links go directly to official websites.'],
  ['result', T.en.result, 'Sarkari Result 2026 – Latest Exam Results', results, 'Latest results, merit lists and selection lists of government exams, linked to official websites.'],
  ['answer-key', T.en.answerKey, 'Answer Key 2026 – Govt Exam Answer Keys', answerKeys, 'Provisional and final answer keys of government exams, linked to official websites.'],
];
for (const [slug, , h1, items, intro] of lists) {
  write(`${slug}/index.html`, layout({ title: h1, description: intro, pathName: `/${slug}/`,
    body: `<h1>${h1}</h1><p class="lead">${intro}</p><p class="muted small">${T.en.autoNote}</p>${linkList([...items].sort(byDateDesc), 'en')}` }));
}

// static info pages (required for AdSense approval)
const pages = {
  about: ['About Us', `<p>${esc(cfg.name)} is an independent website that helps job seekers in India find government recruitment information quickly — vacancies, eligibility, age limits, fees, important dates and syllabus — in English, Hindi and regional languages.</p>
<p>Every listing links to the official website of the recruiting organisation. We are <strong>not</strong> a government website and are not affiliated with any government body. We never ask for money to apply for any job.</p>
<p>Admit card, result and answer-key lists are collected automatically from official websites several times a day. Job details are written by our editors from official notifications and checked against multiple sources; where sources disagree, we say so on the page.</p>`],
  contact: ['Contact Us', `<p>Found a mistake, or want to suggest a recruitment we have missed? Email us at <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>. We usually reply within 2 working days.</p>`],
  'privacy-policy': ['Privacy Policy', `<p>Last updated: ${fmtDate(todayISO)}.</p>
<p>${esc(cfg.name)} does not require registration and does not collect personal information such as your name or phone number.</p>
<h2>Cookies and advertising</h2>
<p>We use Google AdSense to show advertisements. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites. Google's use of advertising cookies enables it and its partners to serve ads to you based on your visit to this site and/or other sites on the Internet.</p>
<p>You may opt out of personalised advertising by visiting <a href="https://www.google.com/settings/ads" rel="noopener">Google Ads Settings</a>, or opt out of some third-party vendors' cookies at <a href="https://www.aboutads.info/choices/" rel="noopener">www.aboutads.info</a>.</p>
<h2>Analytics and logs</h2><p>Our hosting provider may keep standard server logs (IP address, browser, pages visited) for security and statistics.</p>
<h2>External links</h2><p>We link to official government websites. We are not responsible for the content or privacy practices of those websites.</p>
<h2>Contact</h2><p>Questions about this policy: <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>.</p>`],
  disclaimer: ['Disclaimer', `<p>${esc(cfg.name)} is <strong>not a government website</strong>. Information on this site is collected from official notifications and public sources for general guidance only.</p>
<p>Although we try to keep it accurate and up to date, errors are possible and recruiting bodies may change dates, vacancies or rules at any time. Always verify all details from the official notification and official website before applying or paying any fee. We are not responsible for any loss arising from the use of this information.</p>`],
  terms: ['Terms of Use', `<p>By using ${esc(cfg.name)} you agree to use the information for personal, non-commercial purposes. Content on this site may not be copied in bulk or republished without permission. The site is provided "as is" without warranties of any kind.</p>`],
};
for (const [slug, [h1, html]] of Object.entries(pages)) {
  write(`${slug}/index.html`, layout({ title: h1, description: `${h1} – ${cfg.name}`, pathName: `/${slug}/`, body: `<article class="post"><h1>${h1}</h1>${html}</article>` }));
}

// 404
write('404.html', layout({ title: 'Page not found', description: 'Page not found', pathName: '/404.html', noindex: true,
  body: `<h1>Page not found</h1><p>This page may have moved. <a href="${url('/jobs/')}">See all latest jobs →</a></p>` }));

// sitemap, robots, feed, ads.txt
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemap.map((u) => `<url><loc>${abs(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}
</urlset>`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(cfg.name)} – Latest Govt Jobs</title><link>${abs('/')}</link><description>${esc(cfg.tagline)}</description>
${latestFirst.slice(0, 50).map((j) => `<item><title>${esc(j.title.en)}</title><link>${abs(jobPath(j))}</link><guid>${abs(jobPath(j))}</guid><pubDate>${new Date(j.postedOn + 'T06:00:00+05:30').toUTCString()}</pubDate><description>${esc(j.ad.en)}</description></item>`).join('\n')}
</channel></rss>`);
if (cfg.adsenseClient) write('ads.txt', `google.com, ${cfg.adsenseClient.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);
write('.nojekyll', '');

console.log(`Built ${jobs.length} jobs (${jobs.filter((j) => j.status !== 'closed').length} open), ${sitemap.length} pages in sitemap → dist/  [today ${todayISO}]`);
