import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const contentDir = path.join(rootDir, 'content');

function readJson(filename) {
  return JSON.parse(fs.readFileSync(path.join(contentDir, filename), 'utf8'));
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function buildImportMap(prefix = '.') {
  const map = {
    imports: {
      gsap: `${prefix}/vendor/gsap/index.js`,
      'gsap/ScrollTrigger': `${prefix}/vendor/gsap/ScrollTrigger.js`,
      'gsap/SplitText': `${prefix}/vendor/gsap/SplitText.js`,
      three: `${prefix}/vendor/three/three.module.min.js`,
      lenis: `${prefix}/vendor/lenis/lenis.mjs`,
      animejs: `${prefix}/vendor/anime/anime.esm.min.js`,
      motion: `${prefix}/vendor/motion/motion.mjs`
    }
  };
  return `<script type="importmap">\n${JSON.stringify(map, null, 2)}\n</script>`;
}

function renderPicture({ basePath, name, alt, width, height, priority = false, className = '' }) {
  const fetchAttr = priority ? ' fetchpriority="high" loading="eager"' : ' loading="lazy" decoding="async"';
  const clsAttr = className ? ` class="${escapeHtml(className)}"` : '';
  return `<picture${clsAttr}>
  <source type="image/avif" srcset="${basePath}/assets/portraits/${name}-480.avif 480w, ${basePath}/assets/portraits/${name}-960.avif 960w" sizes="(max-width: 768px) 68vw, 240px" />
  <source type="image/webp" srcset="${basePath}/assets/portraits/${name}-480.webp 480w, ${basePath}/assets/portraits/${name}-960.webp 960w" sizes="(max-width: 768px) 68vw, 240px" />
  <img src="${basePath}/assets/portraits/${name}-480.jpg" srcset="${basePath}/assets/portraits/${name}-480.jpg 480w, ${basePath}/assets/portraits/${name}-960.jpg 960w" sizes="(max-width: 768px) 68vw, 240px" alt="${escapeHtml(alt)}" width="${width}" height="${height}"${fetchAttr} />
</picture>`;
}

function renderHeader(prefix = '.', activeSection = '') {
  const homeHref = prefix === '.' ? '#identity' : `${prefix}/index.html#identity`;
  const originHref = prefix === '.' ? '#origin' : `${prefix}/index.html#origin`;
  const capHref = prefix === '.' ? '#capabilities' : `${prefix}/index.html#capabilities`;
  const skillsHref = prefix === '.' ? '#skills' : `${prefix}/index.html#skills`;
  const workHref = prefix === '.' ? '#work' : `${prefix}/index.html#work`;
  const internHref = prefix === '.' ? '#internship' : `${prefix}/index.html#internship`;
  const eduHref = prefix === '.' ? '#education' : `${prefix}/index.html#education`;
  const contactHref = prefix === '.' ? '#contact' : `${prefix}/index.html#contact`;

  return `<header class="site-header" id="siteHeader">
  <!-- SVG Gooey Metaball Filter for Venom-inspired liquid symbiote indicator -->
  <svg class="sr-only" width="0" height="0" aria-hidden="true">
    <defs>
      <filter id="liquid-goo">
        <feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="blur" />
        <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
        <feComposite in="SourceGraphic" in2="goo" operator="atop" />
      </filter>
    </defs>
  </svg>

  <nav class="site-nav crystal-surface" id="siteNav" aria-label="Primary Navigation">
    <a class="nav-identity" href="${homeHref}">Ezhaar Shariff</a>
    <ul class="nav-menu" id="navMenu">
      <li class="nav-liquid-layer" aria-hidden="true">
        <span class="nav-liquid-blob nav-liquid-blob--tail" id="navLiquidTail"></span>
        <span class="nav-liquid-blob nav-liquid-blob--leader" id="navLiquidLeader"></span>
        <span class="nav-liquid-blob nav-liquid-blob--hover" id="navLiquidHover"></span>
      </li>
      <li><a href="${originHref}" data-nav="origin">Origin</a></li>
      <li><a href="${capHref}" data-nav="capabilities">Capabilities</a></li>
      <li><a href="${skillsHref}" data-nav="skills">Skills</a></li>
      <li><a href="${workHref}" data-nav="work"${activeSection === 'work' ? ' class="is-active"' : ''}>Work</a></li>
      <li><a href="${internHref}" data-nav="internship">Internship</a></li>
      <li><a href="${eduHref}" data-nav="education">Education</a></li>
      <li><a href="${contactHref}" data-nav="contact">Contact</a></li>
    </ul>
    <div class="nav-actions">
      <a class="nav-cta magnetic-btn" href="${contactHref}"><span class="btn-label">Let's talk</span> <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>
      <button type="button" class="nav-hamburger crystal-surface" id="navToggle" aria-expanded="false" aria-controls="mobileDrawer" aria-label="Toggle navigation menu">
        <span class="ham-box" aria-hidden="true">
          <span class="ham-line ham-line--top"></span>
          <span class="ham-line ham-line--mid"></span>
          <span class="ham-line ham-line--bot"></span>
        </span>
      </button>
    </div>
  </nav>
</header>

<div class="scroll-progress" aria-hidden="true"><div class="scroll-progress__bar"></div></div>

<div class="mobile-drawer" id="mobileDrawer" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
  <div class="mobile-drawer__top">
    <span class="t-meta">NAVIGATION // BEYOND THE DATA</span>
    <button type="button" class="nav-hamburger crystal-surface is-open" id="navClose" aria-label="Close navigation menu">
      <span class="ham-box" aria-hidden="true">
        <span class="ham-line ham-line--top"></span>
        <span class="ham-line ham-line--bot"></span>
      </span>
    </button>
  </div>
  <nav class="mobile-drawer__links" aria-label="Mobile links">
    <a href="${homeHref}"><span>01</span> Identity</a>
    <a href="${originHref}"><span>02</span> Origin</a>
    <a href="${capHref}"><span>04</span> Capabilities</a>
    <a href="${skillsHref}"><span>05</span> Technical Skills</a>
    <a href="${workHref}"><span>06</span> Selected Work</a>
    <a href="${internHref}"><span>07</span> Internship</a>
    <a href="${eduHref}"><span>08</span> Education &amp; Certifications</a>
    <a href="${contactHref}"><span>09</span> Contact</a>
  </nav>
  <div class="mobile-drawer__footer">
    <a class="btn-primary magnetic-btn" href="${prefix}/Resumeezhaar.pdf" download><span class="btn-label">Resume PDF</span></a>
    <a class="btn-outline magnetic-btn" href="mailto:ezhaarshariff2004@gmail.com"><span class="btn-label">ezhaarshariff2004@gmail.com</span></a>
  </div>
</div>

<button type="button" class="back-to-top crystal-surface magnetic-btn" id="backToTop" aria-label="Scroll back to top">
  <svg class="back-to-top__ring" viewBox="0 0 44 44" aria-hidden="true">
    <circle cx="22" cy="22" r="20" />
    <circle class="back-to-top__progress" cx="22" cy="22" r="20" />
  </svg>
  <span class="arrow-glyph" aria-hidden="true">&#8593;</span>
</button>`;
}

function renderFooter(profile, prefix = '.') {
  return `<footer class="site-footer">
  <div class="container site-footer__inner crystal-surface">
    <p>&copy; 2026 ${escapeHtml(profile.name)} &mdash; ${escapeHtml(profile.theme.title)}</p>
    <div class="site-footer__links">
      <a href="${prefix}/Resumeezhaar.pdf" download>Resume</a>
      <a href="${escapeHtml(profile.contact.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
      <a href="${escapeHtml(profile.contact.github)}" target="_blank" rel="noopener noreferrer">GitHub</a>
      <a href="${prefix}/llms.txt">llms.txt</a>
      <a href="${prefix}/markdown/profile.md">Markdown Bio</a>
    </div>
  </div>
</footer>`;
}

function generateIndexHtml({ profile, projects, experience, education, certifications, siteUrl }) {
  const eduLogoMap = {
    'presidency-university-logo.webp': './assets/images/edu/presidency',
    'Theoxfordcollegescience.jpg': './assets/images/edu/oxford',
    'surana college.jpeg': './assets/images/edu/surana'
  };

  const certCounts = {
    all: certifications.length,
    data: certifications.filter((c) => c.category === 'data').length,
    ai: certifications.filter((c) => c.category === 'ai').length,
    fullstack: certifications.filter((c) => c.category === 'fullstack').length
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: `${siteUrl}/`,
        name: `${profile.name} — ${profile.theme.title}`,
        description: profile.seo.description
      },
      {
        '@type': 'ProfilePage',
        '@id': `${siteUrl}/#profilepage`,
        url: `${siteUrl}/`,
        name: profile.seo.title,
        mainEntity: { '@id': `${siteUrl}/#person` }
      },
      {
        '@type': 'Person',
        '@id': `${siteUrl}/#person`,
        name: profile.name,
        url: `${siteUrl}/`,
        image: `${siteUrl}/assets/portraits/portrait-closing-960.jpg`,
        jobTitle: 'Data Analyst, AI/ML Practitioner & Full-Stack Developer',
        description: profile.summary,
        email: `mailto:${profile.contact.email}`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: profile.location.city,
          addressRegion: profile.location.state,
          addressCountry: profile.location.country
        },
        alumniOf: education.map((e) => ({
          '@type': 'EducationalOrganization',
          name: e.institution
        })),
        sameAs: [profile.contact.linkedin, profile.contact.github],
        knowsAbout: [
          'Data Analytics',
          'Business Intelligence',
          'Power BI',
          'Python',
          'SQL',
          'Machine Learning',
          'Full-Stack Web Development',
          'Flask',
          'PHP',
          'MySQL'
        ]
      }
    ]
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(profile.seo.title)}</title>
  <meta name="description" content="${escapeHtml(profile.seo.description)}" />
  <link rel="canonical" href="${escapeHtml(siteUrl)}/" />
  <meta name="theme-color" content="#08090B" />
  <meta property="og:type" content="profile" />
  <meta property="og:title" content="${escapeHtml(profile.seo.title)}" />
  <meta property="og:description" content="${escapeHtml(profile.seo.description)}" />
  <meta property="og:url" content="${escapeHtml(siteUrl)}/" />
  <meta property="og:image" content="${escapeHtml(siteUrl)}/assets/images/og-cover.jpg" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(profile.seo.title)}" />
  <meta name="twitter:description" content="${escapeHtml(profile.seo.description)}" />
  <meta name="twitter:image" content="${escapeHtml(siteUrl)}/assets/images/og-cover.jpg" />
  <link rel="icon" type="image/svg+xml" href="./assets/icons/favicon.svg" />
  <link rel="preload" href="./assets/fonts/space-grotesk-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="./css/main.css" />
  ${buildImportMap('.')}
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <!-- CHAPTER 00 // INITIALIZATION -->
  <aside class="init-loader" id="initLoader" aria-label="Digital environment initialization">
    <div class="init-loader__top">
      <span>00 / INITIALIZATION</span>
      <span>HUMAN. DATA. INTELLIGENCE.</span>
    </div>
    <div class="init-loader__center crystal-surface">
      <p class="init-loader__title">BEYOND THE DATA</p>
      <div class="init-loader__bar" role="progressbar" aria-label="Loading digital environment">
        <div class="init-loader__fill"></div>
      </div>
      <p class="t-meta" id="loaderStatus">INITIALIZING CRYSTAL INTERFACE &amp; FACE MESH</p>
    </div>
    <div class="init-loader__bottom">
      <span>EZHAAR SHARIFF // BANGALORE</span>
      <button type="button" class="init-loader__skip" id="loaderSkip">Enter Portfolio</button>
    </div>
  </aside>

  <!-- PERSISTENT TRAVELING WEBGL PORTRAIT MESH -->
  <div class="webgl-stage" id="webglStage" aria-hidden="true"></div>

  ${renderHeader('.')}

  <main class="site-main" id="main-content">
    <!-- CHAPTER 01 // IDENTITY (HERO) -->
    <section class="hero" id="identity" data-chapter="0">
      <div class="container hero__meta-row">
        <span class="t-eyebrow" data-typewriter="DATA ANALYST. AI/ML. FULL-STACK.">DATA ANALYST. AI/ML. FULL-STACK.</span>
        <span class="t-meta">${escapeHtml(profile.location.label)} &middot; ${escapeHtml(profile.theme.title)}</span>
      </div>

      <div class="container hero__stage">
        <div class="hero__rail-left crystal-surface crystal-card">
          <span class="t-chapter-index">01 / PRESENCE</span>
          <span class="hero__plus" aria-hidden="true">+</span>
          <ul class="hero__disciplines">
            <li>DATA ANALYTICS &amp; BI</li>
            <li>AI &amp; MACHINE LEARNING</li>
            <li>FULL-STACK ENGINEERING</li>
          </ul>
        </div>

        <div class="hero__portrait-center">
          <div class="portrait-mesh-anchor portrait-mesh-anchor--hero" data-mesh-portrait="portrait-particle" data-mesh-src="./assets/portraits/portrait-particle-960.jpg" id="heroPortraitAnchor">
            ${renderPicture({
              basePath: '.',
              name: 'portrait-particle',
              alt: 'Ezhaar Shariff — Formal portrait',
              width: 960,
              height: 960,
              priority: true
            })}
          </div>
        </div>

        <div class="hero__rail-right crystal-surface crystal-card">
          <span class="t-meta">MCA DATA SCIENCE (AI/ML)</span>
          <span class="t-meta">GOOGLE DATA ANALYTICS CERTIFIED</span>
        </div>
      </div>

      <div class="container hero__editorial">
        <p class="hero__kicker">
          <span id="heroTypewriter" data-typewriter-cycle="Data Analyst|AI &amp; ML Practitioner|Full-Stack Developer|Problem Solver">Data Analyst</span><span class="typewriter-cursor" aria-hidden="true">_</span>
        </p>
        <div class="hero__headline-stage" id="heroHeadlineAnchor">
          <h1 class="t-hero hero__headline" data-split="hero">
            ${escapeHtml(profile.firstName)} <span class="hero__surname">${escapeHtml(profile.lastName)}</span>
          </h1>
        </div>
        <div class="hero__crystal-card crystal-surface crystal-card">
          <p class="hero__statement">${escapeHtml(profile.theme.tagline)}</p>
          <div class="hero__ctas">
            <a class="btn-primary magnetic-btn" href="#work"><span class="btn-label">Explore Work</span> <span class="arrow-glyph" aria-hidden="true">&#8595;</span></a>
            <a class="btn-outline magnetic-btn" href="./Resumeezhaar.pdf" download><span class="btn-label">Resume PDF</span></a>
            <a class="btn-text-arrow" href="#contact">Start a conversation <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>
            <button type="button" class="quality-pill" id="qualityToggle" aria-live="polite">Mesh: High</button>
          </div>
        </div>
      </div>
    </section>

    <!-- CHAPTER 02 // ORIGIN -->
    <section class="chapter-section" id="origin" data-chapter="1">
      <div class="container">
        <div class="chapter-header crystal-surface crystal-card">
          <span class="t-chapter-index" data-typewriter="02 / ORIGIN — FOUNDATION">02 / ORIGIN</span>
          <h2 class="t-chapter" data-split="chapter">Numbers to engineered systems.</h2>
        </div>

        <div class="origin-grid">
          <figure class="portrait-crystal crystal-surface crystal-card" data-reveal>
            <div class="portrait-mesh-anchor portrait-mesh-anchor--compact">
              ${renderPicture({
                basePath: '.',
                name: 'portrait-editorial',
                alt: 'Ezhaar Shariff editorial portrait in black coat',
                width: 480,
                height: 480
              })}
            </div>
            <figcaption>
              <span>EZHAAR SHARIFF</span>
              <span>BANGALORE, IN</span>
            </figcaption>
          </figure>

          <div class="origin-content crystal-surface crystal-card" data-reveal>
            <p class="t-lead">${escapeHtml(profile.summary)}</p>
            <div class="origin-prose">
              ${profile.biography.map((p) => `<p class="t-body">${escapeHtml(p)}</p>`).join('\n              ')}
            </div>

            <div class="origin-stats">
              ${profile.stats
                .map(
                  (s) => `<div class="origin-stat crystal-subcell">
                <span class="origin-stat__value" data-countup="${escapeHtml(s.value)}">${escapeHtml(s.value)}</span>
                <span class="origin-stat__label">${escapeHtml(s.label)}</span>
              </div>`
                )
                .join('\n              ')}
            </div>

            <div class="closing-actions">
              <a class="btn-outline" href="./Resumeezhaar.pdf" download>Download Resume</a>
              <a class="btn-text-arrow" href="${escapeHtml(profile.contact.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CHAPTER 03 // MINDSET -->
    <section class="chapter-section" id="mindset" data-chapter="2">
      <div class="container">
        <div class="chapter-header crystal-surface crystal-card">
          <span class="t-chapter-index" data-typewriter="03 / MINDSET — REASONING">03 / MINDSET</span>
          <h2 class="t-chapter" data-split="chapter">${escapeHtml(profile.mindset.title)}</h2>
        </div>

        <div class="mindset-layout">
          <div class="mindset-panel crystal-surface crystal-card" data-reveal>
            <p class="t-lead">${escapeHtml(profile.mindset.lead)}</p>
            <div class="mindset-pillars">
              ${profile.mindset.pillars
                .map(
                  (pillar) => `<article class="mindset-pillar crystal-subcell">
                <span class="mindset-pillar__num">[${escapeHtml(pillar.index)}]</span>
                <div>
                  <h3 class="mindset-pillar__title">${escapeHtml(pillar.title)}</h3>
                  <p class="t-body">${escapeHtml(pillar.description)}</p>
                </div>
              </article>`
                )
                .join('\n              ')}
            </div>
          </div>

          <figure class="portrait-crystal crystal-surface crystal-card" data-reveal>
            <div class="portrait-mesh-anchor portrait-mesh-anchor--compact">
              ${renderPicture({
                basePath: '.',
                name: 'portrait-mindset',
                alt: 'Ezhaar Shariff in blue shirt thinking analytically',
                width: 480,
                height: 480
              })}
            </div>
            <figcaption>
              <span>ANALYTICAL MINDSET</span>
              <span>PROBLEM TO PRODUCTION</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>

    <!-- CHAPTER 04 // CAPABILITIES -->
    <section class="chapter-section" id="capabilities" data-chapter="3">
      <div class="container">
        <div class="chapter-header crystal-surface crystal-card">
          <span class="t-chapter-index" data-typewriter="04 / CAPABILITIES — STACK">04 / CAPABILITIES</span>
          <h2 class="t-chapter" data-split="chapter">Analytics meets engineering.</h2>
        </div>

        <div class="capabilities-matrix">
          ${profile.capabilities
            .map(
              (cap) => `<article class="capability-cell crystal-surface crystal-card" data-reveal>
            <div class="capability-cell__head">
              <h3 class="capability-cell__title">${escapeHtml(cap.category)}</h3>
              <span class="capability-cell__index">[${escapeHtml(cap.index)}]</span>
            </div>
            <ul class="capability-cell__list">
              ${cap.items.map((item) => `<li class="pill-tag">${escapeHtml(item)}</li>`).join('\n              ')}
            </ul>
          </article>`
            )
            .join('\n          ')}
        </div>

        <div class="tool-strip crystal-surface crystal-card" data-reveal>
          <span class="t-meta">CORE DISCIPLINES</span>
          <div class="tool-strip__items">
            <span>Business Requirements Analysis</span>
            <span>Data-Driven Decision Support</span>
            <span>Stakeholder Reporting</span>
            <span>Process Improvement</span>
          </div>
        </div>
      </div>
    </section>

    <!-- CHAPTER 05 // DEDICATED TECHNICAL SKILLS -->
    <section class="chapter-section" id="skills" data-chapter="4">
      <div class="container">
        <div class="chapter-header crystal-surface crystal-card">
          <span class="t-chapter-index" data-typewriter="05 / SKILLS — COMPLETE TOOLKIT">05 / TECHNICAL SKILLS</span>
          <h2 class="t-chapter" data-split="chapter">Languages, analytics, ML, and stack.</h2>
        </div>

        <div class="certifications-toolbar crystal-surface crystal-card" style="margin-bottom:1.25rem">
          <div>
            <span class="t-chapter-index">VERIFIED STACK (${(profile.skills || []).length})</span>
            <h3 class="t-subheading" style="margin-top:0.3rem">Complete Technical Skill Matrix</h3>
          </div>
          <div class="cert-filters" role="group" aria-label="Filter skills by category">
            <button type="button" class="cert-filter-btn is-active" data-skill-filter="all" aria-pressed="true">All (${(profile.skills || []).length})</button>
            <button type="button" class="cert-filter-btn" data-skill-filter="languages" aria-pressed="false">Languages &amp; Web</button>
            <button type="button" class="cert-filter-btn" data-skill-filter="data" aria-pressed="false">Data &amp; BI</button>
            <button type="button" class="cert-filter-btn" data-skill-filter="ai" aria-pressed="false">AI &amp; ML</button>
            <button type="button" class="cert-filter-btn" data-skill-filter="tools" aria-pressed="false">Databases &amp; Tools</button>
          </div>
        </div>

        <div class="skills-crystal-grid" id="skillsGrid">
          ${(profile.skills || [])
            .map(
              (skill, idx) => `<div class="skill-crystal-tile crystal-surface crystal-card" data-skill-category="${escapeHtml(skill.category)}" data-reveal>
            <div class="skill-crystal-tile__top">
              <div class="skill-crystal-tile__icon${skill.invertDark ? ' is-inverted' : ''}">
                <img src="${escapeHtml(skill.localIcon || skill.icon)}" alt="" width="30" height="30" loading="lazy" decoding="async" />
              </div>
              <span class="skill-crystal-tile__idx">${String(idx + 1).padStart(2, '0')}</span>
            </div>
            <div>
              <span class="skill-crystal-tile__cat">${escapeHtml(skill.categoryLabel)}</span>
              <h4 class="skill-crystal-tile__name">${escapeHtml(skill.name)}</h4>
            </div>
          </div>`
            )
            .join('\n          ')}
        </div>
      </div>
    </section>

    <!-- CHAPTER 06 // SELECTED WORK -->
    <section class="chapter-section" id="work" data-chapter="5">
      <div class="container">
        <div class="chapter-header crystal-surface crystal-card">
          <span class="t-chapter-index" data-typewriter="06 / SELECTED WORK — CASE STUDIES">06 / SELECTED WORK</span>
          <h2 class="t-chapter" data-split="chapter">Verified builds and insights.</h2>
        </div>

        <div class="projects-editorial">
          ${projects
            .map((proj) => {
              const externalActions = [];
              if (proj.links.live) {
                externalActions.push(`<a class="btn-text-arrow" href="${escapeHtml(proj.links.live)}" target="_blank" rel="noopener noreferrer">Live Showcase <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>`);
              }
              if (proj.links.github) {
                externalActions.push(`<a class="btn-text-arrow" href="${escapeHtml(proj.links.github)}" target="_blank" rel="noopener noreferrer">GitHub <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>`);
              }
              if (proj.links.presentation) {
                externalActions.push(`<a class="btn-text-arrow" href="${escapeHtml(proj.links.presentation)}" target="_blank" rel="noopener noreferrer">Presentation <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>`);
              }
              if (proj.links.certificate) {
                externalActions.push(`<a class="btn-text-arrow" href="${escapeHtml(proj.links.certificate)}" target="_blank" rel="noopener noreferrer">Credential <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>`);
              }

              return `<article class="project-band crystal-surface crystal-card" data-reveal>
            <div class="project-band__meta">
              <span class="project-band__num">[${escapeHtml(proj.id)}]</span>
              <span class="project-band__cat">${escapeHtml(proj.category)}</span>
              <span class="project-band__time">${escapeHtml(proj.timeframe)}</span>
            </div>

            <div class="project-band__body">
              <h3 class="project-band__title">
                <a href="./projects/${escapeHtml(proj.slug)}.html">${escapeHtml(proj.title)}</a>
              </h3>
              <p class="t-body">${escapeHtml(proj.summary)}</p>
              <p class="project-band__outcome">${escapeHtml(proj.verifiedOutcome)}</p>
              <div class="project-band__stack">
                ${proj.stack.map((t) => `<span class="pill-tag">${escapeHtml(t)}</span>`).join('')}
              </div>
            </div>

            <div class="project-band__actions">
              <a class="btn-outline" href="./projects/${escapeHtml(proj.slug)}.html">Read Case Study <span aria-hidden="true">&#8594;</span></a>
              ${externalActions.join('\n              ')}
            </div>
          </article>`;
            })
            .join('\n          ')}
        </div>
      </div>
    </section>

    <!-- CHAPTER 07 // INTERNSHIP -->
    <section class="chapter-section" id="internship" data-chapter="6">
      <div class="container">
        <div class="chapter-header crystal-surface crystal-card">
          <span class="t-chapter-index" data-typewriter="07 / INTERNSHIP — INDUSTRY PRACTICE">07 / INTERNSHIP</span>
          <h2 class="t-chapter" data-split="chapter">Applied machine learning in industry.</h2>
        </div>

        <div class="timeline-list">
          ${experience
            .map(
              (exp) => `<article class="timeline-item crystal-surface crystal-card" data-reveal>
            <div>
              <span class="timeline-item__period">${escapeHtml(exp.period)}</span>
              <p class="t-meta" style="margin-top:0.5rem">${escapeHtml(exp.location)}</p>
              <div class="project-band__stack" style="margin-top:0.85rem">
                ${exp.stack.map((t) => `<span class="pill-tag">${escapeHtml(t)}</span>`).join('')}
              </div>
            </div>
            <div>
              <h3 class="timeline-item__role">${escapeHtml(exp.role)} &mdash; ${escapeHtml(exp.organization)}</h3>
              <p class="timeline-item__sub">${escapeHtml(exp.project)} &middot; Code: ${escapeHtml(exp.certificateCode)}</p>
              <p class="t-body">${escapeHtml(exp.summary)}</p>
              <ul class="timeline-item__bullets">
                ${exp.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('\n                ')}
              </ul>
              <div class="timeline-item__links">
                <a class="btn-outline" href="${escapeHtml(exp.certificateUrl)}" target="_blank" rel="noopener noreferrer">Verify Internship Certificate <span aria-hidden="true">&#8599;</span></a>
              </div>
            </div>
          </article>`
            )
            .join('\n          ')}
        </div>
      </div>
    </section>

    <!-- CHAPTER 08 // EDUCATION & CERTIFICATIONS GRID -->
    <section class="chapter-section" id="education" data-chapter="7">
      <div class="container">
        <div class="chapter-header crystal-surface crystal-card">
          <span class="t-chapter-index" data-typewriter="08 / EDUCATION — ACADEMIC FOUNDATION">08 / EDUCATION</span>
          <h2 class="t-chapter" data-split="chapter">Academic rigor and credentials.</h2>
        </div>

        <div class="evolution-top">
          <div class="timeline-list">
            ${education
              .map((edu) => {
                const logoBase = eduLogoMap[edu.logo] || './assets/images/edu/presidency';
                return `<article class="timeline-item crystal-surface crystal-card" data-reveal>
              <div class="timeline-item__left">
                <span class="timeline-item__period">${escapeHtml(edu.period)}</span>
                <div class="edu-score-badge" aria-label="Academic Score: ${escapeHtml(edu.score)}">
                  <span>Score</span>
                  <strong>${escapeHtml(edu.score)}</strong>
                </div>
                <div class="timeline-item__org">
                  <picture>
                    <source type="image/webp" srcset="${logoBase}.webp" />
                    <img src="${logoBase}.jpg" alt="${escapeHtml(edu.institution)} emblem" width="36" height="36" loading="lazy" />
                  </picture>
                  <span>${escapeHtml(edu.location)}</span>
                </div>
              </div>
              <div>
                <h3 class="timeline-item__role">${escapeHtml(edu.degree)}</h3>
                <p class="timeline-item__sub">${escapeHtml(edu.institution)} &middot; ${escapeHtml(edu.university)}</p>
                <p class="t-body">${escapeHtml(edu.highlight)}</p>
              </div>
            </article>`;
              })
              .join('\n            ')}
          </div>

          <figure class="portrait-crystal crystal-surface crystal-card" data-reveal>
            <div class="portrait-mesh-anchor portrait-mesh-anchor--compact">
              ${renderPicture({
                basePath: '.',
                name: 'portrait-valedictory',
                alt: 'Ezhaar Shariff at Presidency College MCA Valedictory',
                width: 480,
                height: 480
              })}
            </div>
            <figcaption>
              <span>MCA DATA SCIENCE (AI/ML)</span>
              <span>PRESIDENCY COLLEGE &middot; 77.5%</span>
            </figcaption>
          </figure>
        </div>

        <!-- CERTIFICATIONS GRID (Rounded Crystal Glass Grid) -->
        <div class="certifications-block" id="certifications">
          <div class="certifications-toolbar crystal-surface crystal-card">
            <div>
              <span class="t-chapter-index">07.2 / CREDENTIALS GRID</span>
              <h3 class="t-subheading" style="margin-top:0.35rem">Verified Certifications (${certCounts.all})</h3>
            </div>
            <div class="cert-filters" role="group" aria-label="Filter certifications by domain">
              <button type="button" class="cert-filter-btn is-active" data-cert-filter="all" aria-pressed="true">All (${certCounts.all})</button>
              <button type="button" class="cert-filter-btn" data-cert-filter="data" aria-pressed="false">Data &amp; BI (${certCounts.data})</button>
              <button type="button" class="cert-filter-btn" data-cert-filter="ai" aria-pressed="false">AI &amp; ML (${certCounts.ai})</button>
              <button type="button" class="cert-filter-btn" data-cert-filter="fullstack" aria-pressed="false">Full-Stack &amp; Agile (${certCounts.fullstack})</button>
            </div>
          </div>

          <div class="certifications-grid" id="certificationsGrid">
            ${certifications
              .map(
                (cert) => `<article class="cert-grid-item crystal-surface crystal-card" data-cert-category="${escapeHtml(cert.category)}" data-reveal>
              <div>
                <div class="cert-grid-item__top">
                  <span class="cert-grid-item__index">[${escapeHtml(cert.id)}]</span>
                  <span class="cert-grid-item__cat">${escapeHtml(cert.categoryLabel)}</span>
                </div>
                <h4 class="cert-grid-item__title">${escapeHtml(cert.title)}</h4>
                <p class="cert-grid-item__desc">${escapeHtml(cert.description)}</p>
              </div>
              <div class="cert-grid-item__footer">
                <div class="cert-grid-item__issuer">
                  <span>${escapeHtml(cert.issuer)}</span>
                  <time>${escapeHtml(cert.date)}</time>
                </div>
                <span class="cert-grid-item__id">Credential: ${escapeHtml(cert.credentialId)}</span>
                ${
                  cert.verifyUrl
                    ? `<a class="btn-text-arrow" href="${escapeHtml(cert.verifyUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(cert.ctaLabel)} <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>`
                    : `<span class="t-meta">Included on Resume PDF</span>`
                }
              </div>
            </article>`
              )
              .join('\n            ')}
          </div>
        </div>
      </div>
    </section>

    <!-- CHAPTER 09 // THE NEXT CHAPTER -->
    <section class="chapter-section" id="contact" data-chapter="8">
      <div class="container closing-grid">
        <div class="closing-content crystal-surface crystal-card" data-reveal>
          <span class="t-chapter-index" data-typewriter="09 / NEXT CHAPTER — CONNECT">09 / NEXT CHAPTER</span>
          <h2 class="t-chapter" data-split="chapter">Build something measurable.</h2>
          <p class="t-lead">${escapeHtml(profile.contact.availability)}</p>

          <div class="closing-actions">
            <a class="btn-primary magnetic-btn" href="mailto:${escapeHtml(profile.contact.email)}"><span class="btn-label">Send Email</span> <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>
            <button type="button" class="btn-outline magnetic-btn" id="copyEmailBtn" data-copy="${escapeHtml(profile.contact.email)}"><span class="btn-label">Copy Email</span></button>
            <a class="btn-outline magnetic-btn" href="./Resumeezhaar.pdf" download><span class="btn-label">Resume PDF</span></a>
          </div>

          <div class="closing-channels">
            <div class="closing-channel crystal-subcell">
              <span>Email</span>
              <a href="mailto:${escapeHtml(profile.contact.email)}">${escapeHtml(profile.contact.email)}</a>
            </div>
            <div class="closing-channel crystal-subcell">
              <span>LinkedIn</span>
              <a href="${escapeHtml(profile.contact.linkedin)}" target="_blank" rel="noopener noreferrer">/in/ezhaarshariff &#8599;</a>
            </div>
            <div class="closing-channel crystal-subcell">
              <span>GitHub</span>
              <a href="${escapeHtml(profile.contact.github)}" target="_blank" rel="noopener noreferrer">@Ezhaar-Shariff &#8599;</a>
            </div>
          </div>
        </div>

        <figure class="portrait-crystal crystal-surface crystal-card" data-reveal>
          <div class="portrait-mesh-anchor portrait-mesh-anchor--compact">
            ${renderPicture({
              basePath: '.',
              name: 'portrait-closing',
              alt: 'Ezhaar Shariff formal portrait in dark suit',
              width: 480,
              height: 480
            })}
          </div>
          <figcaption>
            <span>EZHAAR SHARIFF</span>
            <span>BANGALORE, INDIA</span>
          </figcaption>
        </figure>
      </div>
    </section>
  </main>

  ${renderFooter(profile, '.')}

  <div class="copy-toast crystal-surface" id="copyToast" role="status" aria-live="polite">Email copied to clipboard</div>

  <script type="module" src="./js/main.js"></script>
</body>
</html>
`;
}

