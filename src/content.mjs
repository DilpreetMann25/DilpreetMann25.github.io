// Everything the site says lives in this file.
// Edit it, then run `node src/build.mjs` to regenerate the pages.
// Write plain text: the build escapes it. Use `code` only where noted.

export const site = {
  url: 'https://dilpreetmann25.github.io',
  name: 'Dilpreet Mann',
  fullName: 'Dilpreet Singh Mann',
  // Shown on the site and in "Copy email". Set to '' to hide every email button.
  email: 'dilpreetmann2004@gmail.com',
  github: 'https://github.com/DilpreetMann25',
  githubUser: 'DilpreetMann25',
  repo: 'DilpreetMann25/DilpreetMann25.github.io',
  linkedin: 'https://www.linkedin.com/in/dilpreet-mann',
  chess: 'https://www.chess.com/member/dilpreetmann',
  city: 'Surrey',
  location: 'Surrey, BC',
  region: 'Metro Vancouver, Canada',
  timeZone: 'America/Vancouver',
  role: 'Computing Science student at SFU',
  tagline: 'Third-year SFU Computing Science student building full-stack apps, AI agents and systems software.',
  description: 'Dilpreet Mann is a third-year Computing Science student at Simon Fraser University building full-stack apps, AI agents and systems software in C, C++, Python and TypeScript.',
  status: [
    { text: 'Incoming co-op at Fraser Health, Jan 2027' },
    { live: true, text: 'Open to Summer and Fall 2027 terms' },
  ],
  openTo: 'Co-op and internship terms from Summer and Fall 2027 in software and web development, AI, data and cloud.',
  relocate: 'Open to relocating to Toronto or Winnipeg.',
  spokenLanguages: ['English', 'Hindi', 'Punjabi'],
  about: [
    'I’m a third-year Computing Science student at Simon Fraser University, based in Surrey, BC.',
    'I like building software that ends up in real use. My main personal project, LiftSync, is a cloud fitness and nutrition platform where a Gemini-powered agent turns plain-English entries into workout logs and macro tracking and digs into your own training data to diagnose plateaus, running on FastAPI, PostgreSQL and AWS. At StormHacks 2026, my first hackathon, my team built HyperSpace in 24 hours: a knowledge-graph explorer rendered in hyperbolic space that placed 2nd in the TiDB x AI track. I also built and launched the website for my family’s customs clearing and freight forwarding business in Ludhiana, India.',
    'On the lower-level side, I’ve written a multi-threaded MapReduce engine in C and a spell checker in C++ built on my own hash table. In January 2027 I start as a Junior Business Analyst Co-op on Fraser Health’s Collaboration Technologies team.',
  ],
};

// The four numbers under the hero. Keep them true and checkable.
export const highlights = [
  { big: '2nd', label: 'place at StormHacks 2026', sub: 'TiDB x AI Open Build track, my first hackathon', href: '/projects/hyperspace/' },
  { big: '5,635', label: 'topics on one screen', sub: 'HyperSpace’s Poincaré-disk renderer', href: '/projects/hyperspace/' },
  { big: '57', label: 'tests on every push', sub: 'LiftSync’s CI, with no network calls', href: '/projects/liftsync/' },
  { big: 'Live', label: 'business website', sub: 'eximcargocare.live, built with Astro', href: '/projects/exim-cargo-care/' },
];

