import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const nmDir = path.join(rootDir, 'node_modules');
const vendorDir = path.join(rootDir, 'vendor');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyPackageLicense(pkgName, outName) {
  const pkgDir = path.join(nmDir, pkgName);
  const candidates = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'license', 'README.md'];
  for (const candidate of candidates) {
    const src = path.join(pkgDir, candidate);
    if (fs.existsSync(src)) {
      const ext = path.extname(candidate) || '.txt';
      copyFile(src, path.join(vendorDir, 'licenses', `${outName}-${candidate === 'README.md' ? 'NOTICE.md' : 'LICENSE' + ext}`));
      return;
    }
  }
  const pkgJsonPath = path.join(pkgDir, 'package.json');
  if (fs.existsSync(pkgJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));
    fs.writeFileSync(
      path.join(vendorDir, 'licenses', `${outName}-LICENSE.txt`),
      `${pkg.name}@${pkg.version}\nLicense: ${pkg.license || 'See package documentation'}\n`,
      'utf8'
    );
  }
}

function copyVendorAssets() {
  if (!fs.existsSync(nmDir)) {
    throw new Error('node_modules not found. Run "npm install" first.');
  }

  ensureDir(vendorDir);
  ensureDir(path.join(vendorDir, 'licenses'));

  // 1. GSAP (core + CSSPlugin + ScrollTrigger + Observer + SplitText)
  const gsapFiles = [
    'index.js',
    'gsap-core.js',
    'CSSPlugin.js',
    'ScrollTrigger.js',
    'Observer.js',
    'SplitText.js'
  ];
  for (const file of gsapFiles) {
    copyFile(
      path.join(nmDir, 'gsap', file),
      path.join(vendorDir, 'gsap', file)
    );
  }
  copyPackageLicense('gsap', 'gsap');

  // 2. Three.js (browser ESM module + core + LICENSE)
  copyFile(
    path.join(nmDir, 'three', 'build', 'three.module.min.js'),
    path.join(vendorDir, 'three', 'three.module.min.js')
  );
  copyFile(
    path.join(nmDir, 'three', 'build', 'three.core.min.js'),
    path.join(vendorDir, 'three', 'three.core.min.js')
  );
  copyPackageLicense('three', 'three');

  // 3. Lenis (standalone ESM)
  copyFile(
    path.join(nmDir, 'lenis', 'dist', 'lenis.mjs'),
    path.join(vendorDir, 'lenis', 'lenis.mjs')
  );
  copyPackageLicense('lenis', 'lenis');

  // 4. Anime.js (standalone ESM bundle)
  copyFile(
    path.join(nmDir, 'animejs', 'dist', 'bundles', 'anime.esm.min.js'),
    path.join(vendorDir, 'anime', 'anime.esm.min.js')
  );
  copyPackageLicense('animejs', 'animejs');

  // 5. Motion for JavaScript (wrap standalone UMD into clean ESM without globals)
  const motionUmd = fs.readFileSync(
    path.join(nmDir, 'motion', 'dist', 'motion.js'),
    'utf8'
  );
  const motionEsm = `/* Generated from motion/dist/motion.js for native browser ESM */\nconst _exports = {};\n(function(moduleObj) {\n${motionUmd}\n}).call({ Motion: _exports });\nconst M = globalThis.Motion || _exports;\nexport const animate = M.animate;\nexport const spring = M.spring;\nexport const stagger = M.stagger;\nexport const hover = M.hover;\nexport const press = M.press;\nexport const inView = M.inView;\nexport const scroll = M.scroll;\nexport default M;\n`;
  ensureDir(path.join(vendorDir, 'motion'));
  fs.writeFileSync(path.join(vendorDir, 'motion', 'motion.mjs'), motionEsm, 'utf8');
  copyPackageLicense('motion', 'motion');

  // 6. Self-hosted WOFF2 fonts (Space Grotesk 600/700, Inter 400/500, IBM Plex Mono 400/500)
  const fontSpecs = [
    ['@fontsource/space-grotesk', 'space-grotesk-latin-600-normal.woff2'],
    ['@fontsource/space-grotesk', 'space-grotesk-latin-700-normal.woff2'],
    ['@fontsource/inter', 'inter-latin-400-normal.woff2'],
    ['@fontsource/inter', 'inter-latin-500-normal.woff2'],
    ['@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-400-normal.woff2'],
    ['@fontsource/ibm-plex-mono', 'ibm-plex-mono-latin-500-normal.woff2']
  ];
  for (const [pkg, file] of fontSpecs) {
    copyFile(
      path.join(nmDir, pkg, 'files', file),
      path.join(rootDir, 'assets', 'fonts', file)
    );
  }
  copyPackageLicense('@fontsource/space-grotesk', 'space-grotesk');
  copyPackageLicense('@fontsource/inter', 'inter');
  copyPackageLicense('@fontsource/ibm-plex-mono', 'ibm-plex-mono');

  console.log('Prepared vendor ESM libraries, license notices, and self-hosted WOFF2 fonts.');
}

copyVendorAssets();
