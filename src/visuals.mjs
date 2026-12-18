// Project illustrations, drawn as inline SVG at build time.
// Lines use currentColor; the accent is the project's --pc colour.

const f = n => Math.round(n * 10) / 10;
const svg = (label, body) =>
  `<svg viewBox="0 0 640 400" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

/* ---------- HyperSpace: a real hyperbolic tree on a Poincaré disk ---------- */
const C = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
  conj: a => [a[0], -a[1]],
  abs2: a => a[0] * a[0] + a[1] * a[1],
};
// Möbius re-centring: z ↦ (z − a) / (1 − āz)
const mobius = (z, a) => C.div(C.sub(z, a), C.sub([1, 0], C.mul(C.conj(a), z)));

function hyperbolic() {
  const nodes = [{ z: [0, 0], depth: 0, parent: -1 }];
  const fan = [7, 4, 3, 2];
  const grow = (i, a0, a1) => {
    const n = nodes[i];
    if (n.depth >= fan.length) return;
    const k = fan[n.depth];
    for (let j = 0; j < k; j++) {
      const lo = a0 + (a1 - a0) * j / k, hi = a0 + (a1 - a0) * (j + 1) / k, mid = (lo + hi) / 2;
      const r = Math.tanh((n.depth + 1) * 0.62);
      nodes.push({ z: [r * Math.cos(mid), r * Math.sin(mid)], depth: n.depth + 1, parent: i });
      grow(nodes.length - 1, lo, hi);
    }
  };
  grow(0, -Math.PI / 2, Math.PI * 1.5);
  const kids = i => nodes.flatMap((n, j) => (n.parent === i ? [j] : []));
  // Re-centre on one depth-2 topic, the way a click in HyperSpace would.
  const branch = kids(0)[5], focus = kids(branch)[1];
  const hot = new Set([0, branch, focus, ...kids(focus)]);
  const a = [nodes[focus].z[0] * 0.92, nodes[focus].z[1] * 0.92];
  nodes.forEach(n => { n.w = mobius(n.z, a); });

  const R = 184, cx = 320, cy = 200;
  const P = z => [cx + R * z[0], cy + R * z[1]];
  const geodesic = (p, q) => {
    const [x1, y1] = P(p), [x2, y2] = P(q);
    const cross = p[0] * q[1] - p[1] * q[0];
    if (Math.abs(cross) < 1e-4) return `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
    // The geodesic is the circle through p, q and p's inversion p / |p|².
    const s = C.abs2(p) > 1e-9 ? p : q, inv = [s[0] / C.abs2(s), s[1] / C.abs2(s)];
    const [ax, ay] = p, [bx, by] = q, [kx, ky] = inv;
    const d = 2 * (ax * (by - ky) + bx * (ky - ay) + kx * (ay - by));
    const ux = ((ax * ax + ay * ay) * (by - ky) + (bx * bx + by * by) * (ky - ay) + (kx * kx + ky * ky) * (ay - by)) / d;
    const uy = ((ax * ax + ay * ay) * (kx - bx) + (bx * bx + by * by) * (ax - kx) + (kx * kx + ky * ky) * (bx - ax)) / d;
    const r = Math.hypot(ax - ux, ay - uy) * R;
    const [ox, oy] = P([ux, uy]);
    const sweep = (x1 - ox) * (y2 - oy) - (y1 - oy) * (x2 - ox) > 0 ? 1 : 0;
    return `M${f(x1)} ${f(y1)}A${f(r)} ${f(r)} 0 0 ${sweep} ${f(x2)} ${f(y2)}`;
  };
  let edges = '', hotEdges = '', dots = '', hotDots = '';
  nodes.forEach((n, i) => {
    if (n.parent < 0) return;
    const d = geodesic(nodes[n.parent].w, n.w);
    if (hot.has(i) && hot.has(n.parent)) hotEdges += `<path d="${d}"/>`; else edges += `<path d="${d}"/>`;
  });
  nodes.forEach((n, i) => {
    const [x, y] = P(n.w), k = 1 - C.abs2(n.w), r = f(0.8 + 6.2 * k * k);
    if (hot.has(i)) hotDots += `<circle cx="${f(x)}" cy="${f(y)}" r="${r}"/>`; else dots += `<circle cx="${f(x)}" cy="${f(y)}" r="${r}"/>`;
  });
  const [fx, fy] = P(nodes[focus].w);
  return svg('A hyperbolic tree drawn on a Poincaré disk, re-centred on one topic so its branch fills the middle',
    `<circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--pc)" fill-opacity=".07" stroke="currentColor" stroke-opacity=".3"/>` +
    `<g fill="none" stroke="currentColor" stroke-opacity=".32" stroke-width="1.1">${edges}</g>` +
    `<g fill="none" stroke="var(--pc)" stroke-width="2.6" stroke-linecap="round">${hotEdges}</g>` +
    `<g fill="currentColor" fill-opacity=".62">${dots}</g>` +
    `<g fill="var(--pc)">${hotDots}</g>` +
    `<circle cx="${f(fx)}" cy="${f(fy)}" r="14" fill="none" stroke="var(--pc)" stroke-width="2" stroke-opacity=".5"/>`);
}