// Projects with `page: true` get a case-study page at /projects/<slug>/.
// `visual` picks the illustration drawn by the build (see src/visuals.mjs).
export const projects = [
  {
    slug: 'hyperspace',
    page: true,
    featured: true,
    title: 'HyperSpace',
    kicker: 'Knowledge-graph explorer in hyperbolic space',
    award: '2nd place, TiDB x AI track',
    date: 'Oct 2026',
    context: 'StormHacks 2026 · 24 hours · team of 3',
    role: 'Geometry core and canvas renderer',
    tags: ['TypeScript', 'HTML5 Canvas', 'Next.js', 'TiDB', 'Gemini API'],
    visual: 'hyperbolic',
    color: '#3b5bdb',
    summary: '5,635 Wikipedia topics on a Poincaré disk. Click any topic and the whole map re-centres around it, so a huge hierarchy fits on one screen. Placed 2nd in the TiDB x AI track at StormHacks 2026.',
    links: [{ label: 'Code on GitHub', href: 'https://github.com/nav175/HyperSpace' }],
    resume: [
      'Wrote the geometry core and canvas renderer for a 3-person, 24-hour build (2nd place, StormHacks 2026) that lays out 5,600+ topics in the Poincaré disk.',
      'Implemented the Lamping–Rao hyperbolic tree layout and complex-number Möbius transforms that re-centre the whole map on any node; camera flights move along geodesics at constant hyperbolic speed.',
      'Kept frames smooth with struct-of-arrays typed buffers, an on-demand render loop and overlap-culled labels.',
    ],
    facts: [
      ['Event', 'StormHacks 2026, SFU Burnaby'],
      ['Result', '2nd place, TiDB x AI Open Build track'],
      ['Built in', '24 hours'],
      ['Team', 'Null Pointers: Karn, Navjot and me'],
      ['My part', 'Geometry core and canvas renderer'],
      ['Stack', 'TypeScript, HTML5 Canvas, Next.js, TiDB, Gemini, ElevenLabs'],
    ],
    lede: 'Large knowledge collections are hard to navigate. Lists hide how ideas connect, and node diagrams turn into hairballs past a few hundred nodes. HyperSpace puts 5,635 Wikipedia topics about artificial intelligence on a Poincaré disk instead: whatever you focus on grows into the readable centre, and every other branch stays in view, compressed toward the rim.',
    sections: [
      { h: 'Why hyperbolic space', p: ['In hyperbolic space the room available grows exponentially with distance from the centre, the same way a tree’s node count grows with depth. So the whole hierarchy fits in one view, with the focus large and its context small, instead of zooming in and losing your place.'] },
      { h: 'My part: the geometry and the renderer', p: ['I wrote the geometry core and the canvas renderer.'], list: [
        'Laid the tree out with the Lamping–Rao hyperbolic layout: each node fans its children inside a wedge of its own local frame, sized by subtree weight.',
        'Re-centring applies the disk automorphism `z ↦ (z − a) / (1 − āz)`, so clicking any topic glides it to the centre. Camera flights follow geodesics at constant hyperbolic speed.',
        'Edges are drawn as circular arcs that meet the rim at right angles: true geodesics, not straight lines.',
      ] },
      { h: 'Keeping 5,635 nodes smooth', list: [
        'Struct-of-arrays typed buffers: Float64 for the layout maths, Float32 for screen space.',
        'An on-demand render loop that only redraws when something changes and idles otherwise.',
        'Labels placed by the room available and culled when they would overlap.',
      ] },
      { h: 'What the team built around it', p: ['Hybrid search in TiDB, with vector and BM25 full-text queries running side by side; an Ask feature where Gemini answers only from the topics TiDB retrieved and cites each one; branches that Gemini grows on demand; and spoken summaries with ElevenLabs.'] },
      { h: 'Result', p: ['2nd place in the TiDB x AI Open Build track at StormHacks 2026, SFU Burnaby. It was my first hackathon, built in 24 hours by Karn, Navjot and me.'] },
    ],
  },
  {
    slug: 'liftsync',
    page: true,
    featured: true,
    title: 'LiftSync',
    kicker: 'AI strength and nutrition coach',
    date: 'May – Jul 2026',
    context: 'Personal project',
    role: 'Lead engineer',
    tags: ['Python', 'FastAPI', 'PostgreSQL 16', 'React', 'AWS', 'Gemini API'],
    visual: 'plateau',
    color: '#e03131',
    summary: 'Logs training and nutrition, then lets an AI coach query your own data to diagnose plateaus and write a corrective training block. Deployed on AWS, with 57 tests running on every push.',
    links: [
      { label: 'Live demo', href: 'https://44-215-19-13.sslip.io' },
      { label: 'Code on GitHub', href: 'https://github.com/DilpreetMann25/LiftSync' },
    ],
    resume: [
      'Built a Gemini tool-calling agent on a FastAPI and PostgreSQL backend that investigates a lifter’s own data to diagnose plateaus and write corrective training blocks.',
      'Runs on AWS EC2 and RDS behind Nginx and HTTPS, deployed from GitHub Actions via OIDC and SSM with no SSH.',
      'Designed the schema for analytics (weighted muscle involvement, exact NUMERIC loads, a generated volume column); 57 tests run on every push with no network calls.',
    ],
    facts: [
      ['Timeline', 'May – Jul 2026'],
      ['Role', 'Lead engineer'],
      ['Backend', 'Python 3.12, FastAPI, SQLAlchemy Core, Pydantic v2, Alembic'],
      ['Data', 'PostgreSQL 16'],
      ['Frontend', 'React, Tailwind CSS'],
      ['AI', 'Gemini tool calling'],
      ['Infra', 'Docker Compose, AWS EC2 and RDS, Nginx, GitHub Actions'],
    ],
    lede: 'LiftSync logs training and nutrition, connects what you eat to how you lift, and gives you an AI coach that investigates your own data before it answers.',
    sections: [
      { h: 'The coach is an agent, not a prompt', p: ['The model gets a set of tool descriptions and decides for itself what to look at. Asked “I’m plateauing on my overhead press at 60 kg”, it made seven tool calls on its own:'], trace: [
        ['detect_plateaus', 'is the claim actually true?'],
        ['exercise_progression', 'how has it been trending?'],
        ['muscle_group_volume ×2', 'front delts, then triceps'],
        ['bodyweight_trend', 'gaining or cutting?'],
        ['nutrition_summary', 'eating enough to recover?'],
        ['list_available_exercises', 'what can I prescribe?'],
      ], after: ['It confirmed the plateau before accepting the premise, ruled out a calorie deficit, noticed a weekend protein drop nobody asked about (184 g on weekdays, 128 g on weekends), and wrote a four-week block using only exercises in the user’s library.'] },
      { h: 'Decisions that mattered', list: [
        'The model never executes anything. It asks, and application code decides. Every tool gets the database connection and user ID from the app, so nothing the model writes can read another user’s data.',
        'Tool errors come back as data, not exceptions, so the model can correct a mistake like an unknown exercise name instead of abandoning the investigation.',
        'Output is schema-enforced and validated before it’s stored. Malformed output is a 502, never a corrupt record.',
        'Every run is auditable: the prompt, the tools called, the exact data the model saw and the token counts are all stored.',
        'Only one file knows the AI vendor. When Google replaced its API mid-build, only that file changed, and the test suite runs against a scripted fake provider with no key and no cost.',
      ] },
      { h: 'Schema choices', list: [
        'Muscle involvement is weighted, not boolean: bench press counts 1.00 toward chest, 0.50 toward triceps and 0.40 toward front delts.',
        'Loads are stored in kilograms as `NUMERIC`, because `FLOAT` can’t represent 82.5 exactly and the error compounds under `SUM()`.',
        'Training volume is a generated column, computed once on write instead of on every analytics query.',
        'A `workout_exercises` table sits between workouts and sets, so the same lift done twice in one session stays two blocks.',
      ] },
      { h: 'Shipping it', p: ['57 tests with no network calls run on every push. Production runs on AWS EC2 (Graviton) and RDS PostgreSQL behind Nginx with HTTPS, and deploys automatically through GitHub Actions, OIDC and SSM, with no SSH. The live demo is seeded with eight weeks of training that hides a deliberate overhead-press plateau.'] },
      { h: 'What I’d fix next', p: ['Bodyweight exercises log 0 kg of added load, so pull-ups add nothing to back volume yet; the fix is to fold logged bodyweight into the load. Next on the roadmap: importing workout history from Hevy.'] },
    ],
  },
  {
    slug: 'exim-cargo-care',
    page: true,
    featured: true,
    title: 'Exim Cargo Care',
    kicker: 'Live website for a freight forwarding business',
    date: 'Live',
    context: 'Family business, Ludhiana, India',
    role: 'Web developer',
    tags: ['Astro', 'Tailwind CSS v4', 'Local SEO'],
    visual: 'cranes',
    color: '#f08c00',
    summary: 'The website for my family’s customs clearing and freight forwarding company in Ludhiana, India. Static pages built with Astro and Tailwind CSS v4, written to rank for local searches.',
    links: [{ label: 'Visit eximcargocare.live', href: 'https://eximcargocare.live' }],
    // No `resume` bullets: on the one-page résumé this work sits under Experience.
    facts: [
      ['Status', 'Live'],
      ['Business', 'Customs clearing and freight forwarding'],
      ['Where', 'Ludhiana, Punjab, India (I work remotely)'],
      ['Stack', 'Astro, Tailwind CSS v4'],
      ['My part', 'Design, build and launch'],
    ],
    lede: 'Exim Cargo Care is my family’s customs clearing and freight forwarding company in Ludhiana, Punjab. I designed, built and launched its website, working remotely from Canada.',
    shot: '/assets/img/exim.webp',
    sections: [
      { h: 'What the site covers', p: ['Customs clearance at ICD Sahnewal, ocean freight in full and shared containers (FCL and LCL), air freight and local land transport, written for the people who actually search for them.'] },
      { h: 'Built to be found', list: [
        'Astro renders every page to static HTML, so pages are light and fast on any connection.',
        'Tailwind CSS v4 with its CSS-first `@theme` configuration keeps the design tokens in one place.',
        'Pages are written for local search, targeting queries like “customs clearing agent in Ludhiana” and “freight forwarder in Ludhiana”.',
      ] },
      { h: 'The redesign', p: ['My first pass looked like a software startup. I redesigned it toward a heavy-duty logistics feel, with illustrated navy and amber duotone skyline-and-crane artwork instead of stock photos.'] },
    ],
  },
  {
    slug: 'ai-dj',
    page: true,
    title: 'AI DJ Mixing System',
    kicker: 'Automatic, harmonic DJ transitions',
    date: '',
    context: 'Side project',
    role: 'Solo',
    tags: ['Python', 'librosa', 'SciPy', 'demucs', 'pyrubberband'],
    visual: 'camelot',
    color: '#9c36b5',
    summary: 'Generates DJ transitions between tracks: tempo and key detection, time-stretching and bass swaps across a three-channel mixer. It grew out of DJing Punjabi events.',
    links: [],
    resume: [
      'Built an audio DSP pipeline: tempo detection, Krumhansl–Schmuckler key detection, time-stretching and Butterworth crossover filters for bass swaps across a 3-channel mixer with stem separation.',
      'Traced beat-tracker failures on dhol rhythms and added a --diagnose mode with manual cue and BPM overrides.',
    ],
    facts: [
      ['Type', 'Side project'],
      ['Language', 'Python'],
      ['Audio', 'librosa, SciPy, demucs, pyrubberband'],
    ],
    lede: 'I DJ Punjabi events, and this project grew out of that: it plans and renders transitions between two tracks automatically, keeping them in time and in key.',
    sections: [
      { h: 'The pipeline', list: [
        'Tempo: BPM detection with librosa.',
        'Key: Krumhansl–Schmuckler key profiles, mapped to the Camelot wheel so transitions stay harmonic.',
        'Time-stretching with pyrubberband to bring both tracks to one tempo.',
        'Bass swaps: SciPy Butterworth filters split each track into frequency bands, so one bass line hands over cleanly to the other.',
        'Stem separation with demucs, feeding a three-channel mixer.',
      ] },
      { h: 'When the beat tracker met the dhol', p: ['librosa’s beat tracker struggled with dhol rhythms, which Punjabi sets are built on. I traced the failures and added a `--diagnose` mode, manual cue and BPM overrides, and support for real dhol loop WAV files.'] },
    ],
  },
  {
    slug: 'mapreduce',
    page: true,
    title: 'MapReduce Concurrency Engine',
    kicker: 'Multi-threaded MapReduce in C',
    date: 'CMPT 201',
    context: 'Systems Programming final assignment',
    role: 'Solo',
    tags: ['C', 'pthreads', 'Linux'],
    visual: 'threads',
    color: '#2b8a3e',
    summary: 'A multi-threaded MapReduce engine in C for large unstructured text datasets, with a hand-built thread pool and task queue. The final assignment for Systems Programming.',
    links: [],
    resume: [
      'Built a multi-threaded MapReduce engine with a custom thread pool, a mutex and condition-variable task queue, and data shuffling between map and reduce workers over large unstructured text datasets.',
      'Handled memory allocation, file descriptors and signal safety by hand across concurrent workers.',
    ],
    facts: [
      ['Course', 'CMPT 201, Systems Programming'],
      ['Language', 'C'],
      ['Concurrency', 'pthreads, mutexes, condition variables'],
    ],
    lede: 'The final assignment for CMPT 201, Systems Programming: a MapReduce engine in C that processes large unstructured text datasets across a pool of worker threads.',
    sections: [
      { h: 'How it works', list: [
        'A custom thread pool on pthreads, with a task queue guarded by a mutex and condition variables, so idle workers wait instead of spinning.',
        'Map workers emit intermediate pairs, and a shuffle stage moves the data between the map and reduce stages.',
        'Memory allocation, file descriptors and signal safety handled by hand across concurrent workers.',
      ] },
      { h: 'Related systems work', p: ['POSIX threads and synchronization, socket programming, CMake builds and x86-64 assembly analysis across CMPT 201 and CMPT 295.'] },
    ],
  },
  {
    slug: 'spellcheck',
    title: 'SpellCheck++',
    kicker: 'Hash-table spell checker in C++',
    tags: ['C++'],
    summary: 'An in-memory spell checker on my own open-addressing hash table, with double hashing and dynamic resizing for fast lookups on large word lists.',
    links: [{ label: 'Code', href: 'https://github.com/DilpreetMann25/SpellCheck-' }],
    resume: ['Built an in-memory spell checker on my own open-addressing hash table with double hashing and dynamic resizing.'],
  },
  {
    slug: 'fitpalette',
    title: 'FitPalette',
    kicker: 'Wardrobe colour assistant',
    date: 'Summer 2025',
    tags: ['Node.js', 'JavaScript'],
    summary: 'A CMPT 276 team web app that scores outfits on colour harmony, so you can pick clothing colours that work together. Built in an agile team with unit tests and peer code reviews.',
    links: [{ label: 'Code', href: 'https://github.com/CMPT-276-SUMMER-2025/final-project-7-hills' }],
  },
  {
    slug: 'bhabhi',
    title: 'Bhabhi Card Tracker',
    kicker: 'One-file card-game companion',
    tags: ['HTML', 'CSS', 'JavaScript'],
    summary: 'A mobile tracker for the card game Bhabhi, shipped as a single HTML file with no dependencies: power-card highlighting, a void tracker, an AMOLED theme, haptics and swipe gestures.',
    links: [],
  },
  {
    slug: 'sorting',
    title: 'Sorting Performance Evaluation',
    kicker: 'Benchmarking study in C',
    date: 'Dec 2026',
    tags: ['C', 'Linux'],
    summary: 'An individual performance study of sorting code for CMPT 295, with benchmarks run on SFU’s CSIL Linux workstations.',
    links: [],
  },
];

