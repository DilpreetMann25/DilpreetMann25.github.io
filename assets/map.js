// Career map: everything on this site on a Poincaré disk, the geometry behind HyperSpace.
// The build imports this file to draw the first frame into the page. In the browser it adds
// the interaction: click anything to glide it to the centre, drag to look around.
// No dependencies, and the page reads fine without it.

export const R = 300; // disk radius in SVG units
const STEP = 0.62; // tree level k sits at Euclidean radius tanh(STEP·k)
const RANK = { hub: 0, me: 1, project: 2, job: 3, award: 4, course: 5, group: 6, skill: 7, hobby: 8 };
const TAU = Math.PI * 2;
const f1 = n => Math.round(n * 10) / 10;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const abs2 = z => z[0] * z[0] + z[1] * z[1];

/* ---------- geometry on the unit disk ---------- */
// z ↦ (z − a) / (1 − āz): a rigid motion of the hyperbolic plane that moves a to the centre.
export function mobius(z, a) {
  const nx = z[0] - a[0], ny = z[1] - a[1];
  const dx = 1 - (a[0] * z[0] + a[1] * z[1]), dy = -(a[0] * z[1] - a[1] * z[0]);
  const dd = dx * dx + dy * dy;
  return [(nx * dx + ny * dy) / dd, (ny * dx - nx * dy) / dd];
}

// The geodesic from p to q: an arc of the circle through p, q and the inversion of one of
// them in the rim, so it meets the rim at right angles. Through the centre it is straight.
export function geodesic(p, q) {
  const x1 = p[0] * R, y1 = p[1] * R, x2 = q[0] * R, y2 = q[1] * R;
  const line = `M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}`;
  if (Math.abs(p[0] * q[1] - p[1] * q[0]) < 1e-5) return line;
  const s = abs2(p) < abs2(q) && abs2(p) > 1e-8 ? p : q, n = abs2(s);
  const k = [s[0] / n, s[1] / n], [ax, ay] = p, [bx, by] = q, [kx, ky] = k;
  const d = 2 * (ax * (by - ky) + bx * (ky - ay) + kx * (ay - by));
  if (Math.abs(d) < 1e-9) return line;
  const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, k2 = kx * kx + ky * ky;
  const ux = (a2 * (by - ky) + b2 * (ky - ay) + k2 * (ay - by)) / d;
  const uy = (a2 * (kx - bx) + b2 * (ax - kx) + k2 * (bx - ax)) / d;
  const r = Math.hypot(ax - ux, ay - uy) * R;
  if (!Number.isFinite(r) || r > 1e5) return line;
  const sweep = (x1 - ux * R) * (y2 - uy * R) - (y1 - uy * R) * (x2 - ux * R) > 0 ? 1 : 0;
  return `M${f1(x1)} ${f1(y1)}A${f1(r)} ${f1(r)} 0 0 ${sweep} ${f1(x2)} ${f1(y2)}`;
}

/* ---------- the tree around one focus, and where everything sits ---------- */
export function neighbours(g) {
  const adj = g.nodes.map(() => []);
  for (const [a, b] of g.edges) { adj[a].push(b); adj[b].push(a); }
  const rank = i => RANK[g.nodes[i].type] ?? 9;
  adj.forEach(l => l.sort((x, y) => rank(x) - rank(y) || x - y));
  return adj;
}

// Breadth-first from the focus, so everything one step away sits in the first ring.
// Each branch gets a wedge sized by the square root of how much hangs off it, and
// ring k sits at tanh(STEP·k): the rings crowd toward the rim, as in hyperbolic space.
export function layout(g, adj, focus, turn = 0) {
  const n = g.nodes.length, parent = new Array(n).fill(-1), kids = g.nodes.map(() => []), order = [focus];
  const seen = new Uint8Array(n);
  seen[focus] = 1;
  for (let h = 0; h < order.length; h++) {
    for (const j of adj[order[h]]) if (!seen[j]) { seen[j] = 1; parent[j] = order[h]; kids[order[h]].push(j); order.push(j); }
  }
  const size = new Array(n).fill(1);
  for (let h = order.length - 1; h > 0; h--) size[parent[order[h]]] += size[order[h]];
  const pos = new Array(n).fill(null);
  pos[focus] = [0, 0];
  const place = (i, a0, a1, depth) => {
    if (!kids[i].length) return;
    const total = kids[i].reduce((t, c) => t + Math.sqrt(size[c]), 0), r = Math.tanh(STEP * (depth + 1));
    let a = a0;
    for (const c of kids[i]) {
      const span = (a1 - a0) * Math.sqrt(size[c]) / total, mid = a + span / 2 + turn;
      pos[c] = [r * Math.cos(mid), r * Math.sin(mid)];
      place(c, a, a + span, depth + 1);
      a += span;
    }
  };
  place(focus, -Math.PI / 2, Math.PI * 1.5, 0);
  for (let i = 0; i < n; i++) pos[i] ||= [0.999, 0];
  return { pos, parent, focus };
}