function generateCaseStudyHtml({ profile, project, allProjects, siteUrl }) {
  const currentIndex = allProjects.findIndex((p) => p.slug === project.slug);
  const nextProject = allProjects[(currentIndex + 1) % allProjects.length];
  const canonicalUrl = `${siteUrl}/projects/${project.slug}.html`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Portfolio', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Selected Work', item: `${siteUrl}/#work` },
          { '@type': 'ListItem', position: 3, name: project.title, item: canonicalUrl }
        ]
      },
      {
        '@type': 'CreativeWork',
        name: project.title,
        description: project.summary,
        url: canonicalUrl,
        author: {
          '@type': 'Person',
          name: profile.name,
          url: `${siteUrl}/`
        },
        keywords: project.stack.join(', ')
      }
    ]
  };

  const linksHtml = [];
  if (project.links.live) {
    linksHtml.push(`<a class="btn-primary" href="${escapeHtml(project.links.live)}" target="_blank" rel="noopener noreferrer">Open Live Project &#8599;</a>`);
  }
  if (project.links.github) {
    linksHtml.push(`<a class="btn-outline" href="${escapeHtml(project.links.github)}" target="_blank" rel="noopener noreferrer">View Source on GitHub &#8599;</a>`);
  }
  if (project.links.presentation) {
    linksHtml.push(`<a class="btn-outline" href="${escapeHtml(project.links.presentation)}" target="_blank" rel="noopener noreferrer">View Presentation &#8599;</a>`);
  }
  if (project.links.certificate) {
    linksHtml.push(`<a class="btn-outline" href="${escapeHtml(project.links.certificate)}" target="_blank" rel="noopener noreferrer">View Credential &#8599;</a>`);
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(project.title)} — ${escapeHtml(profile.name)}</title>
  <meta name="description" content="${escapeHtml(project.summary)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta name="theme-color" content="#08090B" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(project.title)} — ${escapeHtml(profile.name)}" />
  <meta property="og:description" content="${escapeHtml(project.summary)}" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:image" content="${escapeHtml(siteUrl)}/assets/images/og-cover.jpg" />
  <link rel="icon" type="image/svg+xml" href="../assets/icons/favicon.svg" />
  <link rel="preload" href="../assets/fonts/space-grotesk-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="../css/main.css" />
  ${buildImportMap('..')}
  <script type="application/ld+json">${safeJsonLd(jsonLd)}</script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <div class="webgl-stage" id="webglStage" aria-hidden="true"></div>
  ${renderHeader('..', 'work')}

  <main class="site-main case-study" id="main-content">
    <div class="container">
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="../index.html">Home</a>
        <span aria-hidden="true">/</span>
        <a href="../index.html#work">Selected Work</a>
        <span aria-hidden="true">/</span>
        <span class="accent-signal">[${escapeHtml(project.id)}] ${escapeHtml(project.shortTitle)}</span>
      </nav>

      <header class="case-hero crystal-surface crystal-card">
        <span class="t-eyebrow">CASE STUDY ${escapeHtml(project.id)} &middot; ${escapeHtml(project.category)}</span>
        <h1 class="t-chapter">${escapeHtml(project.title)}</h1>
        <p class="t-lead" style="max-width:62ch">${escapeHtml(project.summary)}</p>
        <div class="closing-actions">
          ${linksHtml.join('\n          ')}
          <a class="btn-text-arrow" href="../markdown/projects/${escapeHtml(project.slug)}.md">Markdown Version <span class="arrow-glyph" aria-hidden="true">&#8599;</span></a>
        </div>
      </header>

      <div class="case-meta-grid">
        <div class="case-meta-cell crystal-surface crystal-card">
          <span>Timeframe</span>
          <p class="t-body">${escapeHtml(project.timeframe)}</p>
        </div>
        <div class="case-meta-cell crystal-surface crystal-card">
          <span>Role</span>
          <p class="t-body">${escapeHtml(project.role)}</p>
        </div>
        <div class="case-meta-cell crystal-surface crystal-card">
          <span>Technology Stack</span>
          <div class="project-band__stack">
            ${project.stack.map((s) => `<span class="pill-tag">${escapeHtml(s)}</span>`).join('')}
          </div>
        </div>
      </div>

      <div class="case-sections">
        <section class="case-block crystal-surface crystal-card">
          <h2 class="t-subheading">01 // Problem Statement</h2>
          <p class="t-body">${escapeHtml(project.problemStatement)}</p>
        </section>

        <section class="case-block crystal-surface crystal-card">
          <h2 class="t-subheading">02 // Objective</h2>
          <p class="t-body">${escapeHtml(project.objective)}</p>
        </section>

        <section class="case-block crystal-surface crystal-card">
          <h2 class="t-subheading">03 // Implementation &amp; Execution</h2>
          <ul class="case-highlights">
            ${project.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('\n            ')}
          </ul>
        </section>

        <section class="case-block crystal-surface crystal-card">
          <h2 class="t-subheading">04 // Verified Outcome</h2>
          <p class="t-lead">${escapeHtml(project.verifiedOutcome)}</p>
        </section>
      </div>

      <div style="margin-top:2.5rem; display:flex; flex-wrap:wrap; justify-content:space-between; gap:1rem;">
        <a class="btn-outline" href="../index.html#work">&#8592; Back to All Projects</a>
        <a class="btn-primary" href="./${escapeHtml(nextProject.slug)}.html">Next: ${escapeHtml(nextProject.shortTitle)} &#8594;</a>
      </div>
    </div>
  </main>

  ${renderFooter(profile, '..')}
  <script type="module" src="../js/subpage.js"></script>