export const experience = [
  {
    role: 'Junior Business Analyst Co-op',
    org: 'Fraser Health',
    team: 'Collaboration Technologies team',
    where: 'Surrey, BC · hybrid',
    when: 'Jan – Apr 2027',
    badge: 'Incoming',
    bullets: [],
  },
  {
    role: 'Web Developer',
    org: 'Exim Cargo Care',
    team: 'Family business',
    where: 'Ludhiana, India · remote',
    when: 'Ongoing',
    bullets: [
      'Designed, built and launched the company website, eximcargocare.live, with Astro and Tailwind CSS v4.',
      'Wrote its pages for local search, targeting queries like “customs clearing agent in Ludhiana”.',
    ],
  },
  {
    role: 'Sales Associate',
    org: 'JD Sports',
    where: 'Abbotsford, BC',
    when: 'Nov 2025 – Sep 2026',
    bullets: ['Resolved product and order issues for 50+ customers per shift, juggling competing requests during peak periods.'],
  },
  {
    role: 'Windshield Repair Technician',
    org: 'Deco Windshield Repair',
    where: 'Abbotsford, BC',
    when: 'Sep 2024 – Dec 2025',
    bullets: ['Completed 500+ repairs to a standardized procedure, diagnosing damage and working independently on-site.'],
  },
];

