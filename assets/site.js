// Dilpreet Mann: the site's only script. Everything in it is an extra:
// every page reads and works the same with JavaScript turned off.
(() => {
  'use strict';
  const d = document, html = d.documentElement;
  const $ = (s, el = d) => el.querySelector(s);
  const $$ = (s, el = d) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const sysDark = matchMedia('(prefers-color-scheme: dark)');
  const isMac = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || '');
  const repo = d.body.dataset.repo || '';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const idle = cb => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 3000 }) : setTimeout(cb, 1500));
  const searchSvg = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

  /* ---------- site data (palette, terminal, Ask), fetched once ---------- */
  let dataP = null, dataCache = null;
  const getData = () => (dataP ||= fetch('/assets/data.json')
    .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
    .then(json => { dataCache = json; return json; })
    .catch(err => { dataP = null; throw err; }));

  /* ---------- toast and copy ---------- */
  const toastEl = Object.assign(d.createElement('div'), { className: 'toast' });
  toastEl.setAttribute('role', 'status');
  d.body.append(toastEl);
  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), 2600);
  }
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const t = Object.assign(d.createElement('textarea'), { value: text });
    t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    d.body.append(t);
    t.select();
    let ok = false;
    try { ok = d.execCommand('copy'); } catch {}
    t.remove();
    return ok;
  }
  async function copyEmail(email) { toast((await copyText(email)) ? `Copied ${email}` : `My email: ${email}`); }

  /* ---------- theme, with a circular reveal where supported ---------- */
  const bgFor = t => (t === 'dark' ? '#0c0d10' : '#fbfbfa');
  const theme = () => html.dataset.theme || (sysDark.matches ? 'dark' : 'light');
  const paintMeta = () => { if (html.dataset.theme) $$('meta[name="theme-color"]').forEach(m => m.setAttribute('content', bgFor(html.dataset.theme))); };
  paintMeta();
  sysDark.addEventListener('change', () => d.dispatchEvent(new Event('themechange')));
  function setTheme(next, x = innerWidth - 60, y = 32) {
    const apply = () => {
      html.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch {}
      paintMeta();
      d.dispatchEvent(new Event('themechange'));
    };
    if (!d.startViewTransition || reduce.matches) return apply();
    html.classList.add('theming');
    const vt = d.startViewTransition(apply);
    vt.ready.then(() => {
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
    vt.finished.finally(() => html.classList.remove('theming'));
  }
  function toggleTheme(x, y) { setTheme(theme() === 'dark' ? 'light' : 'dark', x, y); }

  /* ---------- navigation helper: smooth on this page, a real visit otherwise ---------- */
  function go(href) {
    const u = new URL(href, location.href);
    if (u.origin === location.origin && u.pathname === location.pathname && u.hash) {
      const el = d.getElementById(decodeURIComponent(u.hash.slice(1)));
      if (el) {
        history.pushState(null, '', u.hash);
        el.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
        return;
      }
    }
    location.href = u.href;
  }

  /* ---------- clicks on data-* buttons ---------- */
  d.addEventListener('click', e => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const copyBtn = t.closest('[data-copy]');
    if (copyBtn) return copyEmail(copyBtn.dataset.copy);
    if (t.closest('[data-print]')) return print();
    if (t.closest('[data-terminal]')) return openTerm();
    if (t.closest('[data-palette]')) return openPal();
    const tt = t.closest('[data-theme-toggle]');
    if (tt) { const r = tt.getBoundingClientRect(); toggleTheme(r.left + r.width / 2, r.top + r.height / 2); }
  });

  /* ---------- keyboard: Cmd/Ctrl K or / for the palette, ` for the terminal ---------- */
  if (isMac) $$('[data-mod]').forEach(k => { k.textContent = '⌘K'; });
  d.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (pal?.open) pal.close(); else openPal();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if ($('dialog[open]')) return;
    if (e.key === '/') { e.preventDefault(); openPal(); }
    else if (e.key === '`') { e.preventDefault(); openTerm(); }
  });

  /* ---------- header border once the page scrolls ---------- */
  const top = $('.top');
  if (top) {
    const onScroll = () => top.classList.toggle('scrolled', scrollY > 4);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- local time in Surrey ---------- */
  const clock = $('[data-clock]');
  if (clock) {
    const place = clock.textContent.trim();
    const timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Vancouver', hour: 'numeric', minute: '2-digit' });
    const tick = () => { clock.textContent = `${place} · ${timeFmt.format(new Date())}`; };
    tick();
    setInterval(tick, 15000);
  }

  /* ---------- the name: variable-font weight follows the pointer ---------- */
  const kin = $('[data-kinetic]');
  if (kin) {
    const text = kin.textContent.trim();
    kin.innerHTML = `<span class="sr-only">${esc(text)}</span><span aria-hidden="true">${text.split(/\s+/)
      .map(w => `<span class="w">${[...w].map(c => `<span>${esc(c)}</span>`).join('')}</span>`).join(' ')}</span>`;
    const letters = $$('.w > span', kin), base = 300, peak = 640;
    const setW = (el, w) => { el.style.fontWeight = String(Math.round(w)); };
    if (!reduce.matches) {
      // One gentle wave once the font is in, so touch screens see it too.
      (d.fonts?.ready || Promise.resolve()).then(() => letters.forEach((el, i) => {
        setTimeout(() => { setW(el, 540); setTimeout(() => setW(el, base), 380); }, 300 + i * 55);
      }));
      if (fine.matches) {
        const hero = kin.closest('.hero') || kin;
        let px = 0, py = 0, raf = 0;
        const frame = () => {
          raf = 0;
          for (const el of letters) {
            const r = el.getBoundingClientRect();
            const k = Math.max(0, 1 - Math.hypot(px - (r.left + r.width / 2), (py - (r.top + r.height / 2)) * 1.25) / 260);
            setW(el, base + (peak - base) * k * k);
          }
        };
        hero.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; raf ||= requestAnimationFrame(frame); }, { passive: true });
        hero.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); raf = 0; letters.forEach(el => setW(el, base)); });
      }
    }
  }

  /* ---------- Surrey's weather, from Open-Meteo (free, no key) ---------- */
  // Rain or snow in Surrey falls through the hero's dots, and after sunset there they dim.
  // Preview any state with ?weather=rain, snow, night, heavy rain, light snow,night...
  const SKY_URL = 'https://api.open-meteo.com/v1/forecast?latitude=49.19&longitude=-122.85' +
    '&current=temperature_2m,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m&timezone=America%2FVancouver';
  const RAIN = { 51: .3, 53: .5, 55: .7, 56: .4, 57: .6, 61: .4, 63: .65, 65: .9, 66: .5, 67: .8, 80: .45, 81: .7, 82: .95, 95: .8, 96: .9, 99: 1 };
  const SNOW = { 71: .35, 73: .6, 75: .9, 77: .3, 85: .45, 86: .85 };
  const SKY_WORDS = { 0: 'clear', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'freezing fog', 51: 'light drizzle', 53: 'drizzle',
    55: 'heavy drizzle', 56: 'freezing drizzle', 57: 'freezing drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain',
    71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow grains', 80: 'rain showers', 81: 'rain showers', 82: 'heavy rain showers', 85: 'snow showers',
    86: 'heavy snow showers', 95: 'a thunderstorm', 96: 'a thunderstorm with hail', 99: 'a thunderstorm with hail' };
  const skyFrom = c => {
    const code = +c.weather_code, rain = RAIN[code] || (c.precipitation > 0.05 && !SNOW[code] ? 0.3 : 0), snow = SNOW[code] || 0;
    const rad = (+c.wind_direction_10m || 0) * Math.PI / 180;
    return {
      fall: snow ? 'snow' : rain ? 'rain' : '', amount: snow || rain, night: +c.is_day === 0,
      wind: Math.min(1, (+c.wind_speed_10m || 0) / 40) * -Math.sin(rad), // wind comes FROM this bearing
      words: SKY_WORDS[code] || 'unsettled', temp: Math.round(+c.temperature_2m),
    };
  };
  const skyPreview = (() => {
    const q = new URLSearchParams(location.search).get('weather');
    if (!q) return null;
    const w = q.toLowerCase(), fall = /snow/.test(w) ? 'snow' : /rain/.test(w) ? 'rain' : '';
    return { fall, amount: /heavy/.test(w) ? 0.9 : /light/.test(w) ? 0.3 : 0.6, night: /night/.test(w), wind: /wind/.test(w) ? 0.6 : 0.1,
      words: fall ? `${/heavy/.test(w) ? 'heavy ' : /light/.test(w) ? 'light ' : ''}${fall}` : 'clear', temp: null, preview: true };
  })();
  let skyP = null;
  const getSky = () => {
    if (skyPreview) return Promise.resolve(skyPreview);
    try {
      const hit = JSON.parse(sessionStorage.getItem('dm:sky'));
      if (hit && Date.now() - hit.t < 15 * 60e3) return Promise.resolve(skyFrom(hit.c));
    } catch {}
    return (skyP ||= fetch(SKY_URL)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(j => {
        try { sessionStorage.setItem('dm:sky', JSON.stringify({ t: Date.now(), c: j.current })); } catch {}
        return skyFrom(j.current);
      })
      .finally(() => { skyP = null; }));
  };

  /* ---------- the faint dot field behind the hero ---------- */
  const field = $('.field');
  if (field?.getContext) {
    const ctx = field.getContext('2d'), hero = field.parentElement, GAP = 24, REACH = 150;
    const probe = d.createElement('i');
    probe.style.cssText = 'display:none;color:var(--accent)';
    hero.append(probe);
    let W = 0, H = 0, pts = [], px = -1e4, py = -1e4, s = 0, target = 0, raf = 0, ink = '#000', accent = '#2448d8';
    let sky = { fall: '', amount: 0, night: false, wind: 0 }, drops = [], lastT = 0, owed = 0, inView = true;
    const colors = () => { ink = getComputedStyle(hero).color; accent = getComputedStyle(probe).color; };
    const falling = () => !!sky.fall && !reduce.matches && inView && !d.hidden;
    const rate = () => sky.amount * W / (sky.fall === 'snow' ? 110 : 30); // new drops per second
    const spawn = y => {
      const snow = sky.fall === 'snow', v = snow ? 22 + Math.random() * 30 : 280 + Math.random() * 160;
      drops.push({ x: Math.random() * (W + 80) - 40, y, v, len: 12 + Math.random() * 10, r: 1.4 + Math.random() * 1.2,
        sway: 6 + Math.random() * 12, ph: Math.random() * 7, f: 0.5 + Math.random() * 0.7 });
    };
    const seed = () => {
      drops = [];
      if (!falling()) return;
      const n = Math.round(rate() * H / (sky.fall === 'snow' ? 47 : 360));
      for (let i = 0; i < n; i++) spawn(Math.random() * H);
    };
    const draw = now => {
      raf = 0;
      const t = typeof now === 'number' ? now : performance.now();
      const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0;
      lastT = t;
      s += (target - s) * 0.16;
      if (Math.abs(target - s) < 0.01) s = target;
      const base = sky.night ? 0.12 : 0.17;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = base;
      ctx.fillStyle = ink;
      ctx.beginPath();
      const hot = [];
      for (let i = 0; i < pts.length; i += 2) {
        const x = pts[i], y = pts[i + 1], dx = x - px, dy = y - py, dist = Math.hypot(dx, dy) || 1;
        const k = s * Math.max(0, 1 - dist / REACH);
        if (k > 0.02) { hot.push(x + (dx / dist) * k * 9, y + (dy / dist) * k * 9, k); continue; }
        ctx.moveTo(x + 1, y);
        ctx.arc(x, y, 1, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.fillStyle = accent;
      for (let i = 0; i < hot.length; i += 3) {
        ctx.globalAlpha = base + 0.55 * hot[i + 2];
        ctx.beginPath();
        ctx.arc(hot[i], hot[i + 1], 1 + 1.1 * hot[i + 2], 0, Math.PI * 2);
        ctx.fill();
      }
      if (falling()) {
        owed += rate() * dt;
        for (; owed >= 1; owed--) spawn(-24);
        const snow = sky.fall === 'snow', slant = sky.wind * (snow ? 14 : 0.22);
        ctx.globalAlpha = snow ? 0.5 : 0.3;
        ctx.beginPath();
        drops = drops.filter(p => {
          p.y += p.v * dt;
          if (snow) {
            p.ph += p.f * dt;
            p.x += slant * dt;
            const x = p.x + Math.sin(p.ph) * p.sway;
            ctx.moveTo(x + p.r, p.y);
            ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
          } else {
            p.x += slant * p.v * dt;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - slant * p.len, p.y - p.len);
          }
          return p.y - p.len < H + 4;
        });
        if (snow) { ctx.fillStyle = ink; ctx.fill(); }
        else { ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
      if (s !== target || falling()) raf = requestAnimationFrame(draw);
      else lastT = 0;
    };
    const redraw = () => { cancelAnimationFrame(raf); raf = 0; draw(); };
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), r = hero.getBoundingClientRect();
      W = r.width; H = r.height;
      field.width = Math.round(W * dpr); field.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = [];
      const ox = (W % GAP) / 2 + GAP / 2, oy = (H % GAP) / 2 + GAP / 2;
      for (let y = oy; y < H; y += GAP) for (let x = ox; x < W; x += GAP) pts.push(x, y);
      if (!drops.length) seed();
      redraw();
    };
    colors();
    new ResizeObserver(size).observe(hero);
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView && !raf) redraw(); }).observe(hero);
    d.addEventListener('visibilitychange', () => { if (!d.hidden && !raf) redraw(); });
    d.addEventListener('themechange', () => { colors(); redraw(); });
    reduce.addEventListener?.('change', () => { seed(); redraw(); });
    if (fine.matches && !reduce.matches) {
      hero.addEventListener('pointermove', e => {
        const r = field.getBoundingClientRect();
        px = e.clientX - r.left; py = e.clientY - r.top; target = 1;
        raf ||= requestAnimationFrame(draw);
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { target = 0; raf ||= requestAnimationFrame(draw); });
    }

    const note = $('[data-weather]');
    const applySky = next => {
      const changed = next.fall !== sky.fall || Math.abs(next.amount - sky.amount) > 0.05;
      sky = next;
      hero.classList.toggle('night', !!sky.night);
      if (changed) seed();
      redraw();
      if (note) {
        const where = 'in Surrey';
        note.textContent = sky.fall
          ? `It’s ${sky.fall === 'snow' ? 'snowing' : 'raining'} ${where}${reduce.matches ? ' right now.' : ', so the dots up top are too.'}`
          : sky.night ? `It’s after sunset ${where}, so the dots up top are dimmed.` : '';
        if (note.textContent && sky.preview) note.textContent += ' (Weather preview.)';
      }
    };
    const refreshSky = () => getSky().then(applySky).catch(() => {});
    refreshSky();
    if (!skyPreview) setInterval(() => { if (!d.hidden) refreshSky(); }, 15 * 60e3);
  }

  /* ---------- spotlight borders on cards ---------- */
  if (fine.matches) d.addEventListener('pointermove', e => {
    const card = e.target instanceof Element && e.target.closest('.spot');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });

  /* ---------- nav links decode on hover ---------- */
  const LOW = 'abcdefghijklmnopqrstuvwxyz', UP = LOW.toUpperCase();
  $$('[data-decode]').forEach(el => {
    const text = el.textContent;
    let raf = 0;
    el.setAttribute('aria-label', text);
    const run = () => {
      if (reduce.matches) return;
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      const step = t => {
        const p = Math.min(1, (t - t0) / 380);
        let out = '';
        for (let i = 0; i < text.length; i++) {
          const c = text[i];
          out += p * text.length > i || !/[a-z]/i.test(c) ? c : (c === c.toUpperCase() ? UP : LOW)[(Math.random() * 26) | 0];
        }
        el.textContent = out;
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    el.addEventListener('pointerenter', run);
    el.addEventListener('focus', run);
  });

  /* ---------- magnetic buttons: a small pull toward the pointer ---------- */
  const mags = $$('.magnetic');
  if (mags.length && fine.matches && !reduce.matches) {
    let px = -1e4, py = -1e4, raf = 0;
    const current = el => {
      const t = getComputedStyle(el).translate;
      if (!t || t === 'none') return [0, 0];
      const [x, y = '0'] = t.split(' ');
      return [parseFloat(x) || 0, parseFloat(y) || 0];
    };
    const frame = () => {
      raf = 0;
      for (const el of mags) {
        const r = el.getBoundingClientRect(), [tx, ty] = current(el);
        const dx = px - (r.left + r.width / 2 - tx), dy = py - (r.top + r.height / 2 - ty);
        const dist = Math.hypot(dx, dy), reach = Math.max(r.width, r.height) / 2 + 48;
        let mx = 0, my = 0;
        if (dist > 0 && dist < reach) {
          const pull = Math.min(10, 0.32 * dist * (1 - dist / reach));
          mx = (dx / dist) * pull; my = (dy / dist) * pull;
        }
        el.style.translate = mx || my ? `${mx.toFixed(1)}px ${my.toFixed(1)}px` : '';
      }
    };
    d.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; raf ||= requestAnimationFrame(frame); }, { passive: true });
    html.addEventListener('mouseleave', () => { px = py = -1e4; raf ||= requestAnimationFrame(frame); });
  }

  /* ---------- "Ask about me": keyword retrieval over this site's own text ---------- */
  // This is not a language model. It matches the question against a small knowledge
  // base built from src/content.mjs and always says where the answer came from.
  const STOP = new Set(('a an and any are as at be been but by can could did do does for from get got had has have hey hi hello i if in into is it its ' +
    'just me my of on or our please should so some tell than that the their them then there these they this to us was we were what whats ' +
    'with would you your yours yourself youre im ive id about like ever much many also really very'.split(' ')));
  const QWORDS = new Set(['where', 'when', 'who', 'why', 'how', 'which']);
  const TECH = {
    python: 'Python', c: 'C', 'c++': 'C++', cpp: 'C++', typescript: 'TypeScript', ts: 'TypeScript', javascript: 'JavaScript', js: 'JavaScript',
    java: 'Java', sql: 'SQL', html: 'HTML', css: 'CSS', fastapi: 'FastAPI', node: 'Node.js', nodejs: 'Node.js', 'node.js': 'Node.js',
    sqlalchemy: 'SQLAlchemy', alembic: 'Alembic', pydantic: 'Pydantic', jwt: 'JWT', react: 'React', reactjs: 'React', nextjs: 'Next.js',
    'next.js': 'Next.js', tailwind: 'Tailwind CSS', tailwindcss: 'Tailwind CSS', astro: 'Astro', canvas: 'Canvas', postgres: 'PostgreSQL',
    postgresql: 'PostgreSQL', tidb: 'TiDB', aws: 'AWS', ec2: 'EC2', rds: 'RDS', docker: 'Docker', ci: 'CI/CD', cicd: 'CI/CD', nginx: 'Nginx',
    linux: 'Linux', cmake: 'CMake', git: 'Git', gemini: 'Gemini', elevenlabs: 'ElevenLabs', claude: 'Claude Code', pthreads: 'pthreads',
    multithreading: 'thread', threads: 'thread', sockets: 'sockets', assembly: 'assembly', x86: 'x86-64', librosa: 'librosa', demucs: 'demucs',
    scipy: 'SciPy', remotion: 'Remotion',
  };
  const UNLISTED = new Set(['golang', 'rust', 'kotlin', 'swift', 'php', 'ruby', 'rails', 'django', 'flask', 'spring', 'angular', 'vue', 'svelte',
    'mongodb', 'mongo', 'mysql', 'redis', 'kafka', 'kubernetes', 'k8s', 'terraform', 'azure', 'gcp', 'excel', 'tableau', 'powerbi', 'figma',
    'jira', 'salesforce', 'sap', 'matlab', 'scala', 'graphql', 'flutter', 'unity', 'pytorch', 'tensorflow', 'pandas', 'numpy', 'sklearn',
    'scikit-learn', 'spark', 'hadoop', 'c#', 'dotnet', 'selenium', 'cypress', 'jest', 'pytest', 'firebase', 'supabase', 'vercel']);
  const tokens = s => (norm(s).match(/[a-z0-9.#][a-z0-9+#.\-]*/g) || [])
    .map(t => t.replace(/^[.\-]+(?=[a-z])|[.\-]+$/g, '')).filter(t => t.length > 1 || t === 'c');
  const stem = t => (t.length > 4 && t.endsWith('ies') ? `${t.slice(0, -3)}y` : t.length > 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t);
  const list = xs => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  const indexes = new WeakMap();
  function indexOf(data) {
    if (!indexes.has(data)) {
      const docs = data.kb.map(e => new Set(e.k.flatMap(tokens).map(stem)));
      const df = new Map();
      docs.forEach(set => set.forEach(t => df.set(t, (df.get(t) || 0) + 1)));
      const names = new Set(data.projects.flatMap(p => [p.slug, ...p.slug.split('-')]).concat(data.experience.map(e => norm(e.org).split(' ')[0])));
      ['ai', 'care', 'cargo'].forEach(n => names.delete(n));
      indexes.set(data, { docs, df, names });
    }
    return indexes.get(data);
  }
  function techAnswer(name, data) {
    const re = new RegExp(`(^|[^a-z0-9+#])${name.toLowerCase().replace(/[.+#]/g, '\\$&')}($|[^a-z0-9+#])`);
    const projects = data.projects.filter(p => p.tags.some(t => re.test(t.toLowerCase())));
    const groups = data.skills.filter(g => g.items.some(i => re.test(i.toLowerCase())));
    if (!projects.length && !groups.length) return null;
    const first = projects.find(p => p.href);
    const where = groups.length ? `It’s in my ${list(groups.map(g => g.group))} skills` : 'I’ve used it';
    return {
      a: `Yes. ${where}${projects.length ? `, and I used it in ${list(projects.map(p => p.title))}` : ''}.`,
      href: first ? first.href : '/#skills', src: first ? `Projects › ${first.title}` : 'Skills',
    };
  }
  function answerFor(q, data) {
    if (!data) return { a: 'Sorry, the answers didn’t load. Everything they draw on is on the home page.' };
    const email = data.site.email;
    const raw = tokens(q).filter(t => !STOP.has(t));
    if (!raw.length) return { a: 'Ask me about my projects, experience, skills or availability.', href: '/#work', src: 'Selected work' };
    const { docs, df, names } = indexOf(data);
    const named = raw.some(t => names.has(t) || names.has(stem(t)));
    if (!named) {
      const tech = raw.find(t => TECH[t]);
      if (tech) { const res = techAnswer(TECH[tech], data); if (res) return res; }
      const missing = raw.find(t => UNLISTED.has(t));
      if (missing) {
        return {
          a: `${missing.length < 4 ? missing.toUpperCase() : missing[0].toUpperCase() + missing.slice(1)} isn’t listed on this site, so I won’t claim it here. ${email ? `Email me at ${email} and I’ll tell you honestly where I stand.` : 'Message me on LinkedIn and I’ll tell you honestly where I stand.'}`,
          href: '/#skills', src: 'Skills',
        };
      }
    }
    const qs = [...new Set(raw.map(stem))], N = docs.length;
    let best = { score: 0, i: -1 };
    docs.forEach((set, i) => {
      let score = 0;
      for (const t of qs) if (set.has(t)) score += (QWORDS.has(t) ? 0.3 : 1) * Math.log(1 + N / df.get(t));
      if (score > best.score) best = { score, i };
    });
    if (best.score < 0.9) {
      return {
        a: `I don’t have an answer for that on this site. ${email ? `Email me at ${email} and I’ll answer it myself.` : 'Message me on LinkedIn and I’ll answer it myself.'}`,
        href: '/#contact', src: 'Contact',
      };
    }
    const e = data.kb[best.i];
    return { a: e.a, href: e.href, src: e.src };
  }
  const answerCard = (q, r) => `<article class="answer"><p class="q">${esc(q)}</p><p class="a">${esc(r.a)}</p>${r.href ? `<p class="src">Source: <a href="${esc(r.href)}">${esc(r.src)}</a></p>` : ''}</article>`;

  const askForm = $('[data-ask]');
  if (askForm) {
    const out = $('[data-ask-out]'), input = $('input', askForm);
    const show = async q => {
      const data = await getData().catch(() => null);
      out.insertAdjacentHTML('afterbegin', answerCard(q, answerFor(q, data)));
      while (out.children.length > 3) out.lastElementChild.remove();
    };
    askForm.addEventListener('submit', e => {
      e.preventDefault();
      const q = input.value.trim();
      if (q) { show(q); input.value = ''; }
    });
    $$('[data-ask-chip]').forEach(b => b.addEventListener('click', () => show(b.textContent.trim())));
  }

  /* ---------- command palette ---------- */
  let pal = null, palInput, palList, palAns, palAll = [], palItems = [], palSel = 0;
  function palBuild(data) {
    const s = data?.site || {};
    const items = [
      ['Work', '/#work', 'projects portfolio'], ['Career map', '/#map', 'graph hyperbolic poincare disk explore connections skills'], ['Experience', '/#experience', 'jobs work history'],
      ['Education and awards', '/#education', 'sfu school courses coursework'], ['Skills', '/#skills', 'stack languages tools'],
      ['About me', '/#about', 'bio photo'], ['Now', '/#now', 'current lately'], ['Ask about me', '/#ask', 'question faq'],
      ['Contact', '/#contact', 'email hire reach'],
    ].map(([t, h, k]) => ({ t, h, k, g: 'Go to' }));
    (data?.projects || []).forEach(p => {
      const h = p.href || p.links?.[0]?.href;
      if (h) items.push({ t: p.title, h, k: `${p.kicker} ${p.tags.join(' ')}`, g: p.href ? 'Project' : 'Code' });
    });
    items.push({ t: 'One-page résumé', h: '/resume/', k: 'resume cv recruiter mode pdf print', g: 'Page' });
    if (location.pathname.startsWith('/resume')) items.push({ t: 'Print or save as PDF', run: () => print(), k: 'resume pdf', g: 'Action' });
    if (s.email) items.push({ t: 'Copy email address', run: () => copyEmail(s.email), k: 'contact mail', g: 'Action' });
    items.push({ t: theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', run: () => toggleTheme(), k: 'dark light mode colour color theme', g: 'Action' });
    items.push({ t: 'Open the terminal', run: openTerm, k: 'console shell cli command line', g: 'Action' });
    if (s.github) items.push({ t: 'GitHub', h: s.github, k: 'code repositories', g: 'Link' });
    if (s.linkedin) items.push({ t: 'LinkedIn', h: s.linkedin, k: 'profile', g: 'Link' });
    if (s.repo) items.push({ t: 'Source code of this site', h: `https://github.com/${s.repo}`, k: 'github view source', g: 'Link' });
    return items;
  }
  function fuzzy(q, s) {
    const i = s.indexOf(q);
    if (i === 0) return 100;
    if (i > 0) return (s[i - 1] === ' ' ? 80 : 60) - Math.min(i, 20) / 2;
    let j = 0, last = -1, gaps = 0;
    for (let k = 0; k < s.length && j < q.length; k++) {
      if (s[k] === q[j]) { if (last >= 0) gaps += k - last - 1; last = k; j++; }
    }
    return j === q.length ? Math.max(1, 40 - gaps) : 0;
  }
  function palRender() {
    const q = palInput.value.trim(), nq = norm(q);
    const ranked = palAll.map((it, i) => ({ it, i, s: nq ? Math.max(fuzzy(nq, norm(it.t)) * 1.4, norm(it.k || '').includes(nq) ? 45 : 0) : 1 }))
      .filter(x => x.s > 0);
    if (nq) ranked.sort((a, b) => b.s - a.s || a.i - b.i);
    palItems = ranked.map(x => x.it);
    if (q.length > 1) palItems.push({ t: `Ask: “${q}”`, ask: q, g: 'Ask about me' });
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    palList.innerHTML = palItems.map((it, i) =>
      `<li role="option" id="pal-o${i}" data-i="${i}" aria-selected="${i === palSel}"><span>${esc(it.t)}</span><small>${esc(it.g)}</small></li>`).join('');
    if (palItems.length) palInput.setAttribute('aria-activedescendant', `pal-o${palSel}`);
    else palInput.removeAttribute('aria-activedescendant');
  }
  function palSelect(i) {
    $(`#pal-o${palSel}`, palList)?.setAttribute('aria-selected', 'false');
    palSel = i;
    const li = $(`#pal-o${i}`, palList);
    if (!li) return;
    li.setAttribute('aria-selected', 'true');
    li.scrollIntoView({ block: 'nearest' });
    palInput.setAttribute('aria-activedescendant', li.id);
  }
  async function palRun(it) {
    if (!it) return;
    if (it.ask) {
      palAns.innerHTML = answerCard(it.ask, answerFor(it.ask, await getData().catch(() => null)));
      palAns.hidden = false;
      return;
    }
    pal.close();
    setTimeout(() => (it.h ? go(it.h) : it.run()), 0);
  }
  async function openPal() {
    if (term?.open) term.close();
    if (!pal) {
      pal = Object.assign(d.createElement('dialog'), { className: 'pal' });
      pal.setAttribute('aria-label', 'Search and commands');
      pal.innerHTML = `<div class="pal-in">${searchSvg}<input type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" aria-label="Search pages, projects and actions, or ask a question" placeholder="Search, jump to a page, or ask a question" autocomplete="off" spellcheck="false" enterkeyhint="go"></div>
        <div class="pal-ans" aria-live="polite" hidden></div>
        <ul id="pal-list" role="listbox" aria-label="Results"></ul>
        <p class="pal-f"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span><span><kbd>\`</kbd> terminal</span></p>`;
      d.body.append(pal);
      palInput = $('input', pal); palList = $('ul', pal); palAns = $('.pal-ans', pal);
      palInput.addEventListener('input', () => { palSel = 0; palAns.hidden = true; palRender(); });
      palInput.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (palItems.length) palSelect((palSel + (e.key === 'ArrowDown' ? 1 : -1) + palItems.length) % palItems.length);
        } else if (e.key === 'Enter') { e.preventDefault(); palRun(palItems[palSel]); }
      });
      palList.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) palRun(palItems[+li.dataset.i]); });
      palList.addEventListener('pointermove', e => { const li = e.target.closest('li[data-i]'); if (li && +li.dataset.i !== palSel) palSelect(+li.dataset.i); });
      palAns.addEventListener('click', e => { if (e.target.closest('a')) pal.close(); });
      pal.addEventListener('click', e => { if (e.target === pal) pal.close(); });
    }
    palAll = palBuild(dataCache);
    palInput.value = ''; palSel = 0; palAns.hidden = true;
    palRender();
    pal.showModal();
    palInput.focus();
    if (!dataCache) {
      try {
        palAll = palBuild(await getData());
        if (pal.open) palRender();
      } catch {}
    }
  }

  /* ---------- terminal ---------- */
  let term = null, tOut, tIn, tHist = [], tPos = 0;
  const CMDS = ['help', 'about', 'whoami', 'projects', 'open', 'experience', 'education', 'skills', 'now', 'contact', 'email', 'resume', 'github', 'linkedin', 'ask', 'map', 'weather', 'theme', 'date', 'clear', 'exit'];
  const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
  function tPrint(markup, cls = '') {
    const div = d.createElement('div');
    if (cls) div.className = cls;
    div.innerHTML = markup;
    tOut.append(div);
    tOut.scrollTop = tOut.scrollHeight;
  }
  function openTerm() {
    if (pal?.open) pal.close();
    if (!term) {
      term = Object.assign(d.createElement('dialog'), { className: 'term' });
      term.setAttribute('aria-label', 'Terminal');
      term.innerHTML = `<div class="term-bar"><i></i><i></i><i></i><span>dilpreet@portfolio: ~</span><button type="button" data-close>esc</button></div>
        <div class="term-out" role="log" aria-live="polite"></div>
        <form class="term-line"><label for="term-in">dilpreet@portfolio:~$</label><input id="term-in" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></form>`;
      d.body.append(term);
      tOut = $('.term-out', term); tIn = $('input', term);
      term.addEventListener('click', e => {
        if (e.target === term || e.target.closest('[data-close]')) term.close();
        else if (!e.target.closest('a') && !String(getSelection())) tIn.focus();
      });
      tOut.addEventListener('click', e => { const a = e.target.closest('a[href^="/"]'); if (a) { e.preventDefault(); term.close(); go(a.getAttribute('href')); } });
      $('form', term).addEventListener('submit', e => { e.preventDefault(); const v = tIn.value; tIn.value = ''; runCmd(v); });
      tIn.addEventListener('keydown', e => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          tPos = Math.max(0, Math.min(tHist.length, tPos + (e.key === 'ArrowUp' ? -1 : 1)));
          tIn.value = tHist[tPos] || '';
        } else if (e.key === 'Tab') { e.preventDefault(); complete(); }
        else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); tOut.innerHTML = ''; }
      });
      tPrint('<span class="ok">Hi, I’m Dilpreet.</span> This is a small terminal for exploring the site.\nType <b>help</b> for the commands, or just ask a question.');
    }
    term.showModal();
    tIn.focus();
  }
  async function complete() {
    const v = tIn.value.replace(/^\s+/, ''), parts = v.split(/\s+/);
    let pool = CMDS, word = parts[0].toLowerCase(), prefix = '';
    if (parts.length > 1) {
      if (!/^(open|cd|cat)$/i.test(parts[0])) return;
      const data = await getData().catch(() => null);
      pool = (data?.projects || []).map(p => p.slug).concat(['resume', 'github', 'linkedin']);
      word = (parts[1] || '').toLowerCase(); prefix = `${parts[0]} `;
    }
    const m = pool.filter(c => c.startsWith(word));
    if (m.length === 1) tIn.value = `${prefix}${m[0]} `;
    else if (m.length > 1) tPrint(esc(m.join('   ')), 'mute');
  }
  function after(ms, href, label) { tPrint(`Opening ${esc(label)}…`, 'ok'); setTimeout(() => { term.close(); go(href); }, ms); }
  async function runCmd(raw) {
    const line = raw.trim();
    tPrint(esc(line), 'cmd');
    if (!line) return;
    tHist.push(line); tPos = tHist.length;
    let data;
    try { data = await getData(); } catch { tPrint('Couldn’t load the site data. Check your connection and try again.', 'err'); return; }
    const s = data.site, [c0, ...rest] = line.split(/\s+/), cmd = c0.toLowerCase(), arg = rest.join(' ');
    const ask = q => { const r = answerFor(q, data); return `${esc(r.a)}${r.href ? `\n<span class="mute">source:</span> ${link(r.href, r.src)}` : ''}`; };
    switch (cmd) {
      case 'help': case '?': case 'man':
        return tPrint([
          'about        who I am', 'projects     what I’ve built (then: open liftsync)', 'experience   where I’ve worked',
          'education    school and coursework', 'skills       languages and tools', 'now          what I’m up to',
          'contact      how to reach me (email copies my address)', 'resume       the one-page résumé', 'ask <q>      ask anything about me',
          'map [name]   everything on a Poincaré disk (try: map python)', 'weather      Surrey right now, which the home page follows',
          'theme        switch between light and dark', 'clear, exit',
        ].map(esc).join('\n'));
      case 'whoami':
        return tPrint(esc(`${s.fullName} · Computing Science at SFU · ${s.location}`));
      case 'about':
        return tPrint(esc(`${s.fullName}\n\n${(s.about || [s.tagline]).join('\n\n')}`));
      case 'projects': case 'ls': case 'work':
        return tPrint(data.projects.map(p => `${p.href ? link(p.href, p.slug) : esc(p.slug)}${' '.repeat(Math.max(1, 18 - p.slug.length))}${esc(p.kicker)}`).join('\n') + '\n<span class="mute">Type open &lt;name&gt; to read one.</span>');
      case 'open': case 'cd': case 'cat': {
        const a = arg.toLowerCase().replace(/\/$/, '');
        if (!a) return tPrint('Usage: open &lt;project&gt;. Try: open hyperspace', 'err');
        if (['resume', 'cv', 'résumé'].includes(a)) return after(350, '/resume/', 'the résumé');
        if (a === 'github') return after(350, s.github, 'GitHub');
        if (a === 'linkedin') return after(350, s.linkedin, 'LinkedIn');
        const p = data.projects.find(x => x.slug.startsWith(a)) || data.projects.find(x => norm(x.title).includes(a));
        if (!p) return tPrint(`No project called “${esc(arg)}”. Type projects to see them.`, 'err');
        const href = p.href || p.links?.[0]?.href;
        return href ? after(350, href, p.title) : tPrint(esc(`${p.title}: ${p.summary}`));
      }
      case 'experience': case 'jobs':
        return tPrint(data.experience.map(e => esc(`${e.when.padEnd(20)} ${e.role}, ${e.org}${e.badge ? ` (${e.badge.toLowerCase()})` : ''}`)).join('\n'));
      case 'education': case 'school':
        return tPrint(esc(`${data.education.school}, ${data.education.where}\n${data.education.degree}, ${data.education.when}\n${data.education.notes.join(' · ')}\n\nCoursework:\n${data.education.coursework.map(([c, n]) => `  ${c.padEnd(9)} ${n}`).join('\n')}`));
      case 'skills': case 'stack':
        return tPrint(data.skills.map(g => `<b>${esc(g.group)}</b>\n  ${esc(g.items.join(', '))}`).join('\n'));
      case 'now':
        return tPrint(esc(`Updated ${data.now.updated}\n${data.now.items.map(i => `- ${i}`).join('\n')}`));
      case 'contact':
        return tPrint([s.email && `email     ${link(`mailto:${s.email}`, s.email)}`, `linkedin  ${link(s.linkedin, s.linkedin.replace('https://www.', ''))}`,
          `github    ${link(s.github, s.github.replace('https://', ''))}`].filter(Boolean).join('\n'));
      case 'email': case 'mail':
        if (!s.email) return tPrint('Email isn’t listed here. Try linkedin.', 'err');
        return tPrint((await copyText(s.email)) ? `Copied ${esc(s.email)} to your clipboard.` : esc(s.email), 'ok');
      case 'resume': case 'cv': return after(350, '/resume/', 'the résumé');
      case 'github': return after(350, s.github, 'GitHub');
      case 'linkedin': return after(350, s.linkedin, 'LinkedIn');
      case 'ask': return tPrint(arg ? ask(arg) : 'Usage: ask &lt;question&gt;. Try: ask are you free in summer?', arg ? '' : 'err');
      case 'map': case 'graph': {
        const q = arg.trim();
        if ($('[data-map]')) {
          term.close();
          go('/#map');
          if (q) d.dispatchEvent(new CustomEvent('map:focus', { detail: q }));
          return;
        }
        return after(350, `/#map${q ? `/${encodeURIComponent(q)}` : ''}`, 'the career map');
      }
      case 'weather': case 'forecast': {
        try {
          const w = await getSky();
          return tPrint(esc(`${s.location}: ${w.words}${w.temp != null ? `, ${w.temp}°C` : ''}${w.night ? ', after sunset' : ''}.${w.preview ? ' (Preview from the address bar.)' : ''}`) +
            `\n<span class="mute">The dots on the ${link('/', 'home page')} follow Surrey’s weather: rain and snow fall through them, and they dim after sunset.</span>`);
        } catch { return tPrint('Couldn’t reach the weather service. Try again in a minute.', 'err'); }
      }
      case 'theme': {
        const want = ['light', 'dark'].includes(arg) ? arg : theme() === 'dark' ? 'light' : 'dark';
        setTheme(want);
        return tPrint(`Theme: ${want}`, 'ok');
      }
      case 'date': case 'time':
        return tPrint(esc(new Intl.DateTimeFormat('en-CA', { timeZone: s.timeZone, dateStyle: 'full', timeStyle: 'short' }).format(new Date()) + ` in ${s.city}`));
      case 'pwd': return tPrint('/home/dilpreet/portfolio');
      case 'echo': return tPrint(esc(arg));
      case 'sudo':
        if (/hire/i.test(arg)) { tPrint('[sudo] Permission granted. Good call.', 'ok'); return after(1100, '/resume/', 'the résumé'); }
        return tPrint('Permission denied. Try: sudo hire dilpreet', 'err');
      case 'clear': case 'cls': tOut.innerHTML = ''; return;
      case 'exit': case 'quit': case 'q': term.close(); return;
      default:
        if (/\?$/.test(line) || line.split(/\s+/).length > 2) return tPrint(ask(line));
        return tPrint(`command not found: ${esc(c0)}. Type help to see what’s here.`, 'err');
    }
  }

  /* ---------- footer: speed readout and last update ---------- */
  const speed = $('[data-speed]');
  if (speed && performance.getEntriesByType) {
    const show = () => {
      const nav = performance.getEntriesByType('navigation')[0];
      const fcp = performance.getEntriesByType('paint').find(p => p.name === 'first-contentful-paint');
      const bytes = [nav, ...performance.getEntriesByType('resource')].reduce((n, e) => n + ((e && (e.transferSize || e.encodedBodySize)) || 0), 0);
      const ms = Math.round(fcp ? fcp.startTime : nav ? nav.domContentLoadedEventEnd : 0);
      if (ms > 0) speed.textContent = `First paint ${ms} ms · ${Math.max(1, Math.round(bytes / 1024))} KB · measured in your browser`;
    };
    if (d.readyState === 'complete') setTimeout(show, 0);
    else addEventListener('load', () => setTimeout(show, 0), { once: true });
  }
  const updated = $('[data-updated]');
  if (updated && repo) {
    const ago = iso => {
      const secs = (Date.now() - Date.parse(iso)) / 1000, rtf = new Intl.RelativeTimeFormat('en', { numeric: 'always' });
      for (const [unit, n] of [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]) {
        if (secs >= n) return rtf.format(-Math.floor(secs / n), unit);
      }
      return 'just now';
    };
    const show = c => { updated.innerHTML = `Last updated <a href="${esc(c.url)}">${esc(ago(c.date))}</a>`; };
    let cached = null;
    try { cached = JSON.parse(sessionStorage.getItem('dm:updated')); } catch {}
    if (cached?.date) show(cached);
    else idle(() => fetch(`https://api.github.com/repos/${repo}/commits?per_page=1`, { headers: { Accept: 'application/vnd.github+json' } })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(([c]) => {
        const v = { date: c.commit.committer.date, url: c.html_url };
        try { sessionStorage.setItem('dm:updated', JSON.stringify(v)); } catch {}
        show(v);
      })
      .catch(() => {}));
  }

  // Warm the data so the palette, terminal and Ask answer instantly.
  idle(() => getData().catch(() => {}));

  /* ---------- hello, source reader ---------- */
  console.log(
    `%cHi, I’m Dilpreet.%c\nThanks for looking under the hood. This site is plain HTML and CSS plus this one script, generated by a zero-dependency Node build.\n${repo ? `Source: https://github.com/${repo}\n` : ''}Press \` for a terminal or ${isMac ? '⌘K' : 'Ctrl K'} for the command palette.`,
    'font:600 16px/1.7 system-ui,sans-serif', 'font:13px/1.6 system-ui,sans-serif');
})();