</body>
</html>
`;
}

function generate404Html(profile, siteUrl) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>404 — Page Not Found | ${escapeHtml(profile.name)}</title>
  <meta name="robots" content="noindex" />
  <link rel="icon" type="image/svg+xml" href="./assets/icons/favicon.svg" />
  <link rel="stylesheet" href="./css/main.css" />
  <link rel="canonical" href="${escapeHtml(siteUrl)}/404.html" />
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <main class="not-found container" id="main-content">
    <div class="not-found__box crystal-surface crystal-card">
      <span class="t-chapter-index">ERROR // 404</span>
      <h1 class="t-chapter">Coordinate not found.</h1>
      <p class="t-body">The requested route does not exist in this portfolio archive.</p>
      <div class="closing-actions">
        <a class="btn-primary" href="./index.html">Return Home</a>
        <a class="btn-outline" href="./index.html#work">View Projects</a>
      </div>
    </div>
  </main>
</body>
</html>
`;
}

function generateDiscoveryResources({ profile, projects, experience, education, certifications, siteUrl }) {
  const urls = [
    `${siteUrl}/`,
    ...projects.map((p) => `${siteUrl}/projects/${p.slug}.html`),
    `${siteUrl}/markdown/profile.md`,
    ...projects.map((p) => `${siteUrl}/markdown/projects/${p.slug}.md`)
  ];
  const today = new Date().toISOString().split('T')[0];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u, idx) => `  <url>
    <loc>${u}</loc>
    <lastmod>${today}</lastmod>
    <priority>${idx === 0 ? '1.0' : '0.8'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(rootDir, 'sitemap.xml'), sitemap, 'utf8');

  const robots = `# Standard Search Engines
