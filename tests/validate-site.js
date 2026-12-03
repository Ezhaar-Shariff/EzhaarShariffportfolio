import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

function read(relPath) {
  return fs.readFileSync(path.join(distDir, relPath), 'utf8');
}

function assertExists(relPath) {
  assert.ok(fs.existsSync(path.join(distDir, relPath)), `Missing expected file in dist/: ${relPath}`);
}

function extractLocalRefs(html) {
  const refs = [];
  const regex = /\b(?:href|src)="([^"]+)"/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const url = match[1];
    if (
      url.startsWith('http://') ||
      url.startsWith('https://') ||
      url.startsWith('mailto:') ||
      url.startsWith('#')
    ) {
      continue;
    }
    refs.push(url.split('#')[0]);
  }
  return refs;
}

function validate() {
  assert.ok(fs.existsSync(distDir), 'dist/ directory does not exist. Run "npm run build" first.');

  const requiredFiles = [
    'index.html',
    '404.html',
    'css/main.css',
    'Resumeezhaar.pdf',
    'sitemap.xml',
    'robots.txt',
    'llms.txt',
    'llms-full.txt',
    'markdown/profile.md',
    'assets/portraits/portrait-particle-480.jpg',
    'assets/portraits/portrait-closing-480.jpg',
    'assets/images/og-cover.jpg',
    'assets/icons/favicon.svg'
  ];
  requiredFiles.forEach(assertExists);

  // Verify raw source portraits were NOT shipped into production dist/
  assert.ok(
    !fs.existsSync(path.join(distDir, 'assets', 'portraits', 'sources')),
    'Raw source portraits should not be copied into dist/'
  );

  const indexHtml = read('index.html');

  // Verify authenticity (no leftover template name or lorem ipsum)
  assert.ok(!/Sarthak Sharma/i.test(indexHtml), 'Found leftover template name in index.html');
  assert.ok(!/lorem ipsum/i.test(indexHtml), 'Found lorem ipsum placeholder text');
  assert.ok(indexHtml.includes('Ezhaar'), 'Ezhaar Shariff identity missing in index.html');

  // Single H1 check
  const h1Count = (indexHtml.match(/<h1\b/g) || []).length;
  assert.equal(h1Count, 1, `Expected 1 <h1> in index.html, found ${h1Count}`);

  // Certifications Grid check (11 items)
  const certCount = (indexHtml.match(/class="cert-grid-item\s/g) || []).length;
  assert.equal(certCount, 11, `Expected 11 certifications in grid, found ${certCount}`);

  // Validate JSON-LD parses cleanly
  const jsonLdMatches = [...indexHtml.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(jsonLdMatches.length >= 1, 'Missing JSON-LD script in index.html');
  for (const m of jsonLdMatches) {
    JSON.parse(m[1]);
  }

  // Validate importmap resolves locally
  const importMapMatch = indexHtml.match(/<script type="importmap">([\s\S]*?)<\/script>/);
  assert.ok(importMapMatch, 'Missing importmap in index.html');
  const importMap = JSON.parse(importMapMatch[1]);
  for (const [spec, rel] of Object.entries(importMap.imports)) {
    assertExists(rel.replace(/^\.\//, ''));
    assert.ok(spec.length > 0);
  }

  // Validate local href/src references on index.html and all project pages
  for (const ref of extractLocalRefs(indexHtml)) {
    if (ref) assertExists(ref.replace(/^\.\//, ''));
  }

  const projectsDir = path.join(distDir, 'projects');
  const projectPages = fs.readdirSync(projectsDir).filter((f) => f.endsWith('.html'));
  assert.equal(projectPages.length, 5, `Expected 5 static project pages, found ${projectPages.length}`);

  for (const page of projectPages) {
    const html = read(`projects/${page}`);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `Expected 1 <h1> in projects/${page}`);
    for (const ref of extractLocalRefs(html)) {
      if (!ref) continue;
      const resolved = path.resolve(path.join(distDir, 'projects'), ref);
      assert.ok(fs.existsSync(resolved), `Broken relative link "${ref}" in projects/${page}`);
    }
  }

  console.log('Static production validation passed: HTML, links, JSON-LD, importmap, 11-item cert grid, and 5 project pages verified.');
}

validate();