export const education = {
  school: 'Simon Fraser University',
  where: 'Burnaby, BC',
  degree: 'Bachelor of Applied Science, Computing Science',
  degreeShort: 'BASc, Computing Science (Co-op)',
  when: 'Sep 2024 – Apr 2028 (expected)',
  notes: ['Co-operative Education Program', 'Third year', 'Dean’s Honour Roll'],
  coursework: [
    ['CMPT 201', 'Systems Programming'],
    ['CMPT 225', 'Data Structures and Programming'],
    ['CMPT 276', 'Introduction to Software Engineering'],
    ['CMPT 295', 'Introduction to Computer Systems'],
    ['CMPT 310', 'Introduction to Artificial Intelligence'],
    ['CMPT 354', 'Database Systems'],
    ['CMPT 419', 'Special Topics: Scientific ML and PDEs'],
    ['MATH 232', 'Applied Linear Algebra'],
  ],
};

export const awards = [
  { title: '2nd place, TiDB x AI Open Build track', detail: 'StormHacks 2026, SFU Burnaby · October 2026', href: '/projects/hyperspace/' },
  { title: 'Dean’s Honour Roll', detail: 'Simon Fraser University' },
];

// `resume: true` groups also appear on the one-page résumé.
export const skills = [
  { group: 'Languages', resume: true, items: ['Python', 'C', 'C++', 'TypeScript', 'JavaScript', 'Java', 'SQL', 'HTML/CSS', 'x86-64 assembly'] },
  { group: 'Backend', resume: true, items: ['FastAPI', 'Node.js', 'SQLAlchemy Core', 'Alembic', 'Pydantic v2', 'JWT auth'] },
  { group: 'Frontend', resume: true, items: ['React', 'Next.js', 'Tailwind CSS v4', 'Astro', 'HTML5 Canvas'] },
  { group: 'Data', resume: true, items: ['PostgreSQL 16', 'TiDB (vector and full-text search)'] },
  { group: 'Cloud and DevOps', resume: true, items: ['AWS (EC2, RDS)', 'Docker', 'GitHub Actions CI/CD', 'Nginx', 'Linux', 'CMake', 'Git'] },
  { group: 'AI and LLMs', resume: true, items: ['Gemini API tool-calling agents', 'Retrieval with citations', 'ElevenLabs API', 'Claude Code'] },
  { group: 'Systems', items: ['pthreads and thread pools', 'Mutexes and condition variables', 'POSIX sockets', 'Manual memory management', 'Signal safety', 'Struct-of-arrays layout'] },
  { group: 'Maths and graphics', items: ['Linear algebra', 'Möbius transforms and the Poincaré disk', 'Numerical methods for PDEs', 'Digital filters and signal processing'] },
  { group: 'Audio and media', items: ['librosa', 'demucs', 'pyrubberband', 'SciPy signal processing', 'Remotion'] },
];

export const now = {
  updated: 'December 2026',
  items: [
    'Getting ready to start as a Junior Business Analyst Co-op on Fraser Health’s Collaboration Technologies team in January.',
    'Next on LiftSync: importing workout history from Hevy.',
    'Starting Sixth River Co., a t-shirt brand about Punjabi culture and Punjabis in Canada.',
    'Climbing toward a 1000+ rating on chess.com.',
  ],
};

export const beyond = [
  { title: 'DJing', text: 'I DJ Punjabi events on djay Pro: hook cuts, vocal drops and dhol loops. It’s where the AI DJ project came from.' },
  { title: 'Chess', text: 'I play on chess.com as dilpreetmann and I’m working toward a 1000+ rating.', href: 'https://www.chess.com/member/dilpreetmann' },
  { title: 'Gym', text: 'Lifting since June 2025.' },
  { title: 'Sixth River Co.', text: 'Starting a t-shirt brand built around Punjabi culture and Punjabis in Canada.' },
  { title: 'Bhabhi', text: 'Big card-game player, hence the tracker.' },
  { title: 'Making videos', text: 'Starting a GTA 6 story-explainer channel and building a YouTube Shorts pipeline with ElevenLabs and Remotion.' },
];