User-agent: *
Allow: /
Disallow: /scripts/
Disallow: /scss/
Disallow: /assets/portraits/sources/

# AI Search & Citation Assistants (Discovery Allowed)
User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

# Model Training Crawlers (Restricted by default)
User-agent: GPTBot
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: CCBot
Disallow: /

Sitemap: ${siteUrl}/sitemap.xml
`;
  fs.writeFileSync(path.join(rootDir, 'robots.txt'), robots, 'utf8');

  const llmsTxt = `# ${profile.name}

> ${profile.theme.title} — ${profile.theme.subtitle}. ${profile.summary}

## Core Identity
- Name: ${profile.name}
- Location: ${profile.location.city}, ${profile.location.state}, ${profile.location.country}
- Roles: ${profile.roles.join(', ')}
- Email: ${profile.contact.email}
- LinkedIn: ${profile.contact.linkedin}
- GitHub: ${profile.contact.github}
- Resume: ${siteUrl}/${profile.contact.resumeFile}

## Portfolio Pages
- [Main Portfolio](${siteUrl}/)
- [Structured Markdown Profile](${siteUrl}/markdown/profile.md)
- [Full Machine-Readable Dossier](${siteUrl}/llms-full.txt)

## Project Case Studies
${projects.map((p) => `- [${p.title}](${siteUrl}/projects/${p.slug}.html) — ${p.category} ([Markdown](${siteUrl}/markdown/projects/${p.slug}.md))`).join('\n')}
`;
  fs.writeFileSync(path.join(rootDir, 'llms.txt'), llmsTxt, 'utf8');

  ensureDir(path.join(rootDir, 'markdown', 'projects'));

  const profileMd = `# ${profile.name}

