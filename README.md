# dilpreetmann25.github.io

My portfolio: **[dilpreetmann25.github.io](https://dilpreetmann25.github.io)**

It's a static site with no framework and no dependencies. One content file feeds every page, a small Node script writes the HTML, and GitHub Pages serves the result straight from this branch.

## What's in it

- **Home page** with selected work, experience, education, skills and an "about" section.
- **Case studies** for HyperSpace, LiftSync, Exim Cargo Care, the AI DJ and the MapReduce engine. Each one has an illustration the build draws as SVG; the HyperSpace one is a real hyperbolic tree on a Poincaré disk, re-centred with a Möbius transform.
- **Career map**: every project, job, course, skill and hobby on a Poincaré disk, the geometry behind HyperSpace. Click anything and it glides to the centre with everything it connects to around it; click a skill to see where I used it, or drag to look around. Links like `/#map/liftsync` open it centred on one thing.
- **Surrey's weather**: when it rains or snows in Surrey, it rains or snows through the dots behind my name, and after sunset there they dim. The data comes from [Open-Meteo](https://open-meteo.com) (free, no key). Preview it with `?weather=rain`, `?weather=snow,night` or `?weather=heavy rain`.
- **Recruiter mode**: the switch in the header opens a one-page résumé made from the same content, ready to print or save as a PDF.
- **Ask about me**: type a question and get an answer that links to where it came from on the site. It's keyword retrieval over the site's own text, not a language model, and it says so.
- **Command palette** (the Search button, ⌘K, Ctrl K or `/`) and a **terminal** (the Terminal button or the `` ` `` key). The terminal has `map python` and `weather` too.
- Smaller touches:
  - Surrey local time
  - A light/dark theme switch
  - Cards that morph into their case study when you open one (View Transitions)
  - A footer that shows the load time measured in your browser and when the site last changed
  - A chess-themed 404 page

Every page works with JavaScript turned off, and motion respects your system's reduced-motion setting.

## Editing

Everything the site says lives in [`src/content.mjs`](src/content.mjs). Change it, rebuild, then commit the source and the generated files together:

```sh
node src/build.mjs
```

That rewrites `index.html`, `projects/*/index.html`, `resume/index.html`, `404.html`, `assets/data.json`, `llms.txt`, `sitemap.xml`, `robots.txt` and `site.webmanifest`. Don't edit those files by hand: the next build overwrites them, and the **Build check** workflow fails when they don't match `src/content.mjs`.

The link-preview images (`assets/img/og/`) and the favicons are rendered with headless Chrome. Re-run this after changing a project's title, kicker or colour (it needs Google Chrome; on macOS it also uses the built-in `sips` to resize icons):

```sh
node src/og.mjs
```

To preview locally:

```sh
python3 -m http.server 4173
```

Then open http://localhost:4173.

## Layout

| Path | What it is |
| --- | --- |
| `src/content.mjs` | All the words: bio, projects, experience, skills |
| `src/build.mjs` | Writes the pages and data files from the content |
| `src/visuals.mjs` | The project illustrations, drawn as SVG at build time |
| `src/graph.mjs` | The career map's graph, built from the content |
| `src/og.mjs` | Renders link-preview images and favicons |
| `assets/site.css` | The one stylesheet |
| `assets/site.js` | The main script; every feature in it is optional |
| `assets/map.js` | The career map: the build uses it to draw the first frame, the browser to make it interactive |
| `assets/img/` | Portrait, screenshots, preview images, icons |

Requires Node 18 or later. There's nothing to install.

## License

The code is MIT-licensed (see [LICENSE](LICENSE)). The writing, photos and résumé content are mine and aren't covered by that license.
