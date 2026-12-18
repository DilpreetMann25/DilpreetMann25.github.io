// The career map's graph: every project, job, course, skill and hobby on the site,
// with an edge wherever the content connects two of them. Built from src/content.mjs,
// so the map changes when the content does.

import { site, projects, experience, education, awards, skills, beyond } from './content.mjs';

const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/\+/g, 'p').replace(/#/g, 'sharp').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const key = s => String(s).toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();
const plain = s => String(s ?? '').replace(/`/g, '');
const list = xs => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const shortCourse = name => name.replace(/^Introduction to /, '').replace(/^Special Topics: /, '');

// Links the content implies but doesn't spell out as tags.
// Courses: from the MapReduce write-up ("POSIX threads, sockets, CMake and x86-64 assembly
// across CMPT 201 and CMPT 295") and the course names themselves.
const COURSE_SKILLS = {
  'CMPT 201': ['pthreads and thread pools', 'POSIX sockets', 'CMake'],
  'CMPT 295': ['x86-64 assembly'],
  'CMPT 419': ['Numerical methods for PDEs'],
  'MATH 232': ['Linear algebra'],
};
// Shorter names for the disk, where space is tight. The panel shows the full name.
const SHORT = {
  'Gemini API tool-calling agents': 'Gemini agents', 'Retrieval with citations': 'Cited retrieval', 'pthreads and thread pools': 'pthreads',
  'Mutexes and condition variables': 'Mutexes', 'Manual memory management': 'Memory management', 'Struct-of-arrays layout': 'Struct of arrays',
  'Möbius transforms and the Poincaré disk': 'Möbius transforms', 'Numerical methods for PDEs': 'Numerical PDEs',
  'Digital filters and signal processing': 'Digital filters', 'SciPy signal processing': 'SciPy', 'GitHub Actions CI/CD': 'GitHub Actions',
  'Data Structures and Programming': 'Data Structures',
};
// Hobbies: which project or skill each one led to.
const HOBBY_LINKS = {
  DJing: ['ai-dj'],
  Gym: ['liftsync'],
  Bhabhi: ['bhabhi'],
  'Making videos': ['ElevenLabs API', 'Remotion'],
};

export function careerGraph() {
  const nodes = [], at = new Map(), edges = new Set();
  const add = (id, n) => {
    if (!at.has(id)) { at.set(id, nodes.length); nodes.push({ id, ...n }); }
    return id;
  };
  const link = (a, b) => {
    if (!a || !b || a === b) return;
    const x = at.get(a), y = at.get(b);
    if (x === undefined || y === undefined) throw new Error(`career map: no node ${x === undefined ? a : b}`);
    edges.add(x < y ? `${x},${y}` : `${y},${x}`);
  };

  add('me', { label: site.name, type: 'me', kind: site.role, desc: site.tagline, href: '/#about', go: 'About me' });

  /* ---------- the five branches ---------- */
  const skillCount = skills.reduce((n, g) => n + g.items.length, 0);
  [
    ['h-projects', 'Projects', '/#work', `${projects.length} projects. Pick one to see the skills behind it.`],
    ['h-experience', 'Experience', '/#experience', `${list(experience.map(e => e.org))}.`],
    ['h-education', 'Education', '/#education', `${education.degree}, ${education.when}.`, education.school],
    ['h-skills', 'Skills', '/#skills', `${skillCount} skills in ${skills.length} groups. Pick one to see where I used it.`],
    ['h-beyond', 'Beyond code', '/#beyond', `${list(beyond.map(b => b.title))}.`],
  ].forEach(([id, label, href, desc, title]) => {
    add(id, { label, title, type: 'hub', kind: 'Section', desc, href, go: `Go to ${label}` });
    link('me', id);
  });

  /* ---------- skills ---------- */
  const skillAt = new Map();
  skills.forEach(g => {
    const gid = add(`g-${slug(g.group)}`, { label: g.group, type: 'group', kind: 'Skill group', desc: `${g.items.join(', ')}.`, href: '/#skills', go: 'See all my skills' });
    link('h-skills', gid);
    g.items.forEach(item => {
      const label = SHORT[item] || item.replace(/\s*\(.*\)$/, '');
      const id = add(`s-${slug(label)}`, { label, title: item, type: 'skill', kind: `Skill · ${g.group}`, href: '/#skills', go: 'See all my skills' });
      link(gid, id);
      skillAt.set(key(item), id);
    });
  });
  const ALIAS = { html: 'html css', css: 'html css' };
  const skillFor = name => {
    const k = ALIAS[key(name)] || key(name);
    if (skillAt.has(k)) return skillAt.get(k);
    for (const [item, id] of skillAt) if (item.startsWith(`${k} `)) return id;
    return null;
  };

  /* ---------- projects ---------- */
  projects.forEach(p => {
    const href = p.page ? `/projects/${p.slug}/` : (p.links[0] && p.links[0].href) || '/#work';
    const id = add(`p-${p.slug}`, {
      label: p.title.replace(/ Mixing System$/, '').replace(/ Concurrency Engine$/, '').replace(/ Performance Evaluation$/, ''),
      title: p.title, type: 'project', kind: 'Project', color: p.color || '',
      sub: [p.kicker, p.date && !p.kicker.toLowerCase().includes(p.date.toLowerCase()) ? p.date : ''].filter(Boolean).join(' · '), desc: plain(p.summary),
      href, go: p.page ? 'Read the write-up' : p.links[0] ? 'See the code' : 'See it under Selected work',
    });
    link('h-projects', id);
    p.tags.forEach(t => {
      // A tag that isn't in the skills list (like Local SEO) still gets its own node.
      const sid = skillFor(t) || add(`s-${slug(t)}`, { label: t, type: 'skill', kind: 'Skill', href, go: `See it in ${p.title}` });
      link(id, sid);
    });
  });

  /* ---------- experience ---------- */
  experience.forEach(e => {
    const id = add(`j-${slug(e.org)}`, {
      label: e.org, type: 'job', kind: e.badge === 'Incoming' ? 'Experience · incoming' : 'Experience',
      sub: `${e.role} · ${e.when}`, desc: e.bullets.length ? e.bullets.join(' ') : `${e.team ? `${e.team}, ` : ''}${e.where}.`,
      href: '/#experience', go: 'See my experience',
    });
    link('h-experience', id);
    // The Exim Cargo Care job and the Exim Cargo Care website are the same work.
    const same = projects.find(p => p.title === e.org);
    if (same) link(id, `p-${same.slug}`);
  });

  /* ---------- education ---------- */
  education.coursework.forEach(([code, name]) => {
    const id = add(`c-${slug(code)}`, {
      label: SHORT[name] || shortCourse(name), title: name, type: 'course', kind: `Course · ${code}`,
      desc: `Relevant coursework at ${education.school}.`, href: '/#education', go: 'See my coursework',
    });
    link('h-education', id);
    (COURSE_SKILLS[code] || []).forEach(s => link(id, skillFor(s)));
  });
  // Projects that name a course ("CMPT 276 team web app") connect to it.
  projects.forEach(p => {
    const text = [p.summary, p.date, ...(p.facts || []).map(f => f[1])].join(' ');
    for (const [code] of education.coursework) if (text.includes(code)) link(`p-${p.slug}`, `c-${slug(code)}`);
  });
  awards.forEach(a => {
    const project = projects.find(p => a.href === `/projects/${p.slug}/`);
    const id = add(`a-${slug(a.title)}`, {
      label: project ? `${a.title.split(',')[0]}, ${a.detail.split(',')[0]}` : a.title,
      title: a.title, type: 'award', kind: 'Award', desc: `${a.detail}.`,
      href: a.href || '/#education', go: project ? `See ${project.title}` : 'See my awards',
    });
    link(project ? `p-${project.slug}` : 'h-education', id);
  });

  /* ---------- beyond code ---------- */
  beyond.forEach(b => {
    const id = add(`b-${slug(b.title)}`, {
      label: b.title, type: 'hobby', kind: 'Beyond code', desc: b.text,
      href: b.href || '/#beyond', go: b.href ? 'See the profile' : 'See Beyond code',
    });
    link('h-beyond', id);
    (HOBBY_LINKS[b.title] || []).forEach(t => link(id, at.has(`p-${t}`) ? `p-${t}` : skillFor(t)));
  });

  /* ---------- describe each skill by where it shows up ---------- */
  const adj = nodes.map(() => []);
  for (const e of edges) { const [x, y] = e.split(',').map(Number); adj[x].push(y); adj[y].push(x); }
  nodes.forEach((n, i) => {
    if (n.type !== 'skill') return;
    const near = t => adj[i].map(j => nodes[j]).filter(m => m.type === t).map(m => m.title || m.label);
    const used = near('project'), courses = near('course'), hobbies = near('hobby');
    const group = n.kind.startsWith('Skill · ') ? n.kind.slice(8) : '';
    n.desc = [
      used.length ? `Used in ${list(used)}.` : group ? `Listed under my ${group} skills.` : '',
      courses.length ? `Covered in ${list(courses)}.` : '',
      hobbies.length ? `Also part of ${list(hobbies.map(h => h.toLowerCase()))}.` : '',
    ].filter(Boolean).join(' ');
  });

  return {
    nodes: nodes.map(({ id, label, title, type, kind, sub, desc, href, go, color }) =>
      Object.fromEntries(Object.entries({ id, label, title: title !== label ? title : undefined, type, kind, sub, desc, href, go, color })
        .filter(([, v]) => v !== undefined && v !== ''))),
    edges: [...edges].map(e => e.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]),
  };
}