**${profile.theme.title}** — *${profile.theme.subtitle}*

- **Location**: ${profile.location.city}, ${profile.location.state}, ${profile.location.country}
- **Focus Areas**: ${profile.roles.join(' | ')}
- **Email**: ${profile.contact.email}
- **LinkedIn**: ${profile.contact.linkedin}
- **GitHub**: ${profile.contact.github}

## Summary
${profile.summary}

${profile.biography.join('\n\n')}

## Experience
${experience
  .map(
    (e) => `### ${e.role} — ${e.organization} (${e.period})
${e.summary}
- Certificate Code: ${e.certificateCode} ([Verify](${e.certificateUrl}))
${e.bullets.map((b) => `- ${b}`).join('\n')}`
  )
  .join('\n\n')}

## Education
${education
  .map((ed) => `- **${ed.degree}** — ${ed.institution} (${ed.university}), ${ed.period} | ${ed.score}`)
  .join('\n')}

## Capabilities
${profile.capabilities
  .map((c) => `### ${c.category}\n${c.items.map((i) => `- ${i}`).join('\n')}`)
  .join('\n\n')}

## Projects
${projects
  .map((p) => `- **${p.title}** (${p.timeframe}) — ${p.summary} [Case Study](${siteUrl}/projects/${p.slug}.html)`)
  .join('\n')}

