import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { minify } from 'terser';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyTree(src, dest, excludeRel = new Set(), baseSrc = src) {
  if (!fs.existsSync(src)) return;
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const rel = path.relative(baseSrc, srcPath).replace(/\\/g, '/');
    if (excludeRel.has(rel)) continue;

    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      ensureDir(destPath);
      copyTree(srcPath, destPath, excludeRel, baseSrc);
    } else {
      ensureDir(path.dirname(destPath));
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

async function minifyJsDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await minifyJsDir(full);
    } else if (entry.name.endsWith('.js')) {
      const source = fs.readFileSync(full, 'utf8');
      const result = await minify(source, {
        module: true,
        compress: { passes: 2 },
        format: { comments: false }
      });
      if (result.code) {
        fs.writeFileSync(full, result.code, 'utf8');
      }
    }
  }
}

async function build() {
  console.log('1/5 Preparing vendor ESM modules & fonts...');
  execSync('npm run prepare:vendor', { cwd: rootDir, stdio: 'inherit' });

  console.log('2/5 Compiling compressed production CSS...');
  execSync('npm run sass:build', { cwd: rootDir, stdio: 'inherit' });

  console.log('3/5 Generating static HTML, SEO, and Markdown...');
  execSync('npm run generate:content', { cwd: rootDir, stdio: 'inherit' });

  console.log('4/5 Assembling clean static dist/ directory...');
  fs.rmSync(distDir, { recursive: true, force: true });
  ensureDir(distDir);

  const rootFiles = [
    'index.html',
    '404.html',
    'Resumeezhaar.pdf',
    'robots.txt',
    'sitemap.xml',
    'llms.txt',
    'llms-full.txt'
  ];
  for (const file of rootFiles) {
    const src = path.join(rootDir, file);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(distDir, file));
    }
  }

  copyTree(path.join(rootDir, 'css'), path.join(distDir, 'css'));
  copyTree(path.join(rootDir, 'js'), path.join(distDir, 'js'));
  copyTree(path.join(rootDir, 'vendor'), path.join(distDir, 'vendor'));
  copyTree(path.join(rootDir, 'projects'), path.join(distDir, 'projects'));
  copyTree(path.join(rootDir, 'markdown'), path.join(distDir, 'markdown'));
  copyTree(
    path.join(rootDir, 'assets'),
    path.join(distDir, 'assets'),
    new Set(['portraits/sources'])
  );

  console.log('5/5 Minifying application ES modules safely with Terser...');
  await minifyJsDir(path.join(distDir, 'js'));

  console.log('Production build complete -> dist/');
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
