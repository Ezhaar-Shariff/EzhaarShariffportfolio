# Ezhaar Shariff — BEYOND THE DATA

> **Human. Data. Intelligence.**
> Personal portfolio of **Ezhaar Shariff** — Data Analyst, AI/ML Practitioner, and Full-Stack Developer based in Bangalore, India.

Built strictly with traditional, maintainable web standards: **HTML5**, modular **SCSS (Dart Sass)**, **Vanilla JavaScript ES6+ Modules**, **Native Import Maps**, **GSAP + ScrollTrigger + SplitText**, **Lenis**, **Three.js + GLSL**, **Anime.js**, and **Motion for JavaScript** — with zero runtime frameworks and zero Vite/Webpack/application bundlers.

---

## Project Architecture

```
├── index.html                  # Generated static main portfolio
├── 404.html                    # Custom accessible 404 page
├── projects/                   # 5 static indexable project case-study HTML pages
├── content/                    # Single source of truth JSON files
│   ├── profile.json
│   ├── projects.json
│   ├── experience.json
│   ├── education.json
│   └── certifications.json
├── scss/                       # Modular Dart Sass (@use / @forward)
├── css/main.css                # Compiled production CSS
├── js/                         # Native ES6+ modules
│   ├── config/                 # Site, motion & graphics presets
│   ├── core/                   # AnimationManager & QualityManager
│   ├── scroll/                 # Shared Lenis + GSAP ticker sync
│   ├── animations/             # Loader, Hero, and Chapter timelines
│   ├── components/             # Navigation, Certification Grid filter, Interactions
│   └── three/                  # Persistent WebGL ParticleExperience + .glsl shaders
├── vendor/                     # Self-hosted ESM vendor builds + license notices
├── assets/                     # Optimized AVIF/WebP/JPG portraits, WOFF2 fonts, particle JSON
├── markdown/                   # Public Markdown dossier & project files
├── scripts/                    # Build-time preparation & static site generators
├── tests/                      # Static validation + Playwright/axe-core E2E checks
├── llms.txt & llms-full.txt    # AI-readable discovery summaries
├── robots.txt & sitemap.xml    # Search & crawler directives
└── dist/                       # Clean, directly deployable static production output
```

---

## Quick Commands

```bash
npm install               # Install development & vendor source packages
npm run prepare:vendor    # Copy browser-ready ESM builds, licenses & WOFF2 fonts
npm run optimize:images   # Generate AVIF/WebP/JPG portraits & particle JSON
npm run generate:content  # Regenerate HTML, SEO, JSON-LD, sitemap & Markdown
npm run sass:watch        # Watch SCSS changes during development
npm run sass:build        # Compile compressed production CSS
npm run dev               # Serve root locally via http-server (port 4173)
npm run build             # Full production build into dist/
npm run preview           # Preview static production dist/ (port 4174)
npm run lint              # Run ESLint across js/ and scripts/
npm run test              # Validate dist/ HTML, links, JSON-LD & assets
npm run test:browser      # Run Playwright + axe-core E2E verification on dist/
```

---

## Updating Content & Visuals

1. **Profile, Projects, Experience, Education, Certifications**:
   Edit the corresponding JSON file inside `content/`, then run `npm run generate:content` (or `npm run build`).
2. **Photographs**:
   Replace source portraits in `assets/portraits/sources/` and run `npm run optimize:images`.
3. **Colors, Typography, Layout & Grids**:
   Edit tokens in `scss/abstracts/_tokens.scss` or section styles in `scss/sections/`, then run `npm run sass:build` (or `npm run sass:watch`).
4. **Animations & WebGL Shaders**:
   - Durations & easings: `js/config/motion.config.js`
   - Quality presets (`high` / `balanced` / `low`): `js/config/graphics.config.js`
   - Shaders: `js/three/shaders/vertex/particle.glsl` and `js/three/shaders/fragment/particle.glsl`
5. **Production Domain**:
   Update `seo.siteUrl` in `content/profile.json` or pass `SITE_URL=https://yourdomain.com npm run build`.

---

## Static Deployment

Deploy the `dist/` folder to **GitHub Pages** (workflow included in `.github/workflows/static.yml`), **Netlify**, **Vercel (static)**, **Cloudflare Pages**, or any static HTTP host. No Node.js server is required at runtime.