/* ---------- LiftSync: the seeded overhead-press plateau ---------- */
function plateau() {
  const X = i => 70 + i * (500 / 7), Y = v => 330 - (v - 45) * 8;
  const bench = [55, 57.5, 60, 62.5, 65, 67.5, 70, 72.5];
  const ohp = [50, 52.5, 55, 57.5, 60, 60, 60, 60];
  const line = vs => vs.map((v, i) => `${i ? 'L' : 'M'}${f(X(i))} ${f(Y(v))}`).join('');
  const grid = [0, 1, 2, 3].map(i => `<path d="M50 ${90 + i * 80}H610"/>`).join('');
  const bx = X(4) - 16;
  return svg('Chart: bench press keeps rising while overhead press stays flat at 60 kg for four weeks, and the coach flags the plateau',
    `<g stroke="currentColor" stroke-opacity=".1">${grid}</g>` +
    `<rect x="${f(bx)}" y="52" width="${f(X(7) + 26 - bx)}" height="292" rx="12" fill="var(--pc)" fill-opacity=".1"/>` +
    `<path d="${line(bench)}" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${line(ohp)}" fill="none" stroke="var(--pc)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>` +
    ohp.map((v, i) => `<circle cx="${f(X(i))}" cy="${f(Y(v))}" r="6" fill="var(--pc)"/>`).join('') +
    `<g font-family="var(--mono, monospace)" font-size="20" fill="currentColor">` +
    `<text x="${f(X(0))}" y="${f(Y(bench[0]) - 18)}" fill-opacity=".6">bench</text>` +
    `<text x="${f(X(0))}" y="${f(Y(ohp[0]) + 36)}" fill="var(--pc)">overhead press</text>` +
    `<text x="${f(bx + 16)}" y="276" fill="var(--pc)">plateau · 60 kg</text>` +
    `<text x="${f(bx + 16)}" y="304" fill-opacity=".55" font-size="17">detect_plateaus()</text></g>`);
}

/* ---------- Exim Cargo Care: port skyline ---------- */
function cranes() {
  const crane = (x, h) =>
    `<path d="M${x} 300V${300 - h}M${x + 34} 300V${300 - h}M${x - 30} ${300 - h}H${x + 120}M${x} ${300 - h + 28}H${x + 34}" />` +
    `<path d="M${x + 96} ${300 - h}V${300 - h + 52}" stroke-width="2"/><rect x="${x + 86}" y="${300 - h + 52}" width="20" height="10" rx="2" fill="currentColor"/>`;
  const box = (x, y, w, o) => `<rect x="${x}" y="${y}" width="${w}" height="22" rx="2" fill="currentColor" fill-opacity="${o}"/>`;
  let stack = '';
  [[330, 278, 70, .55], [402, 278, 70, .3], [474, 278, 70, .5], [366, 254, 70, .35], [438, 254, 70, .6], [402, 230, 70, .25],
   [70, 278, 64, .4], [136, 278, 64, .2]].forEach(b => { stack += box(...b); });
  return svg('Illustration: container cranes and stacked shipping containers at a port at sunrise',
    `<circle cx="470" cy="150" r="64" fill="var(--pc)" fill-opacity=".85"/>` +
    `<path d="M0 300H640V400H0Z" fill="currentColor" fill-opacity=".06"/>` +
    `<g stroke="currentColor" stroke-opacity=".08" stroke-width="2">${[316, 334, 352].map(y => `<path d="M40 ${y}H600"/>`).join('')}</g>` +
    `<g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-opacity=".8">${crane(150, 170)}${crane(250, 210)}</g>` +
    stack + `<rect x="300" y="300" width="300" height="7" fill="var(--pc)" fill-opacity=".6"/>`);
}