/* ---------- drawing ---------- */
const shrink = z => Math.max(0, 1 - abs2(z)); // how big things look at z
const dotR = s => 1.6 + 8.6 * s;
// Label text grows a little on narrow screens, where the whole disk is drawn smaller.
const fontOf = (s, scale) => (9 + 10 * s) * Math.min(1.45, Math.max(1, 0.85 / scale));

// Where each label goes: 0 hidden, 1 below its dot, 2 right, 3 left, 4 above.
// Nearest the centre first; each takes the first spot that stays on the disk and
// clears the labels already placed. The rim stays unlabelled until you hover it.
const spot = (k, x, y, r, fs, w) => {
  const base = k === 1 ? y + r + fs * 0.95 : k === 4 ? y - r - fs * 0.45 : y + fs * 0.35;
  const x0 = k === 2 ? x + r + 4 : k === 3 ? x - r - 4 - w : x - w / 2;
  return [x0, base - fs * 0.85, x0 + w, base + fs * 0.25];
};
const labelAt = (k, r, fs) => (k === 2 ? [r + 4, fs * 0.35, 'start'] : k === 3 ? [-r - 4, fs * 0.35, 'end'] : k === 4 ? [0, -r - fs * 0.45, 'middle'] : [0, r + fs * 0.95, 'middle']);
export function labels(g, pos, focus, scale = 0.8, force = -1) {
  const pin = i => (i === focus ? 2 : i === force ? 1 : 0);
  const order = pos.map((_, i) => i).sort((a, b) => pin(b) - pin(a) || abs2(pos[a]) - abs2(pos[b]) || a - b);
  const boxes = [], place = new Uint8Array(pos.length), lim = R + 6;
  for (const i of order) {
    const s = shrink(pos[i]), fs = fontOf(s, scale);
    if (!pin(i) && (s < 0.15 || fs * scale < 8)) continue; // the rim, or too small to read
    const r = dotR(s), x = pos[i][0] * R, y = pos[i][1] * R, w = g.nodes[i].label.length * fs * 0.55 + 4;
    for (const k of [1, 2, 3, 4]) {
      const b = spot(k, x, y, r, fs, w);
      if (b[0] < -lim || b[2] > lim || b[1] < -lim || b[3] > lim) continue;
      if (boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
      place[i] = k;
      boxes.push(b);
      break;
    }
    if (!place[i] && pin(i)) { place[i] = 1; boxes.push(spot(1, x, y, r, fs, w)); }
  }
  return place;
}

const ariaFor = (g, focus) => `Map of my projects, jobs, courses, skills and hobbies on a Poincaré disk, centred on ${g.nodes[focus].title || g.nodes[focus].label}`;

export function drawMap(g, st, scale = 0.8) {
  const { pos, parent, focus } = st, place = labels(g, pos, focus, scale);
  const edges = parent.map((p, i) => `<path data-e="${i}" d="${p < 0 ? '' : geodesic(pos[p], pos[i])}"${p === focus ? ' class="near"' : ''}/>`).join('');
  const nodes = g.nodes.map((n, i) => {
    const s = shrink(pos[i]), r = dotR(s), fs = fontOf(s, scale), [tx, ty, anchor] = labelAt(place[i], r, fs);
    return `<g class="mn t-${n.type}${i === focus ? ' focus' : ''}" data-i="${i}" transform="translate(${f1(pos[i][0] * R)} ${f1(pos[i][1] * R)})"${n.color ? ` style="--nc:${esc(n.color)}"` : ''}>` +
      `<circle class="hit" r="${f1(Math.max(r + 5, 10))}"/><circle class="dot" r="${f1(r)}"/>` +
      `<text x="${f1(tx)}" y="${f1(ty)}" text-anchor="${anchor}" font-size="${f1(fs)}"${place[i] ? '' : ' class="off"'}>${esc(n.label)}</text></g>`;
  }).join('');
  const v = R + 14;
  return `<svg class="map-svg" viewBox="${-v} ${-v} ${2 * v} ${2 * v}" role="img" aria-label="${esc(ariaFor(g, focus))}">` +
    `<circle class="map-disk" r="${R}"/><g class="map-edges">${edges}</g><g class="map-nodes">${nodes}</g></svg>`;
}

export function panelHTML(g, adj, i) {
  const n = g.nodes[i];
  return `<p class="map-kind">${esc(n.kind)}</p>
        <h3 class="map-title" tabindex="-1">${esc(n.title || n.label)}</h3>
        ${n.sub ? `<p class="map-sub">${esc(n.sub)}</p>` : ''}
        ${n.desc ? `<p class="map-desc">${esc(n.desc)}</p>` : ''}
        ${n.href ? `<p class="map-go"><a href="${esc(n.href)}">${esc(n.go || 'Open')}<span aria-hidden="true">→</span></a></p>` : ''}
        <h4 class="map-h">Connected to</h4>
        <ul class="map-nb">${adj[i].map(j => {
    const m = g.nodes[j];
    return `<li><a href="${esc(m.href || '#map')}" data-map-to="${j}"${m.color ? ` style="--nc:${esc(m.color)}"` : ''}><i class="sw t-${m.type}" aria-hidden="true"></i>${esc(m.label)}</a></li>`;
  }).join('')}</ul>`;
}

/* ---------- in the browser ---------- */
function init() {
  const root = document.querySelector('[data-map]');
  const dataEl = root && root.querySelector('.map-data');
  if (!dataEl) return;
  const g = JSON.parse(dataEl.textContent), adj = neighbours(g), n = g.nodes.length;
  const svg = root.querySelector('.map-svg'), panel = root.querySelector('.map-panel'), cap = root.querySelector('.map-cap');
  const back = root.querySelector('[data-map-back]'), home = root.querySelector('[data-map-home]'), status = root.querySelector('[data-map-status]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const me = g.nodes.findIndex(x => x.type === 'me');
  const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();

  const els = [...svg.querySelectorAll('.mn')].map(el => ({ g: el, dot: el.querySelector('.dot'), hit: el.querySelector('.hit'), text: el.querySelector('text') }));
  const paths = [...svg.querySelectorAll('.map-edges path')];
  let st = layout(g, adj, me), hover = -1, anim = 0, scale = 0.8;
  const hist = [];

  function paint() {
    const { pos, parent, focus } = st, place = labels(g, pos, focus, scale, hover);
    for (let i = 0; i < n; i++) {
      const z = pos[i], s = shrink(z), r = dotR(s), fs = fontOf(s, scale), e = els[i], [tx, ty, anchor] = labelAt(place[i], r, fs);
      e.g.setAttribute('transform', `translate(${f1(z[0] * R)} ${f1(z[1] * R)})`);
      e.dot.setAttribute('r', f1(r));
      e.hit.setAttribute('r', f1(Math.max(r + 5, 10)));
      e.text.setAttribute('x', f1(tx));
      e.text.setAttribute('y', f1(ty));
      e.text.setAttribute('text-anchor', anchor);
      e.text.setAttribute('font-size', f1(fs));
      e.text.classList.toggle('off', !place[i]);
      const p = parent[i], path = paths[i];
      path.setAttribute('d', p < 0 ? '' : geodesic(pos[p], z));
      path.classList.toggle('near', p >= 0 && (p === focus || i === focus));
      path.classList.toggle('lit', p >= 0 && hover >= 0 && (p === hover || i === hover));
    }
  }

  function describe(i) {
    panel.innerHTML = panelHTML(g, adj, i);
    const x = g.nodes[i];
    if (cap) cap.innerHTML = `<span>${esc(x.kind)}</span>${esc(x.title || x.label)}`;
    svg.setAttribute('aria-label', ariaFor(g, i));
    els.forEach((e, k) => e.g.classList.toggle('focus', k === i));
    back.hidden = !hist.length;
    home.hidden = i === me;
    if (status) status.textContent = `Centred on ${x.title || x.label}. Connected to ${adj[i].length}.`;
  }

  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const easeOut = t => 1 - (1 - t) ** 3;
  const turnTo = (z0, z1, e) => {
    const r0 = Math.sqrt(abs2(z0)), r1 = Math.sqrt(abs2(z1));
    let a0 = Math.atan2(z0[1], z0[0]), a1 = Math.atan2(z1[1], z1[0]);
    if (r0 < 1e-6) a0 = a1;
    if (r1 < 1e-6) a1 = a0;
    const da = ((a1 - a0 + Math.PI * 3) % TAU) - Math.PI, r = r0 + (r1 - r0) * e, a = a0 + da * e;
    return [r * Math.cos(a), r * Math.sin(a)];
  };

  // Glide the clicked node to the centre along a Möbius path, then let its own
  // neighbours fan out around it, keeping the branch you came from on the same side.
  function focusOn(i, { remember = true, moveFocus = false } = {}) {
    if (i < 0 || i >= n) return;
    cancelAnimationFrame(anim);
    if (remember && i !== st.focus) { hist.push(st.focus); if (hist.length > 40) hist.shift(); }
    const prev = st.focus, from = st.pos, a = from[i], oldParent = st.parent;
    const mid = from.map(z => mobius(z, a));
    let next = layout(g, adj, i);
    let k = prev;
    while (k >= 0 && next.parent[k] !== i) k = next.parent[k];
    if (k >= 0 && abs2(mid[prev]) > 1e-8) {
      const want = Math.atan2(mid[prev][1], mid[prev][0]), have = Math.atan2(next.pos[k][1], next.pos[k][0]);
      next = layout(g, adj, i, want - have);
    }
    describe(i);
    if (moveFocus) panel.querySelector('.map-title').focus({ preventScroll: true });
    if (reduce.matches) { st = next; paint(); return; }
    const d1 = 260 + 360 * Math.sqrt(abs2(a)), d2 = 620, t0 = performance.now();
    const frame = now => {
      const t = now - t0;
      if (t < d1) {
        const e = easeInOut(t / d1), ae = [a[0] * e, a[1] * e];
        st = { pos: from.map(z => mobius(z, ae)), parent: oldParent, focus: i };
      } else {
        const e = easeOut(Math.min(1, (t - d1) / d2));
        st = { pos: mid.map((z, j) => turnTo(z, next.pos[j], e)), parent: next.parent, focus: i };
      }
      paint();
      if (t < d1 + d2) anim = requestAnimationFrame(frame);
      else { st = next; paint(); anim = 0; }
    };
    anim = requestAnimationFrame(frame);
  }

  const find = q => {
    const w = norm(q);
    if (!w) return -1;
    const hits = g.nodes.map((x, i) => {
      const names = [x.id.slice(2), x.label, x.title || ''].map(norm);
      const score = names.includes(w) ? 3 : names.some(s => s.startsWith(w)) ? 2 : names.some(s => s.includes(w)) ? 1 : 0;
      return { i, score, rank: RANK[x.type] ?? 9 };
    }).filter(h => h.score);
    hits.sort((p, q2) => q2.score - p.score || p.rank - q2.rank || p.i - q2.i);
    return hits.length ? hits[0].i : -1;
  };

  /* clicks, drags and hovers on the disk */
  const toDisk = e => {
    const r = svg.getBoundingClientRect(), v = R + 14;
    const x = ((e.clientX - r.left) / r.width) * 2 * v - v, y = ((e.clientY - r.top) / r.height) * 2 * v - v;
    let z = [x / R, y / R];
    const m = abs2(z);
    if (m > 0.94) z = [z[0] * 0.97 / Math.sqrt(m), z[1] * 0.97 / Math.sqrt(m)];
    return z;
  };
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, last: toDisk(e), moved: false, touch: e.pointerType === 'touch' };
  });
  svg.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
      if (drag.touch) { drag = null; return; } // on touch screens a drag scrolls the page
      drag.moved = true;
      cancelAnimationFrame(anim);
      svg.setPointerCapture(e.pointerId);
      svg.classList.add('dragging');
    }
    const z = toDisk(e), back2 = [-z[0], -z[1]];
    st = { ...st, pos: st.pos.map(p => mobius(mobius(p, drag.last), back2)) };
    drag.last = z;
    paint();
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const wasDrag = drag.moved;
    drag = null;
    svg.classList.remove('dragging');
    if (!wasDrag && e.type === 'pointerup') {
      const node = e.target instanceof Element && e.target.closest('.mn');
      if (node) focusOn(+node.dataset.i);
    }
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', endDrag);
  svg.addEventListener('pointerover', e => {
    const node = e.target instanceof Element && e.target.closest('.mn');
    const i = node ? +node.dataset.i : -1;
    if (i !== hover && !drag?.moved) { hover = i; if (!anim) paint(); }
  });
  svg.addEventListener('pointerleave', () => { if (hover >= 0) { hover = -1; if (!anim) paint(); } });

  /* the panel, and the buttons under the disk */
  panel.addEventListener('click', e => {
    const a = e.target instanceof Element && e.target.closest('[data-map-to]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    focusOn(+a.dataset.mapTo, { moveFocus: true });
  });
  back.addEventListener('click', () => { if (hist.length) focusOn(hist.pop(), { remember: false }); });
  home.addEventListener('click', () => focusOn(me));
  root.querySelectorAll('[data-js-only]').forEach(el => { el.hidden = false; });

  // From the terminal ("map python") and from links like /#map/liftsync.
  document.addEventListener('map:focus', e => { const i = find(e.detail); if (i >= 0) focusOn(i); });
  const fromHash = () => {
    const m = /^#map\/(.+)$/.exec(location.hash);
    if (!m) return;
    const i = find(decodeURIComponent(m[1]));
    document.getElementById('map')?.scrollIntoView({ block: 'start' });
    if (i >= 0) focusOn(i);
  };
  addEventListener('hashchange', fromHash);

  new ResizeObserver(() => {
    const w = svg.getBoundingClientRect().width;
    if (w) { scale = w / (2 * R + 28); if (!anim) paint(); }
  }).observe(svg);
  describe(me);
  fromHash();
}

if (typeof document !== 'undefined') init();