## Certifications & Workshops
${certifications
  .map((c) => `- **${c.title}** — ${c.issuer} (${c.date}) | ID: ${c.credentialId}${c.verifyUrl ? ` | [Verify](${c.verifyUrl})` : ''}`)
  .join('\n')}
`;
  fs.writeFileSync(path.join(rootDir, 'markdown', 'profile.md'), profileMd, 'utf8');

  for (const p of projects) {
    const projectMd = `# ${p.title}

- **Category**: ${p.category}
- **Timeframe**: ${p.timeframe}
- **Role**: ${p.role}
- **Stack**: ${p.stack.join(', ')}

## Summary
${p.summary}

## Problem Statement
${p.problemStatement}

## Objective
${p.objective}

## Key Implementation Details
${p.highlights.map((h) => `- ${h}`).join('\n')}

## Verified Outcome
${p.verifiedOutcome}

## Links
- HTML Case Study: ${siteUrl}/projects/${p.slug}.html
${p.links.github ? `- GitHub: ${p.links.github}` : ''}
${p.links.live ? `- Live: ${p.links.live}` : ''}
${p.links.presentation ? `- Presentation: ${p.links.presentation}` : ''}
${p.links.certificate ? `- Credential: ${p.links.certificate}` : ''}
`;
    fs.writeFileSync(path.join(rootDir, 'markdown', 'projects', `${p.slug}.md`), projectMd, 'utf8');
  }

  fs.writeFileSync(path.join(rootDir, 'llms-full.txt'), profileMd, 'utf8');
}

function run() {
  const profile = readJson('profile.json');
  const projects = readJson('projects.json');
  const experience = readJson('experience.json');
  const education = readJson('education.json');
  const certifications = readJson('certifications.json');

  const siteUrl = (process.env.SITE_URL || profile.seo.siteUrl).replace(/\/+$/, '');

  fs.writeFileSync(
    path.join(rootDir, 'index.html'),
    generateIndexHtml({ profile, projects, experience, education, certifications, siteUrl }),
    'utf8'
  );

  const projectsDir = path.join(rootDir, 'projects');
  ensureDir(projectsDir);
  for (const project of projects) {
    fs.writeFileSync(
      path.join(projectsDir, `${project.slug}.html`),
      generateCaseStudyHtml({ profile, project, allProjects: projects, siteUrl }),
      'utf8'
    );
  }

  fs.writeFileSync(path.join(rootDir, '404.html'), generate404Html(profile, siteUrl), 'utf8');
  generateDiscoveryResources({ profile, projects, experience, education, certifications, siteUrl });

  console.log(`Generated index.html, ${projects.length} project pages, 404.html, SEO, and Markdown resources.`);
}

run();
