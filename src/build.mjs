// Builds the whole site from src/content.mjs. No dependencies: `node src/build.mjs`.
// Output: index.html, projects/*/index.html, resume/index.html, 404.html,
// assets/data.json, llms.txt, sitemap.xml, robots.txt, site.webmanifest.

import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site, highlights, projects, experience, education, awards, skills, now, beyond } from './content.mjs';
import { drawVisual } from './visuals.mjs';
import { careerGraph } from './graph.mjs';
import { layout, neighbours, drawMap, panelHTML } from '../assets/map.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rich = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
const plain = s => String(s ?? '').replace(/`/g, '');
const write = (rel, content) => {
  const p = join(root, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  console.log(`  ${rel.padEnd(36)} ${(Buffer.byteLength(content) / 1024).toFixed(1)} KB`);
};
const version = rel => existsSync(join(root, rel)) ? createHash('sha1').update(readFileSync(join(root, rel))).digest('hex').slice(0, 8) : 'dev';
const abs = path => site.url + path;
const pages = projects.filter(p => p.page);

/* ---------- icons ---------- */
const ico = (body, fill) => `<svg class="ico" viewBox="0 0 24 24" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'} aria-hidden="true">${body}</svg>`;
const icon = {
  github: ico('<path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3"/>', true),
  linkedin: ico('<path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zm1.78 13.02H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/>', true),
  arrow: ico('<path d="M7 17 17 7M8 7h9v9"/>'),
  back: ico('<path d="M19 12H5M12 19l-7-7 7-7"/>'),
  next: ico('<path d="M5 12h14M12 5l7 7-7 7"/>'),
  copy: ico('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
  mail: ico('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  search: ico('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  sun: ico('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: ico('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  terminal: ico('<path d="m4 17 6-6-6-6M12 19h8"/>'),
  print: ico('<path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7" rx="1"/>'),
  award: ico('<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 8 5-3 5 3-1.5-8"/>'),
};

/* ---------- shared page frame ---------- */
const css = `/assets/site.css?v=${version('assets/site.css')}`;
const js = `/assets/site.js?v=${version('assets/site.js')}`;
const mapJs = `/assets/map.js?v=${version('assets/map.js')}`;
const graph = careerGraph(), graphAdj = neighbours(graph);

function head({ title, description, path, og = 'home', type = 'website', extra = '' }) {
  return `<!DOCTYPE html>
<!--
  Hi, source reader. This site is hand-made: plain HTML and CSS, a little JavaScript,
  and a zero-dependency Node build script. Source: ${site.github}/${site.repo.split('/')[1]}
  Try the backtick key for a terminal, or ${'⌘'}K / Ctrl K for the command palette.
-->
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${abs(path)}">
<meta name="author" content="${esc(site.fullName)}">
<meta name="theme-color" content="#fbfbfa" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0c0d10" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs(`/assets/img/og/${og}.jpg`)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/icon.svg" type="image/svg+xml">
<link rel="icon" href="/assets/img/icon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300..700&family=Geist+Mono:wght@400..600&display=swap">
<link rel="stylesheet" href="${css}">
<script>try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>
<script src="${js}" defer></script>${extra}
</head>`;
}

function header(current) {
  const onResume = current === 'resume';
  return `<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="/" aria-label="${esc(site.name)}, home"><span class="mark" aria-hidden="true">DM</span><span class="brand-name">${esc(site.name)}</span></a>
    <nav class="nav" aria-label="Main">
      <a href="/#work" data-decode>Work</a><a href="/#map" data-decode>Map</a><a href="/#experience" data-decode>Experience</a><a href="/#about" data-decode>About</a><a href="/#contact" data-decode>Contact</a>
    </nav>
    <div class="top-actions">
      <button class="kbtn" type="button" data-palette aria-label="Search and commands" title="Search">${icon.search}<span class="kbtn-text">Search</span><kbd data-mod>Ctrl K</kbd></button>
      <button class="kbtn" type="button" data-terminal aria-label="Open the terminal" title="Terminal">${icon.terminal}<span class="kbtn-text">Terminal</span><kbd>\`</kbd></button>
      <button class="icon-btn" type="button" data-theme-toggle aria-label="Switch colour theme">${icon.sun}${icon.moon}</button>
      <a class="rec${onResume ? ' on' : ''}" href="${onResume ? '/' : '/resume/'}" aria-label="${onResume ? 'Recruiter mode is on. Back to the full site' : 'Recruiter mode: open the one-page résumé'}"><span class="track" aria-hidden="true"><span class="knob"></span></span><span class="rec-text">Recruiter mode</span></a>
    </div>
  </div>
</header>`;
}

function footer() {
  return `<footer class="foot">
  <div class="wrap foot-in">
    <div class="foot-main">
      <p class="foot-name">${esc(site.fullName)}</p>
      <p>${esc(site.location)} · Hand-made with HTML, CSS, a little JavaScript and a zero-dependency build script.</p>
    </div>
    <nav class="foot-links" aria-label="Footer">
      <a href="/resume/">Résumé</a><a href="${site.github}">GitHub</a><a href="${site.linkedin}">LinkedIn</a><button type="button" data-terminal>Terminal</button><a href="${site.github}/${site.repo.split('/')[1]}">Source</a>
    </nav>
    <p class="foot-meta"><span data-speed></span><span data-updated></span><span data-weather></span></p>
  </div>
</footer>`;
}

const page = ({ title, description, path, og, type, extra, current, body, bodyClass = '' }) =>
  `${head({ title, description, path, og, type, extra })}
<body class="${bodyClass}" data-repo="${esc(site.repo)}">
${header(current)}
<main id="main">
${body}
</main>
${footer()}
</body>
</html>
`;

const tags = list => `<ul class="tags">${list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
const extLinks = (links, cls = 'ext') => links.map(l => `<a class="${cls}" href="${esc(l.href)}">${esc(l.label)}${icon.arrow}</a>`).join('');

/* ---------- home ---------- */
function home() {
  const featured = projects.filter(p => p.featured);
  const rest = projects.filter(p => !p.featured);
  const copyBtn = (cls, label = 'Copy email') => site.email ? `<button class="btn ${cls} magnetic" type="button" data-copy="${esc(site.email)}">${icon.copy}<span>${label}</span></button>` : '';

  const hero = `<section class="hero" aria-label="Introduction">
  <canvas class="field" aria-hidden="true"></canvas>
  <div class="wrap hero-in">
    <ul class="status">
      ${site.status.map(s => `<li${s.live ? ' class="live"' : ''}>${s.live ? '<i class="dot" aria-hidden="true"></i>' : ''}${esc(s.text)}</li>`).join('\n      ')}
      <li data-clock>${esc(site.location)}</li>
    </ul>
    <h1 class="name" data-kinetic>${esc(site.name)}</h1>
    <p class="tagline">${esc(site.tagline)}</p>
    <div class="cta">
      <a class="btn primary magnetic" href="#work">View my work</a>
      <a class="btn magnetic" href="/resume/">One-page résumé</a>
      ${copyBtn('ghost')}
      <span class="cta-icons"><a class="icon-link" href="${site.github}" aria-label="GitHub">${icon.github}</a><a class="icon-link" href="${site.linkedin}" aria-label="LinkedIn">${icon.linkedin}</a></span>
    </div>
  </div>
</section>`;

  const proof = `<section class="proof" aria-label="Highlights">
  <div class="wrap">
    <ul class="proof-list">
      ${highlights.map(h => `<li><a href="${esc(h.href)}"><b>${esc(h.big)}</b><span class="p-label">${esc(h.label)}</span><span class="p-sub">${esc(h.sub)}</span></a></li>`).join('\n      ')}
    </ul>
  </div>
</section>`;

  const feature = p => {
    const href = `/projects/${p.slug}/`;
    return `<article class="feature spot reveal" style="--pc:${p.color}">
        <div class="f-text">
          <p class="meta">${esc([p.date, p.context].filter(Boolean).join(' · '))}</p>
          <h3 class="f-title"><a class="stretch" href="${href}" style="view-transition-name:t-${p.slug}">${esc(p.title)}</a></h3>
          <p class="f-kicker">${esc(p.kicker)}</p>
          ${p.award ? `<p class="badge">${icon.award}${esc(p.award)}</p>` : ''}
          <p class="f-sum">${esc(p.summary)}</p>
          ${tags(p.tags)}
          <p class="f-links"><a class="more" href="${href}">Read the write-up${icon.next}</a>${extLinks(p.links)}</p>
        </div>
        <div class="f-visual" style="view-transition-name:v-${p.slug}">${drawVisual(p.visual)}</div>
      </article>`;
  };
  const mini = p => {
    const href = p.page ? `/projects/${p.slug}/` : (p.links[0] && p.links[0].href) || '';
    const name = p.page ? ` style="view-transition-name:t-${p.slug}"` : '';
    return `<article class="mini spot reveal"${p.color ? ` style="--pc:${p.color}"` : ''}>
          <div class="m-top"><h4>${href ? `<a class="stretch" href="${esc(href)}"${name}>${esc(p.title)}</a>` : esc(p.title)}</h4>${href ? (p.page ? icon.next : icon.arrow) : ''}</div>
          <p class="meta">${esc(p.kicker)}${p.date ? ` · ${esc(p.date)}` : ''}</p>
          <p class="m-sum">${esc(p.summary)}</p>
          ${tags(p.tags)}
        </article>`;
  };

  const work = `<section class="section" id="work" aria-labelledby="work-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="work-h">Selected work</h2><p>The projects I’d walk you through first. Each has a short write-up.</p></div>
    <div class="featured">
      ${featured.map(feature).join('\n      ')}
    </div>
    <h3 class="sub-h">More projects</h3>
    <div class="minis">
        ${rest.map(mini).join('\n        ')}
    </div>
  </div>
</section>`;

  const meAt = graph.nodes.findIndex(n => n.type === 'me'), meNode = graph.nodes[meAt];
  const legend = [['project', 'Project'], ['job', 'Experience'], ['course', 'Course'], ['skill', 'Skill'], ['hobby', 'Beyond code']];
  const mapSec = `<section class="section" id="map" aria-labelledby="map-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="map-h">Career map</h2><p>My projects, jobs, courses, skills and hobbies on a Poincaré disk, the geometry behind HyperSpace, connected wherever one led to another.</p></div>
    <div class="map" data-map>
      <div class="map-stage">
        <p class="map-cap" aria-hidden="true"><span>${esc(meNode.kind)}</span>${esc(meNode.label)}</p>
        ${drawMap(graph, layout(graph, graphAdj, meAt))}
        <div class="map-tools">
          <button class="chip" type="button" data-map-back hidden>${icon.back}<span>Back</span></button>
          <button class="chip" type="button" data-map-home hidden>Start over</button>
          <p class="map-hint" data-js-only hidden>Click anything to bring it to the centre<span class="map-fine">, or drag to look around</span>.</p>
        </div>
        <ul class="map-legend" aria-label="Key">${legend.map(([t, l]) => `<li><i class="sw t-${t}" aria-hidden="true"></i>${l}</li>`).join('')}</ul>
      </div>
      <aside class="map-panel" aria-label="Selected on the map">
        ${panelHTML(graph, graphAdj, meAt)}
      </aside>
      <p class="sr-only" aria-live="polite" data-map-status></p>
      <script type="application/json" class="map-data">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>
    </div>
  </div>
</section>`;

  const exp = `<section class="section" id="experience" aria-labelledby="exp-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="exp-h">Experience</h2></div>
    <ol class="timeline">
      ${experience.map(e => `<li class="reveal">
        <p class="when">${esc(e.when)}</p>
        <div>
          <h3>${esc(e.role)}${e.badge ? ` <span class="badge">${esc(e.badge)}</span>` : ''}</h3>
          <p class="org">${esc(e.org)}${e.team ? ` · ${esc(e.team)}` : ''} <span>· ${esc(e.where)}</span></p>
          ${e.bullets.length ? `<ul>${e.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
        </div>
      </li>`).join('\n      ')}
    </ol>
  </div>
</section>`;

  const edu = `<section class="section" id="education" aria-labelledby="edu-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="edu-h">Education and awards</h2></div>
    <div class="edu-grid">
      <article class="edu reveal">
        <p class="meta">${esc(education.when)}</p>
        <h3>${esc(education.school)}</h3>
        <p>${esc(education.degree)} · ${esc(education.where)}</p>
        <ul class="pills">${education.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
      </article>
      <div class="awards reveal">
        <h3 class="sub-h">Awards</h3>
        <ul>${awards.map(a => `<li>${a.href ? `<a href="${esc(a.href)}">${esc(a.title)}</a>` : `<b>${esc(a.title)}</b>`}<span>${esc(a.detail)}</span></li>`).join('')}</ul>
      </div>
    </div>
    <h3 class="sub-h">Relevant coursework</h3>
    <ul class="courses">${education.coursework.map(([c, n]) => `<li><span>${esc(c)}</span>${esc(n)}</li>`).join('')}</ul>
  </div>
</section>`;

  const skillSec = `<section class="section" id="skills" aria-labelledby="skills-h">
  <div class="wrap">
    <div class="sec-head"><h2 id="skills-h">Skills</h2></div>
    <dl class="skills">
      ${skills.map(s => `<div class="reveal"><dt>${esc(s.group)}</dt><dd><ul>${s.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></dd></div>`).join('\n      ')}
    </dl>
  </div>
</section>`;

  const about = `<section class="section" id="about" aria-labelledby="about-h">
  <div class="wrap">
    <div class="about-grid">
      <figure class="portrait reveal"><img src="/assets/img/dilpreet.webp" width="640" height="800" alt="${esc(site.name)} in a dark suit and teal turban, outdoors" loading="lazy" decoding="async"></figure>
      <div class="about-text">
        <h2 id="about-h">About me</h2>
        ${site.about.map(p => `<p>${esc(p)}</p>`).join('\n        ')}
        <p class="mute">I speak ${esc(site.spokenLanguages.slice(0, -1).join(', '))} and ${esc(site.spokenLanguages.at(-1))}.</p>
        <aside class="now" id="now" aria-labelledby="now-h">
          <h3 id="now-h">Now <span>updated ${esc(now.updated)}</span></h3>
          <ul>${now.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
        </aside>
      </div>
    </div>
    <h3 class="sub-h" id="beyond">Beyond code</h3>
    <ul class="beyond">
      ${beyond.map(b => `<li class="reveal"><h4>${b.href ? `<a href="${esc(b.href)}">${esc(b.title)}</a>` : esc(b.title)}</h4><p>${esc(b.text)}</p></li>`).join('\n      ')}
    </ul>
  </div>
</section>`;

  const ask = `<section class="section" id="ask" aria-labelledby="ask-h">
  <div class="wrap ask-wrap">
    <div class="sec-head"><h2 id="ask-h">Ask about me</h2><p>Type a question. Answers come straight from this site, each with a link to where it came from.</p></div>
    <form class="ask-form" data-ask>
      <label class="sr-only" for="ask-q">Your question</label>
      <input id="ask-q" name="q" type="text" placeholder="Are you free for a summer co-op?" autocomplete="off" enterkeyhint="send">
      <button class="btn primary" type="submit">Ask</button>
    </form>
    <div class="chips">${['What are you working on now?', 'Do you know Python?', 'Tell me about HyperSpace', 'Where are you based?'].map(q => `<button class="chip" type="button" data-ask-chip>${esc(q)}</button>`).join('')}</div>
    <div class="ask-out" data-ask-out aria-live="polite"></div>
    <p class="ask-note">No AI model here: your question is matched against what this site already says, and every answer links to its source.</p>
  </div>
</section>`;

  const contact = `<section class="section contact" id="contact" aria-labelledby="contact-h">
  <div class="wrap">
    <h2 id="contact-h">Get in touch</h2>
    <p class="contact-lede">${esc(site.openTo)} ${esc(site.relocate)}</p>
    <div class="cta">
      ${copyBtn('primary')}
      ${site.email ? `<a class="btn" href="mailto:${esc(site.email)}">${icon.mail}<span>${esc(site.email)}</span></a>` : ''}
      <a class="btn" href="${site.linkedin}">${icon.linkedin}<span>LinkedIn</span></a>
      <a class="btn" href="${site.github}">${icon.github}<span>GitHub</span></a>
    </div>
  </div>
</section>`;

  const person = {
    '@context': 'https://schema.org', '@type': 'Person',
    name: site.fullName, alternateName: site.name, url: site.url + '/',
    image: abs('/assets/img/dilpreet.webp'), jobTitle: 'Computing Science student', description: site.description,
    ...(site.email ? { email: `mailto:${site.email}` } : {}),
    address: { '@type': 'PostalAddress', addressLocality: site.city, addressRegion: 'BC', addressCountry: 'CA' },
    affiliation: { '@type': 'CollegeOrUniversity', name: education.school },
    knowsLanguage: ['en', 'hi', 'pa'],
    knowsAbout: ['Full-stack development', 'AI agents', 'Systems programming', 'Hyperbolic geometry', 'Python', 'C', 'C++', 'TypeScript', 'PostgreSQL', 'AWS'],
    sameAs: [site.github, site.linkedin],
  };

  return page({
    title: `${site.name}: ${site.role}`,
    description: site.description,
    path: '/',
    type: 'profile',
    current: 'home',
    bodyClass: 'home',
    extra: `\n<script type="module" src="${mapJs}"></script>\n<script type="application/ld+json">${JSON.stringify(person)}</script>`,
    body: [hero, proof, work, mapSec, exp, edu, skillSec, about, ask, contact].join('\n\n'),
  });
}

/* ---------- case studies ---------- */
function caseStudy(p, i) {
  const prev = pages[(i - 1 + pages.length) % pages.length], next = pages[(i + 1) % pages.length];
  const section = s => `<section>
          <h2>${esc(s.h)}</h2>
          ${(s.p || []).map(x => `<p>${rich(x)}</p>`).join('\n          ')}
          ${s.trace ? `<ol class="trace">${s.trace.map(([fn, why]) => `<li><code>${esc(fn)}</code><span>${esc(why)}</span></li>`).join('')}</ol>` : ''}
          ${(s.after || []).map(x => `<p>${rich(x)}</p>`).join('\n          ')}
          ${s.list ? `<ul>${s.list.map(x => `<li>${rich(x)}</li>`).join('')}</ul>` : ''}
        </section>`;
  const body = `<article class="case" style="--pc:${p.color}">
  <div class="wrap">
    <a class="back" href="/#work">${icon.back}All work</a>
    <header class="case-head">
      <p class="meta">${esc([p.date, p.context].filter(Boolean).join(' · '))}</p>
      <h1 style="view-transition-name:t-${p.slug}">${esc(p.title)}</h1>
      <p class="case-kicker">${esc(p.kicker)}</p>
      ${p.award ? `<p class="badge">${icon.award}${esc(p.award)}</p>` : ''}
      ${p.links.length ? `<p class="case-links">${p.links.map((l, j) => `<a class="btn${j ? '' : ' primary'}" href="${esc(l.href)}">${esc(l.label)}${icon.arrow}</a>`).join('')}</p>` : ''}
    </header>
    <figure class="case-visual" style="view-transition-name:v-${p.slug}">${drawVisual(p.visual)}</figure>
    <div class="case-body">
      <aside class="facts" aria-label="Project facts">
        <dl>${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${tags(p.tags)}
      </aside>
      <div class="prose">
        <p class="lede">${rich(p.lede)}</p>
        ${p.sections.map(section).join('\n        ')}
        ${p.shot ? `<figure class="shot"><img src="${esc(p.shot)}" width="1280" height="800" alt="Screenshot of the ${esc(p.title)} website home page" loading="lazy" decoding="async"><figcaption>The live site at <a href="${esc(p.links[0].href)}">${esc(p.links[0].href.replace('https://', ''))}</a>.</figcaption></figure>` : ''}
      </div>
    </div>
    <nav class="case-nav" aria-label="More projects">
      <a href="/projects/${prev.slug}/">${icon.back}<span><small>Previous</small>${esc(prev.title)}</span></a>
      <a href="/projects/${next.slug}/"><span><small>Next</small>${esc(next.title)}</span>${icon.next}</a>
    </nav>
  </div>
</article>`;
  return page({
    title: `${p.title}: ${p.kicker} · ${site.name}`,
    description: plain(p.summary),
    path: `/projects/${p.slug}/`,
    og: p.slug,
    type: 'article',
    current: 'project',
    bodyClass: 'project',
    body,
  });
}

/* ---------- one-page résumé ---------- */
function resume() {
  const contactBits = [site.location, site.email, site.github.replace('https://', ''), site.linkedin.replace('https://www.', ''), site.url.replace('https://', '')].filter(Boolean);
  const proj = projects.filter(p => p.resume);
  const sheet = `<article class="sheet" aria-label="Résumé">
    <header class="r-head">
      <h1>${esc(site.fullName)}</h1>
      <p>${contactBits.map(esc).join(' · ')}</p>
    </header>
    <section>
      <h2>Education</h2>
      <div class="r-row"><p><b>${esc(education.school)}</b>, ${esc(education.where)}: ${esc(education.degreeShort)}</p><p>${esc(education.when)}</p></div>
      <ul>
        <li>Awards: ${awards.map(a => esc(a.title + (a.detail.startsWith('StormHacks') ? `, ${a.detail.split(' · ')[0]}` : ''))).join(' · ')}</li>
        <li>Coursework: ${education.coursework.map(([, n]) => esc(n.replace(/^(Introduction to|Special Topics:) /, ''))).join(', ')}</li>
      </ul>
    </section>
    <section>
      <h2>Technical skills</h2>
      ${skills.filter(s => s.resume).map(s => `<p class="r-skill"><b>${esc(s.group)}:</b> ${s.items.map(esc).join(', ')}</p>`).join('\n      ')}
    </section>
    <section>
      <h2>Projects</h2>
      ${proj.map(p => `<div class="r-item">
        <div class="r-row"><p><b>${esc(p.title)}</b> · <i>${esc(p.tags.slice(0, 5).join(', '))}</i></p><p>${esc(p.date || '')}</p></div>
        <ul>${p.resume.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
      </div>`).join('\n      ')}
    </section>
    <section>
      <h2>Experience</h2>
      ${experience.map(e => `<div class="r-item">
        <div class="r-row"><p><b>${esc(e.role)}</b> · ${esc(e.org)}${e.badge ? ` (${esc(e.badge.toLowerCase())})` : ''}, ${esc(e.where)}</p><p>${esc(e.when)}</p></div>
        ${e.bullets.length ? `<ul>${e.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      </div>`).join('\n      ')}
    </section>
  </article>`;
  const body = `<div class="resume-page">
  <div class="wrap resume-tools">
    <p>This is the same content as the rest of the site, set as one page. Print it or save it as a PDF.</p>
    <div class="cta">
      <button class="btn primary" type="button" data-print>${icon.print}<span>Print or save as PDF</span></button>
      ${site.email ? `<button class="btn magnetic" type="button" data-copy="${esc(site.email)}">${icon.copy}<span>Copy email</span></button>` : ''}
      <a class="btn" href="/">${icon.back}<span>Full site</span></a>
    </div>
  </div>
  ${sheet}
</div>`;
  return page({
    title: `Résumé · ${site.fullName}`,
    description: `One-page résumé of ${site.fullName}: ${site.tagline}`,
    path: '/resume/',
    og: 'resume',
    current: 'resume',
    bodyClass: 'resume',
    body,
  });
}

/* ---------- 404 ---------- */
function notFound() {
  // A knight on d4 (centre of a 5×5 board) and four of its L-shaped moves as links.
  const moves = { '1,0': ['/', 'Home'], '3,0': ['/#work', 'Work'], '0,3': ['/resume/', 'Résumé'], '4,3': ['/#contact', 'Contact'] };
  const hints = new Set(['1,0', '3,0', '0,1', '4,1', '0,3', '4,3', '1,4', '3,4']);
  let cells = '';
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
    const k = `${c},${r}`, dark = (r + c) % 2 === 1;
    if (r === 2 && c === 2) cells += `<span class="sq knight${dark ? ' d' : ''}" aria-hidden="true">♞</span>`;
    else if (moves[k]) cells += `<a class="sq move${dark ? ' d' : ''}" href="${moves[k][0]}">${moves[k][1]}</a>`;
    else cells += `<span class="sq${dark ? ' d' : ''}${hints.has(k) ? ' hint' : ''}" aria-hidden="true"></span>`;
  }
  const body = `<section class="section lost">
  <div class="wrap lost-in">
    <div>
      <p class="meta">Error 404</p>
      <h1>That square is empty.</h1>
      <p>The page you asked for moved or never existed. Like a knight, take an L-shaped detour: each labelled square is a link.</p>
    </div>
    <nav class="board" aria-label="Where to go instead">${cells}</nav>
  </div>
</section>`;
  return page({ title: `Page not found · ${site.name}`, description: 'This page moved or never existed.', path: '/404.html', current: '404', bodyClass: 'lost-page', body });
}

/* ---------- data for the palette, terminal and "Ask about me" ---------- */
function knowledge() {
  const kb = [];
  const add = (q, keys, a, href, src) => kb.push({ q, k: keys, a, href, src });
  const words = s => plain(s).toLowerCase().match(/[a-z0-9+#.]+/g) || [];
  add('Are you available for a co-op or internship?', ['available', 'availability', 'co-op', 'coop', 'internship', 'intern', 'hire', 'hiring', 'term', 'terms', 'summer', 'fall', '2027', 'start', 'free', 'open', 'position', 'role', 'looking'],
    `Yes. ${site.openTo} ${site.relocate} Before that, I start a Junior Business Analyst Co-op at Fraser Health in January 2027.`, '/#contact', 'Contact');
  add('Where are you based?', ['where', 'based', 'live', 'located', 'location', 'city', 'surrey', 'vancouver', 'bc', 'canada', 'relocate', 'relocating', 'move', 'toronto', 'winnipeg', 'remote', 'from'],
    `I’m based in ${site.location} (${site.region}). ${site.relocate}`, '/#contact', 'Contact');
  add('How can I contact you?', ['contact', 'email', 'reach', 'message', 'linkedin', 'talk', 'connect', 'touch', 'call', 'mail'],
    site.email ? `Email me at ${site.email}, or message me on LinkedIn.` : 'Message me on LinkedIn.', '/#contact', 'Contact');
  add('What are you working on now?', ['now', 'current', 'currently', 'working', 'doing', 'lately', 'busy', 'next', 'upcoming', 'plans'],
    now.items.join(' '), '/#now', `About › Now (updated ${now.updated})`);
  add('What’s your strongest project?', ['best', 'strongest', 'proud', 'favourite', 'favorite', 'main', 'biggest', 'impressive', 'flagship', 'top'],
    'LiftSync is my main personal project: an AI coach that investigates your own training data before it answers, deployed on AWS with 57 tests on every push. HyperSpace is the one I’d demo first: 5,635 topics on a Poincaré disk, 2nd place at StormHacks 2026.', '/projects/liftsync/', 'Projects › LiftSync');
  add('Can I see your résumé?', ['resume', 'résumé', 'cv', 'pdf', 'print', 'one-page', 'onepage'],
    'Yes. The one-page résumé is at /resume/, and you can print it or save it as a PDF from there.', '/resume/', 'Résumé');
  add('Where is your code?', ['github', 'code', 'repo', 'repos', 'repository', 'source', 'open'],
    `On GitHub at ${site.github.replace('https://', '')}. LiftSync and SpellCheck++ are public there, and HyperSpace lives on a teammate’s account.`, site.github, 'GitHub');
  add('Where do you study?', ['school', 'university', 'study', 'studying', 'student', 'sfu', 'simon', 'fraser', 'degree', 'major', 'education', 'graduate', 'graduation', 'year', 'basc'],
    `${education.school} in ${education.where}: ${education.degree}, ${education.when}. I’m in the Co-operative Education Program and on the Dean’s Honour Roll.`, '/#education', 'Education');
  add('What courses have you taken?', ['course', 'courses', 'coursework', 'class', 'classes', 'cmpt', 'math', 'took', 'taken'],
    `Relevant coursework: ${education.coursework.map(([c, n]) => `${n} (${c})`).join(', ')}.`, '/#education', 'Education › Coursework');
  add('Have you won any awards?', ['award', 'awards', 'won', 'win', 'hackathon', 'prize', 'honour', 'honor', 'dean', 'stormhacks', 'place', 'competition'],
    `${awards.map(a => `${a.title} (${a.detail})`).join('; ')}.`, '/#education', 'Education › Awards');
  add('What do you do outside of code?', ['hobby', 'hobbies', 'fun', 'outside', 'free', 'music', 'dj', 'djing', 'chess', 'gym', 'lift', 'lifting', 'brand', 'shirt', 'tshirt', 'videos', 'youtube', 'gta', 'bhabhi', 'cards', 'interests', 'weekend'],
    beyond.map(b => `${b.title}: ${b.text}`).join(' '), '/#beyond', 'About › Beyond code');
  add('What languages do you speak?', ['speak', 'spoken', 'punjabi', 'hindi', 'english', 'fluent', 'bilingual'],
    `I speak ${site.spokenLanguages.join(', ')}.`, '/#about', 'About');
  add('How did you build this site?', ['site', 'website', 'portfolio', 'built', 'build', 'page', 'made', 'stack', 'framework'],
    'By hand: plain HTML and CSS, a little JavaScript and a zero-dependency Node build script that turns one content file into every page. The source is on GitHub.', `${site.github}/${site.repo.split('/')[1]}`, 'Source');
  add('What is the career map?', ['map', 'graph', 'poincare', 'poincaré', 'disk', 'explore', 'connections', 'connected', 'connect', 'network'],
    'A section on the home page that puts my projects, jobs, courses, skills and hobbies on a Poincaré disk, the geometry behind HyperSpace. Click anything to bring it to the centre and see what it connects to.', '/#map', 'Career map');
  add('Where have you worked?', ['worked', 'work', 'experience', 'employment', 'employer', 'employers', 'jobs', 'company', 'companies', 'career', 'history', 'professional'],
    `${experience.map(e => `${e.role} at ${e.org} (${e.when}${e.badge ? `, ${e.badge.toLowerCase()}` : ''})`).join('; ')}.`, '/#experience', 'Experience');
  add('What AI work have you done?', ['ai', 'llm', 'llms', 'agent', 'agents', 'agentic', 'machine', 'learning', 'ml', 'model', 'models', 'artificial', 'intelligence', 'rag', 'retrieval'],
    'LiftSync’s coach is a Gemini tool-calling agent that investigates your own training data before it answers, with every run audited. At StormHacks my team’s HyperSpace answered questions only from topics TiDB retrieved, citing each one. I’ve also taken Introduction to Artificial Intelligence (CMPT 310) and Scientific ML and PDEs (CMPT 419).', '/projects/liftsync/', 'Projects › LiftSync');
  add('Why should we hire you?', ['why', 'hire', 'strength', 'strengths', 'fit', 'stand', 'different', 'value', 'bring', 'convince', 'pitch'],
    'I take projects all the way to running in production: LiftSync is deployed on AWS with 57 tests on every push, HyperSpace placed 2nd at StormHacks after 24 hours, and the Exim Cargo Care site is live for a real business. I’m comfortable anywhere from C threads to cloud deploys, and I start a co-op at Fraser Health in January 2027.', '/#work', 'Selected work');
  add('What skills do you have?', ['skills', 'skill', 'stack', 'tech', 'technologies', 'tools', 'know', 'use', 'proficient', 'good', 'languages', 'programming'],
    skills.slice(0, 7).map(s => `${s.group}: ${s.items.join(', ')}`).join('. ') + '.', '/#skills', 'Skills');
  projects.forEach(p => add(`Tell me about ${p.title}`, [...new Set([...words(p.title), p.slug, ...words(p.kicker)])],
    `${p.title}: ${plain(p.summary)}`, p.page ? `/projects/${p.slug}/` : (p.links[0] && p.links[0].href) || '/#work', `Projects › ${p.title}`));
  experience.forEach(e => add(`What did you do at ${e.org}?`, [...new Set([...words(e.org), ...words(e.role)])],
    `${e.role} at ${e.org}${e.team ? ` (${e.team})` : ''}, ${e.where}, ${e.when}.${e.bullets.length ? ' ' + e.bullets.join(' ') : e.badge === 'Incoming' ? ' I start in January 2027.' : ''}`, '/#experience', 'Experience'));
  return kb;
}

function data() {
  return JSON.stringify({
    site: { name: site.name, fullName: site.fullName, about: site.about, email: site.email, github: site.github, linkedin: site.linkedin, repo: site.repo, location: site.location, region: site.region, timeZone: site.timeZone, city: site.city, tagline: site.tagline, openTo: site.openTo, relocate: site.relocate },
    projects: projects.map(p => ({ slug: p.slug, title: p.title, kicker: p.kicker, summary: plain(p.summary), tags: p.tags, date: p.date || '', href: p.page ? `/projects/${p.slug}/` : '', links: p.links })),
    experience, education, awards, skills, now, beyond,
    kb: knowledge(),
  });
}

/* ---------- small text files ---------- */
const llms = () => `# ${site.name}

> ${site.fullName} is a third-year Computing Science student at Simon Fraser University in ${site.location}, Canada, building full-stack apps, AI agents and systems software. ${site.openTo} ${site.relocate}

## Projects

${projects.filter(p => p.page).map(p => `- [${p.title}](${abs(`/projects/${p.slug}/`)}): ${plain(p.summary)}`).join('\n')}
${projects.filter(p => !p.page).map(p => `- ${p.title}${p.links[0] ? ` ([code](${p.links[0].href}))` : ''}: ${plain(p.summary)}`).join('\n')}

## Experience

${experience.map(e => `- ${e.role}, ${e.org} (${e.where}), ${e.when}${e.badge ? ` (${e.badge.toLowerCase()})` : ''}`).join('\n')}

## Links

- [One-page résumé](${abs('/resume/')})
- [GitHub](${site.github})
- [LinkedIn](${site.linkedin})${site.email ? `\n- Email: ${site.email}` : ''}
`;

const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/resume/', ...pages.map(p => `/projects/${p.slug}/`)].map(u => `  <url><loc>${abs(u)}</loc></url>`).join('\n')}
</urlset>
`;

const manifest = () => JSON.stringify({
  name: site.name, short_name: site.name.split(' ')[0], start_url: '/', display: 'browser',
  background_color: '#fbfbfa', theme_color: '#fbfbfa',
  icons: [{ src: '/assets/img/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' }],
}, null, 2) + '\n';

/* ---------- write everything ---------- */
console.log('Building site');
write('index.html', home());
pages.forEach((p, i) => write(`projects/${p.slug}/index.html`, caseStudy(p, i)));
write('resume/index.html', resume());
write('404.html', notFound());
write('assets/data.json', data() + '\n');
write('llms.txt', llms());
write('sitemap.xml', sitemap());
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
write('site.webmanifest', manifest());
console.log('Done.');