/* ---------- AI DJ: Camelot wheel and a bass swap ---------- */
function camelot() {
  const cx = 190, cy = 200, segs = 12;
  let ring = '';
  for (let i = 0; i < segs; i++) {
    const a0 = (i / segs) * Math.PI * 2 - Math.PI / 2 - Math.PI / segs, a1 = a0 + Math.PI * 2 / segs;
    const arc = (r0, r1, hot) => {
      const p = (r, a) => `${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))}`;
      return `<path d="M${p(r0, a0)}L${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z" fill="${hot ? 'var(--pc)' : 'currentColor'}" fill-opacity="${hot ? '.9' : '.06'}" stroke="var(--bg, #fff)" stroke-width="2"/>`;
    };
    ring += arc(96, 150, false) + arc(46, 94, i === 7 || i === 8);
  }
  const t = (i, r, s) => { const a = (i / segs) * Math.PI * 2 - Math.PI / 2; return `<text x="${f(cx + r * Math.cos(a))}" y="${f(cy + r * Math.sin(a) + 5)}" text-anchor="middle">${s}</text>`; };
  let labels = '';
  for (let i = 0; i < segs; i++) labels += t(i, 123, `${i + 1}B`) + t(i, 70, `${i + 1}A`);
  const wave = (y, phase, amp, o) => {
    let d = '';
    for (let x = 0; x <= 230; x += 5) {
      const e = amp(x) * (0.55 + 0.45 * Math.sin(x * 0.31 + phase)) * (0.6 + 0.4 * Math.sin(x * 0.07 + phase * 2));
      d += `M${380 + x} ${f(y - e)}V${f(y + e)}`;
    }
    return `<path d="${d}" stroke="${o ? 'var(--pc)' : 'currentColor'}" stroke-opacity="${o ? 1 : .5}" stroke-width="3" stroke-linecap="round"/>`;
  };
  return svg('Illustration: a Camelot key wheel with neighbouring keys 8A and 9A highlighted, and two waveforms crossfading',
    ring + `<g font-family="var(--mono, monospace)" font-size="14" fill="currentColor" fill-opacity=".6">${labels}</g>` +
    wave(150, 0, x => 34 * (1 - x / 260), false) + wave(250, 1.7, x => 34 * (x / 230), true) +
    `<path d="M380 342C470 342 520 318 610 318" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 6"/>` +
    `<g font-family="var(--mono, monospace)" font-size="19" fill="currentColor" fill-opacity=".65"><text x="380" y="100">track A · 8A</text><text x="380" y="306" fill="var(--pc)" fill-opacity="1">track B · 9A</text><text x="452" y="378">bass swap</text></g>`);
}

/* ---------- MapReduce: map → shuffle → reduce ---------- */
function threads() {
  const lanes = [100, 160, 220, 280];
  const blocks = (y, seed) => [0, 1, 2].map(j => `<rect x="${150 + j * 46 + (seed * 13 + j * 7) % 18}" y="${y - 9}" width="34" height="18" rx="4" fill="${j === seed % 3 ? 'var(--pc)' : 'currentColor'}" fill-opacity="${j === seed % 3 ? .9 : .22}"/>`).join('');
  let map = '', shuffle = '';
  lanes.forEach((y, i) => {
    map += `<path d="M120 ${y}H310" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/>` + blocks(y, i);
    [150, 250].forEach(ty => { shuffle += `<path d="M310 ${y}C380 ${y} 400 ${ty} 460 ${ty}" fill="none" stroke="currentColor" stroke-opacity=".28" stroke-width="1.6"/>`; });
  });
  return svg('Diagram: four map worker threads shuffle their output to two reduce workers',
    `<rect x="40" y="80" width="60" height="220" rx="10" fill="currentColor" fill-opacity=".08"/>` +
    `<g stroke="currentColor" stroke-opacity=".3">${[110, 140, 170, 200, 230, 260].map(y => `<path d="M54 ${y}H86"/>`).join('')}</g>` +
    map + shuffle +
    `<rect x="460" y="128" width="104" height="44" rx="10" fill="var(--pc)" fill-opacity=".9"/><rect x="460" y="228" width="104" height="44" rx="10" fill="var(--pc)" fill-opacity=".9"/>` +
    `<path d="M564 150H600M564 250H600" stroke="currentColor" stroke-opacity=".4" stroke-width="2"/>` +
    `<g font-family="var(--mono, monospace)" font-size="19" fill="currentColor" fill-opacity=".65"><text x="40" y="338">input</text><text x="150" y="338">map</text><text x="340" y="338">shuffle</text><text x="460" y="338">reduce</text></g>` +
    `<g font-family="var(--mono, monospace)" font-size="17" fill="#fff"><text x="512" y="156" text-anchor="middle">reduce 0</text><text x="512" y="256" text-anchor="middle">reduce 1</text></g>`);
}

export const visuals = { hyperbolic, plateau, cranes, camelot, threads };
export const drawVisual = name => (visuals[name] ? visuals[name]() : '');
